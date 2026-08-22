import { generateText, Output } from "ai";
import { z } from "zod";
import type { Evidence, Invoice, PaymentFact, RiskFinding, InvestigationResult } from "@/lib/domain/types";
import { daysOverdue, isOverdue } from "@/lib/domain/reference-date";
import { overallRisk } from "@/lib/domain/risk-engine";

// AI Gateway "provider/model" slug — routes automatically, no provider SDK needed.
// Override with AI_GATEWAY_MODEL if you want a different model.
const MODEL = process.env.AI_GATEWAY_MODEL || "anthropic/claude-sonnet-5";

// Verbatim from docs/AI_GUARDRAILS.md — do not soften or extend this.
const SYSTEM_INSTRUCTION =
  "You are an evidence-grounded payment investigation assistant. The application has already " +
  "determined the factual findings. Explain those findings for a subcontractor. You may only rely " +
  "on the supplied facts and evidence. Every material claim must reference supplied evidence IDs. " +
  "If a fact is absent, say Unverified. Do not invent facts, dates, amounts, people, contract " +
  "requirements, or causes of nonpayment. Do not provide legal advice or legal conclusions. Do not " +
  "claim that any condition caused nonpayment unless the supplied evidence explicitly establishes " +
  "causation. Recommend a conservative human-review action. Draft an email that asks for " +
  "clarification or payment status rather than making unsupported accusations.";

const investigationSchema = z.object({
  summary: z.string(),
  causalityStatus: z.enum(["confirmed", "unverified"]),
  findings: z.array(
    z.object({
      text: z.string(),
      evidenceIds: z.array(z.string())
    })
  ),
  recommendedAction: z.string(),
  draftEmail: z.object({
    subject: z.string(),
    body: z.string()
  })
});

type Input = {
  invoice: Invoice;
  facts: PaymentFact[];
  findings: RiskFinding[];
  evidence: Evidence[];
};

export async function investigateInvoice(input: Input): Promise<InvestigationResult> {
  try {
    return await callModel(input);
  } catch (error) {
    // Guardrail: never let an AI failure or malformed/ungrounded output take
    // down the investigation. Preserve the deterministic diagnostic and fall
    // back to a known-safe, evidence-grounded response instead.
    console.error("AI investigation unavailable, using deterministic fallback:", error);
    return deterministicFallback(input);
  }
}

async function callModel(input: Input): Promise<InvestigationResult> {
  const { invoice, facts, findings, evidence } = input;
  const validEvidenceIds = evidence.map((item) => item.id);

  const payload = {
    invoice,
    facts,
    findings,
    evidence: evidence.map((item) => ({ id: item.id, label: item.label, snippet: item.snippet })),
    validEvidenceIds
  };

  const { output } = await generateText({
    model: MODEL,
    system: SYSTEM_INSTRUCTION,
    prompt:
      "Investigate this invoice using only the facts, findings, and evidence below. " +
      `You may only cite evidence IDs from this exact list: ${validEvidenceIds.join(", ")}. ` +
      "Do not cite or reference any other evidence ID.\n\n" +
      JSON.stringify(payload, null, 2),
    output: Output.object({ schema: investigationSchema })
  });

  return validate(output, evidence);
}

// AI_GUARDRAILS.md "Validation": reject output that cites evidence the
// application never supplied, or that skips required fields. Zod already
// enforces the shape; this enforces the evidence-grounding guarantee that a
// schema alone can't express.
export function validate(output: z.infer<typeof investigationSchema>, evidence: Evidence[]): InvestigationResult {
  const knownIds = new Set(evidence.map((item) => item.id));
  const citedIds = output.findings.flatMap((finding) => finding.evidenceIds);
  const hasUnknownEvidence = citedIds.some((id) => !knownIds.has(id));

  if (hasUnknownEvidence) {
    throw new Error("Model cited an evidence ID that was not supplied");
  }
  if (output.findings.length === 0) {
    throw new Error("Model returned no findings");
  }

  return { ...output, source: "ai" };
}

function deterministicFallback(input: Input): InvestigationResult {
  const { invoice, findings } = input;

  if (findings.length === 0) {
    return {
      summary: `The records show no outstanding payment risk conditions for ${invoice.invoiceNumber}.`,
      causalityStatus: "unverified",
      findings: [],
      recommendedAction: `No action appears necessary based on current records for ${invoice.invoiceNumber}.`,
      draftEmail: {
        subject: `Payment Status — Invoice ${invoice.invoiceNumber}`,
        body:
          `Hi [Contact],\n\nI wanted to confirm the status of Invoice ${invoice.invoiceNumber} for ` +
          `$${invoice.amount.toLocaleString()}. Our records show no outstanding issues on our end. ` +
          `Please let us know if there's anything further needed from us.\n\nThank you,`
      },
      source: "fallback"
    };
  }

  if (overallRisk(findings) === "low") {
    const conditionSentences = findings.map((finding) => finding.description).join(" ");
    return {
      summary: `The records show no payment blockers for ${invoice.invoiceNumber}. ${conditionSentences}`,
      causalityStatus: "unverified",
      findings: findings.map((finding) => ({
        text: finding.description,
        evidenceIds: finding.evidenceIds
      })),
      recommendedAction: `No action appears necessary based on current records for ${invoice.invoiceNumber}.`,
      draftEmail: {
        subject: `Payment Status — Invoice ${invoice.invoiceNumber}`,
        body:
          `Hi [Contact],\n\nI wanted to confirm the status of Invoice ${invoice.invoiceNumber} for ` +
          `$${invoice.amount.toLocaleString()}. Our records show no outstanding issues on our end. ` +
          `Please let us know if there's anything further needed from us.\n\nThank you,`
      },
      source: "fallback"
    };
  }

  const conditionSentences = findings.map((finding) => finding.description).join(" ");
  const overdueClause =
    isOverdue(invoice.dueDate) && invoice.status !== "paid"
      ? `, which our records show as ${daysOverdue(invoice.dueDate)} days past due`
      : "";

  return {
    summary:
      `The records show ${findings.length} unresolved payment condition${findings.length === 1 ? "" : "s"} ` +
      `for ${invoice.invoiceNumber}: ${conditionSentences} The available evidence does not establish ` +
      `which condition is causing the payment delay.`,
    causalityStatus: "unverified",
    findings: findings.map((finding) => ({
      text: finding.description,
      evidenceIds: finding.evidenceIds
    })),
    recommendedAction:
      `Ask the GC/accounting contact to confirm the current payment status of ${invoice.invoiceNumber} ` +
      `and whether the identified condition(s) are affecting release of payment.`,
    draftEmail: {
      subject: `Payment Status — Invoice ${invoice.invoiceNumber}`,
      body:
        `Hi [Contact],\n\nI'm following up regarding Invoice ${invoice.invoiceNumber} for ` +
        `$${invoice.amount.toLocaleString()}${overdueClause}.\n\nCould you please confirm the current ` +
        `payment status and let us know whether any documentation is still required to release payment?` +
        `\n\nThank you,`
    },
    source: "fallback"
  };
}
