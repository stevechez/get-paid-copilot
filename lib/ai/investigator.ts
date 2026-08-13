import type { Evidence, Invoice, PaymentFact, RiskFinding, InvestigationResult } from "@/lib/domain/types";

export async function investigateInvoice(input: {
  invoice: Invoice;
  facts: PaymentFact[];
  findings: RiskFinding[];
  evidence: Evidence[];
}): Promise<InvestigationResult> {
  // TODO: Replace this deterministic demo fallback with the server-side LLM call.
  // Keep the same input/output contract and validation boundary.
  //
  // The real implementation must:
  // 1. Send only structured facts, findings, and evidence.
  // 2. Require evidence IDs for material claims.
  // 3. Treat causality as unverified unless explicitly established.
  // 4. Validate returned evidence IDs.
  // 5. Never expose API keys to the browser.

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
    }
  };
}
