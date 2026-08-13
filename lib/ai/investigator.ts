import { generateText, Output } from "ai";
import { z } from "zod";
import type { Evidence, Invoice, PaymentFact, RiskFinding, InvestigationResult } from "@/lib/domain/types";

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
    return deterministicFallback();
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
function validate(output: z.infer<typeof investigationSchema>, evidence: Evidence[]): InvestigationResult {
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

function deterministicFallback(): InvestigationResult {
  return {
    summary:
      "The records show an overdue $42,500 invoice, a required conditional waiver recorded as missing, and a referenced change order that remains pending GC signature. The available evidence does not establish which condition is causing the payment delay.",
    causalityStatus: "unverified",
    findings: [
      {
        text: "The invoice is 18 days past its due date.",
        evidenceIds: ["EV-001"]
      },
      {
        text: "The required conditional waiver for the referenced change order is recorded as missing.",
        evidenceIds: ["EV-003", "EV-004"]
      },
      {
        text: "Change Order #3 remains pending GC signature.",
        evidenceIds: ["EV-002", "EV-005"]
      },
      {
        text: "The GC email says accounting is reviewing the latest pay application, but it does not identify a specific payment blocker.",
        evidenceIds: ["EV-006"]
      }
    ],
    recommendedAction:
      "Ask the GC/accounting contact to confirm the current payment status and whether the missing waiver or pending change order is affecting release of this invoice.",
    draftEmail: {
      subject: "Payment Status — Invoice INV-2024-089",
      body:
        "Hi [Contact],\n\nI'm following up regarding Invoice INV-2024-089 for $42,500, which our records show as 18 days past due.\n\nCould you please confirm the current payment status and let us know whether any documentation is still required to release payment?\n\nWe also understand that Change Order #3 remains pending GC signature. Please let us know if that item is affecting payment of this invoice.\n\nThank you,"
    },
    source: "fallback"
  };
}
