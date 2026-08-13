import type { Evidence, Invoice, PaymentFact, RiskFinding } from "@/lib/domain/types";
import { isOverdue } from "@/lib/domain/reference-date";

function evidenceIdsForFacts(facts: Array<PaymentFact | undefined>): string[] {
  return facts
    .map((fact) => fact?.evidenceId)
    .filter((id): id is string => Boolean(id));
}

export function evaluateInvoiceRisk(
  invoice: Invoice,
  facts: PaymentFact[],
  evidence: Evidence[]
): RiskFinding[] {
  const results: RiskFinding[] = [];
  const knownEvidenceIds = new Set(evidence.map((item) => item.id));

  if (invoice.status !== "paid" && isOverdue(invoice.dueDate)) {
    const dueDateFact = facts.find((fact) => fact.key === "invoice_due_date");
    results.push({
      code: "OVERDUE_INVOICE",
      severity: "high",
      description: "Invoice is past its due date and remains unpaid.",
      evidenceIds: evidenceIdsForFacts([dueDateFact])
    });
  }

  const waiverRequiredFact = facts.find(
    (fact) => fact.key === "waiver_required" && fact.value === true
  );
  const waiverMissingFact = facts.find(
    (fact) => fact.key === "waiver_status" && fact.value === "missing"
  );
  if (waiverRequiredFact && waiverMissingFact) {
    results.push({
      code: "MISSING_REQUIRED_WAIVER",
      severity: "high",
      description: "The required conditional waiver is recorded as missing.",
      evidenceIds: evidenceIdsForFacts([waiverRequiredFact, waiverMissingFact])
    });
  }

  const changeOrderStatusFact = facts.find(
    (fact) => fact.key === "change_order_status" && fact.value === "pending GC signature"
  );
  const referencedChangeOrderFact = facts.find((fact) => fact.key === "referenced_change_order");
  if (
    changeOrderStatusFact &&
    referencedChangeOrderFact &&
    invoice.referencedChangeOrders.includes(String(referencedChangeOrderFact.value))
  ) {
    results.push({
      code: "PENDING_CHANGE_ORDER",
      severity: "medium",
      description: "Referenced Change Order #3 remains pending GC signature.",
      evidenceIds: evidenceIdsForFacts([referencedChangeOrderFact, changeOrderStatusFact])
    });
  }

  const disputeFact = facts.find(
    (fact) => fact.key === "dispute_status" && fact.value === "disputed"
  );
  if (disputeFact) {
    results.push({
      code: "PAYMENT_DISPUTE_FOUND",
      severity: "high",
      description: "The GC has disputed the invoiced amount and requested a revised invoice.",
      evidenceIds: evidenceIdsForFacts([disputeFact])
    });
  }

  const paymentConfirmedFact = facts.find(
    (fact) => fact.key === "payment_status" && fact.value === "paid"
  );
  if (invoice.status === "paid" && paymentConfirmedFact) {
    results.push({
      code: "PAYMENT_RECEIPT_CONFIRMED",
      severity: "low",
      description: "Payment has been recorded as received in full.",
      evidenceIds: evidenceIdsForFacts([paymentConfirmedFact])
    });
  }

  // Defensive: never emit a finding citing an evidence ID the caller didn't supply.
  return results.map((finding) => ({
    ...finding,
    evidenceIds: finding.evidenceIds.filter((id) => knownEvidenceIds.has(id))
  }));
}

export function overallRisk(findings: RiskFinding[]): "high" | "medium" | "low" | "none" {
  if (findings.length === 0) return "none";
  if (findings.some((finding) => finding.severity === "high")) return "high";
  if (findings.some((finding) => finding.severity === "medium")) return "medium";
  return "low";
}
