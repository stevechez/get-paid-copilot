import type { Evidence, Invoice, PaymentFact } from "@/lib/domain/types";

export const demoInvoice: Invoice = {
  id: "INV-2024-089",
  invoiceNumber: "INV-2024-089",
  projectName: "Commercial High-Rise — Phase 2",
  vendorName: "SteelFrame Construction LLC",
  amount: 42500,
  invoiceDate: "2026-06-26",
  dueDate: "2026-07-26",
  status: "unpaid",
  referencedChangeOrders: ["CO #3"]
};

export const demoFacts: PaymentFact[] = [
  { key: "invoice_amount", value: 42500, evidenceId: "EV-001" },
  { key: "invoice_due_date", value: "2026-07-26", evidenceId: "EV-001" },
  { key: "referenced_change_order", value: "CO #3", evidenceId: "EV-002" },
  { key: "waiver_required", value: true, evidenceId: "EV-003" },
  { key: "waiver_status", value: "missing", evidenceId: "EV-004" },
  { key: "change_order_status", value: "pending GC signature", evidenceId: "EV-005" },
  { key: "gc_email_status", value: "accounting reviewing latest pay application", evidenceId: "EV-006" }
];

export const demoEvidence: Evidence[] = [
  {
    id: "EV-001",
    documentId: "DOC-INVOICE",
    label: "Invoice_INV-2024-089",
    snippet: "Invoice INV-2024-089 — Total Due: $42,500.00"
  },
  {
    id: "EV-002",
    documentId: "DOC-INVOICE",
    label: "Invoice_INV-2024-089",
    snippet: "Reference: Change Order #3"
  },
  {
    id: "EV-003",
    documentId: "DOC-CONTRACT",
    label: "Contract_SteelFrame",
    snippet: "Required conditional waiver must be provided before disbursement."
  },
  {
    id: "EV-004",
    documentId: "DOC-WAIVER",
    label: "Lien_Waiver_Log",
    snippet: "CO #3 — Conditional Lien Waiver — MISSING"
  },
  {
    id: "EV-005",
    documentId: "DOC-CO",
    label: "CO_Log",
    snippet: "Change Order #3 — Amount: $8,750 — Status: Pending GC Signature"
  },
  {
    id: "EV-006",
    documentId: "DOC-EMAIL",
    label: "GC_Email_Thread",
    snippet: "Accounting is reviewing the latest pay application."
  }
];
