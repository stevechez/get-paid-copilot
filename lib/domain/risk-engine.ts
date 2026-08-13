import type { Evidence, Invoice, PaymentFact, RiskFinding } from "@/lib/domain/types";

const DEMO_REFERENCE_DATE = "2026-08-13";

export function evaluateInvoiceRisk(
  invoice: Invoice,
  facts: PaymentFact[],
  evidence: Evidence[]
): RiskFinding[] {
  const results: RiskFinding[] = [];

  if (invoice.status !== "paid" && invoice.dueDate < DEMO_REFERENCE_DATE) {
    results.push({
      code: "OVERDUE_INVOICE",
      severity: "high",
      description: "Invoice is past its due date and remains unpaid.",
      evidenceIds: evidence.filter((item) => item.id === "EV-001").map((item) => item.id)
    });
  }

  const waiverMissing = facts.some(
    (fact) => fact.key === "waiver_status" && fact.value === "missing"
  );
  const waiverRequired = facts.some(
    (fact) => fact.key === "waiver_required" && fact.value === true
  );

  if (waiverRequired && waiverMissing) {
    results.push({
      code: "MISSING_REQUIRED_WAIVER",
      severity: "high",
      description: "The required conditional waiver is recorded as missing.",
      evidenceIds: ["EV-003", "EV-004"]
    });
  }

  const changeOrderPending = facts.some(
    (fact) =>
      fact.key === "change_order_status" &&
      fact.value === "pending GC signature"
  );

  if (invoice.referencedChangeOrders.includes("CO #3") && changeOrderPending) {
    results.push({
      code: "PENDING_CHANGE_ORDER",
      severity: "medium",
      description: "Referenced Change Order #3 remains pending GC signature.",
      evidenceIds: ["EV-002", "EV-005"]
    });
  }

  return results;
}
