import { describe, expect, it } from "vitest";
import { evaluateInvoiceRisk, overallRisk } from "@/lib/domain/risk-engine";
import { demoScenarios } from "@/lib/demo/data";
import type { Evidence, Invoice, PaymentFact } from "@/lib/domain/types";

const steelFrame = demoScenarios.find((s) => s.invoice.id === "INV-2024-089")!;

describe("evaluateInvoiceRisk — INV-2024-089 (primary demo scenario)", () => {
  it("produces exactly the three expected findings, in evidence-grounded form", () => {
    const findings = evaluateInvoiceRisk(steelFrame.invoice, steelFrame.facts, steelFrame.evidence);
    expect(findings.map((f) => f.code)).toEqual([
      "OVERDUE_INVOICE",
      "MISSING_REQUIRED_WAIVER",
      "PENDING_CHANGE_ORDER"
    ]);
    for (const finding of findings) {
      expect(finding.evidenceIds.length).toBeGreaterThan(0);
    }
  });

  it("does not raise PAYMENT_DISPUTE_FOUND or PAYMENT_RECEIPT_CONFIRMED", () => {
    const findings = evaluateInvoiceRisk(steelFrame.invoice, steelFrame.facts, steelFrame.evidence);
    const codes = findings.map((f) => f.code);
    expect(codes).not.toContain("PAYMENT_DISPUTE_FOUND");
    expect(codes).not.toContain("PAYMENT_RECEIPT_CONFIRMED");
  });

  it("overall risk is high", () => {
    const findings = evaluateInvoiceRisk(steelFrame.invoice, steelFrame.facts, steelFrame.evidence);
    expect(overallRisk(findings)).toBe("high");
  });
});

describe("evaluateInvoiceRisk — rule isolation", () => {
  const baseInvoice: Invoice = {
    id: "TEST-1",
    invoiceNumber: "TEST-1",
    projectName: "Test Project",
    vendorName: "Test Vendor",
    amount: 1000,
    invoiceDate: "2026-01-01",
    dueDate: "2026-01-15",
    status: "unpaid",
    referencedChangeOrders: []
  };

  it("does not raise OVERDUE_INVOICE for a paid invoice past its due date", () => {
    const facts: PaymentFact[] = [{ key: "invoice_due_date", value: "2026-01-15", evidenceId: "EV-A" }];
    const evidence: Evidence[] = [{ id: "EV-A", documentId: "DOC-A", label: "Invoice", snippet: "Due 2026-01-15" }];
    const findings = evaluateInvoiceRisk({ ...baseInvoice, status: "paid" }, facts, evidence);
    expect(findings.map((f) => f.code)).not.toContain("OVERDUE_INVOICE");
  });

  it("does not raise OVERDUE_INVOICE for a not-yet-due invoice", () => {
    const findings = evaluateInvoiceRisk({ ...baseInvoice, dueDate: "2099-01-01" }, [], []);
    expect(findings.map((f) => f.code)).not.toContain("OVERDUE_INVOICE");
  });

  it("requires both waiver_required and waiver_status=missing before raising MISSING_REQUIRED_WAIVER", () => {
    const onlyRequired: PaymentFact[] = [{ key: "waiver_required", value: true, evidenceId: "EV-B" }];
    const evidence: Evidence[] = [{ id: "EV-B", documentId: "DOC-B", label: "Contract", snippet: "Waiver required" }];
    const findings = evaluateInvoiceRisk(baseInvoice, onlyRequired, evidence);
    expect(findings.map((f) => f.code)).not.toContain("MISSING_REQUIRED_WAIVER");
  });

  it("only raises PENDING_CHANGE_ORDER when the invoice actually references the pending CO", () => {
    const facts: PaymentFact[] = [
      { key: "change_order_status", value: "pending GC signature", evidenceId: "EV-C" },
      { key: "referenced_change_order", value: "CO #9", evidenceId: "EV-D" }
    ];
    const evidence: Evidence[] = [
      { id: "EV-C", documentId: "DOC-C", label: "CO Log", snippet: "CO #9 pending" },
      { id: "EV-D", documentId: "DOC-D", label: "Invoice", snippet: "Ref CO #9" }
    ];
    // Invoice references a different CO than the one on file.
    const findings = evaluateInvoiceRisk(
      { ...baseInvoice, referencedChangeOrders: ["CO #1"] },
      facts,
      evidence
    );
    expect(findings.map((f) => f.code)).not.toContain("PENDING_CHANGE_ORDER");
  });

  it("raises PAYMENT_DISPUTE_FOUND only when dispute_status=disputed is present", () => {
    const facts: PaymentFact[] = [{ key: "dispute_status", value: "disputed", evidenceId: "EV-E" }];
    const evidence: Evidence[] = [{ id: "EV-E", documentId: "DOC-E", label: "Email", snippet: "Disputed" }];
    const findings = evaluateInvoiceRisk(baseInvoice, facts, evidence);
    expect(findings.map((f) => f.code)).toContain("PAYMENT_DISPUTE_FOUND");
  });

  it("never emits a finding citing an evidence ID that was not supplied (defensive grounding)", () => {
    // waiver facts reference an evidence ID absent from the supplied evidence list.
    const facts: PaymentFact[] = [
      { key: "waiver_required", value: true, evidenceId: "EV-GHOST-1" },
      { key: "waiver_status", value: "missing", evidenceId: "EV-GHOST-2" }
    ];
    const findings = evaluateInvoiceRisk(baseInvoice, facts, []);
    const missingWaiverFinding = findings.find((f) => f.code === "MISSING_REQUIRED_WAIVER");
    expect(missingWaiverFinding?.evidenceIds).toEqual([]);
  });
});

describe("overallRisk", () => {
  it("returns 'none' for no findings", () => {
    expect(overallRisk([])).toBe("none");
  });

  it("returns 'high' if any finding is high severity", () => {
    expect(
      overallRisk([
        { code: "OVERDUE_INVOICE", severity: "high", description: "", evidenceIds: [] },
        { code: "PENDING_CHANGE_ORDER", severity: "medium", description: "", evidenceIds: [] }
      ])
    ).toBe("high");
  });

  it("returns 'medium' when the highest severity present is medium", () => {
    expect(
      overallRisk([{ code: "PENDING_CHANGE_ORDER", severity: "medium", description: "", evidenceIds: [] }])
    ).toBe("medium");
  });

  it("returns 'low' when only low-severity findings are present", () => {
    expect(
      overallRisk([{ code: "PAYMENT_RECEIPT_CONFIRMED", severity: "low", description: "", evidenceIds: [] }])
    ).toBe("low");
  });
});
