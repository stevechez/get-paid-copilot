import type { Evidence, Invoice, PaymentFact } from "@/lib/domain/types";

export type InvoiceScenario = {
  invoice: Invoice;
  facts: PaymentFact[];
  evidence: Evidence[];
};

export const demoScenarios: InvoiceScenario[] = [
  {
    invoice: {
      id: "INV-2024-089",
      invoiceNumber: "INV-2024-089",
      projectName: "Commercial High-Rise — Phase 2",
      vendorName: "SteelFrame Construction LLC",
      amount: 42500,
      invoiceDate: "2026-06-26",
      dueDate: "2026-07-26",
      status: "unpaid",
      referencedChangeOrders: ["CO #3"]
    },
    facts: [
      { key: "invoice_amount", value: 42500, evidenceId: "EV-001" },
      { key: "invoice_due_date", value: "2026-07-26", evidenceId: "EV-001" },
      { key: "referenced_change_order", value: "CO #3", evidenceId: "EV-002" },
      { key: "waiver_required", value: true, evidenceId: "EV-003" },
      { key: "waiver_status", value: "missing", evidenceId: "EV-004" },
      { key: "change_order_status", value: "pending GC signature", evidenceId: "EV-005" },
      { key: "gc_email_status", value: "accounting reviewing latest pay application", evidenceId: "EV-006" }
    ],
    evidence: [
      { id: "EV-001", documentId: "DOC-INVOICE", label: "Invoice_INV-2024-089", snippet: "Invoice INV-2024-089 — Total Due: $42,500.00" },
      { id: "EV-002", documentId: "DOC-INVOICE", label: "Invoice_INV-2024-089", snippet: "Reference: Change Order #3" },
      { id: "EV-003", documentId: "DOC-CONTRACT", label: "Contract_SteelFrame", snippet: "Required conditional waiver must be provided before disbursement." },
      { id: "EV-004", documentId: "DOC-WAIVER", label: "Lien_Waiver_Log", snippet: "CO #3 — Conditional Lien Waiver — MISSING" },
      { id: "EV-005", documentId: "DOC-CO", label: "CO_Log", snippet: "Change Order #3 — Amount: $8,750 — Status: Pending GC Signature" },
      { id: "EV-006", documentId: "DOC-EMAIL", label: "GC_Email_Thread", snippet: "Accounting is reviewing the latest pay application." }
    ]
  },
  {
    invoice: {
      id: "INV-2024-071",
      invoiceNumber: "INV-2024-071",
      projectName: "Riverside Medical Center — Phase 1",
      vendorName: "Cascade Electrical Co.",
      amount: 18250,
      invoiceDate: "2026-06-01",
      dueDate: "2026-06-15",
      status: "paid",
      referencedChangeOrders: []
    },
    facts: [
      { key: "invoice_amount", value: 18250, evidenceId: "EV-007" },
      { key: "invoice_due_date", value: "2026-06-15", evidenceId: "EV-007" },
      { key: "payment_status", value: "paid", evidenceId: "EV-008" }
    ],
    evidence: [
      { id: "EV-007", documentId: "DOC-INVOICE-071", label: "Invoice_INV-2024-071", snippet: "Invoice INV-2024-071 — Total Due: $18,250.00" },
      { id: "EV-008", documentId: "DOC-PAYMENT-071", label: "Payment_Confirmation_071", snippet: "Payment received in full — INV-2024-071 — $18,250.00 — Cleared 2026-06-14" }
    ]
  },
  {
    invoice: {
      id: "INV-2024-102",
      invoiceNumber: "INV-2024-102",
      projectName: "Lakeside Office Park — Building B",
      vendorName: "Bright Line Plumbing Inc.",
      amount: 9400,
      invoiceDate: "2026-06-20",
      dueDate: "2026-07-10",
      status: "unpaid",
      referencedChangeOrders: []
    },
    facts: [
      { key: "invoice_amount", value: 9400, evidenceId: "EV-009" },
      { key: "invoice_due_date", value: "2026-07-10", evidenceId: "EV-009" }
    ],
    evidence: [
      { id: "EV-009", documentId: "DOC-INVOICE-102", label: "Invoice_INV-2024-102", snippet: "Invoice INV-2024-102 — Total Due: $9,400.00 — Due 2026-07-10" }
    ]
  },
  {
    invoice: {
      id: "INV-2024-118",
      invoiceNumber: "INV-2024-118",
      projectName: "Riverside Medical Center — Phase 1",
      vendorName: "Timber & Stone Masonry LLC",
      amount: 27600,
      invoiceDate: "2026-08-05",
      dueDate: "2026-09-04",
      status: "unpaid",
      referencedChangeOrders: []
    },
    facts: [
      { key: "invoice_amount", value: 27600, evidenceId: "EV-010" },
      { key: "invoice_due_date", value: "2026-09-04", evidenceId: "EV-010" }
    ],
    evidence: [
      { id: "EV-010", documentId: "DOC-INVOICE-118", label: "Invoice_INV-2024-118", snippet: "Invoice INV-2024-118 — Total Due: $27,600.00 — Due 2026-09-04" }
    ]
  },
  {
    invoice: {
      id: "INV-2024-126",
      invoiceNumber: "INV-2024-126",
      projectName: "Lakeside Office Park — Building B",
      vendorName: "Apex Drywall & Paint Co.",
      amount: 15300,
      invoiceDate: "2026-07-01",
      dueDate: "2026-07-21",
      status: "unpaid",
      referencedChangeOrders: []
    },
    facts: [
      { key: "invoice_amount", value: 15300, evidenceId: "EV-011" },
      { key: "invoice_due_date", value: "2026-07-21", evidenceId: "EV-011" },
      { key: "waiver_required", value: true, evidenceId: "EV-012" },
      { key: "waiver_status", value: "missing", evidenceId: "EV-013" }
    ],
    evidence: [
      { id: "EV-011", documentId: "DOC-INVOICE-126", label: "Invoice_INV-2024-126", snippet: "Invoice INV-2024-126 — Total Due: $15,300.00 — Due 2026-07-21" },
      { id: "EV-012", documentId: "DOC-CONTRACT-126", label: "Contract_ApexDrywall", snippet: "Unconditional waiver required prior to final payment release." },
      { id: "EV-013", documentId: "DOC-WAIVER-126", label: "Lien_Waiver_Log", snippet: "INV-2024-126 — Unconditional Waiver — MISSING" }
    ]
  },
  {
    invoice: {
      id: "INV-2024-133",
      invoiceNumber: "INV-2024-133",
      projectName: "Riverside Medical Center — Phase 1",
      vendorName: "Golden State Glass & Glazing",
      amount: 22150,
      invoiceDate: "2026-07-05",
      dueDate: "2026-07-25",
      status: "unpaid",
      referencedChangeOrders: []
    },
    facts: [
      { key: "invoice_amount", value: 22150, evidenceId: "EV-014" },
      { key: "invoice_due_date", value: "2026-07-25", evidenceId: "EV-014" },
      { key: "dispute_status", value: "disputed", evidenceId: "EV-015" }
    ],
    evidence: [
      { id: "EV-014", documentId: "DOC-INVOICE-133", label: "Invoice_INV-2024-133", snippet: "Invoice INV-2024-133 — Total Due: $22,150.00 — Due 2026-07-25" },
      { id: "EV-015", documentId: "DOC-EMAIL-133", label: "GC_Email_Thread_133", snippet: "GC disputes glazing quantities billed on INV-2024-133; requests revised invoice before payment." }
    ]
  }
];

export function getScenario(id: string): InvoiceScenario | undefined {
  return demoScenarios.find((scenario) => scenario.invoice.id === id);
}

// Backward compatibility: export first scenario data as the original single-invoice exports
export const demoInvoice = demoScenarios[0].invoice;
export const demoFacts = demoScenarios[0].facts;
export const demoEvidence = demoScenarios[0].evidence;
