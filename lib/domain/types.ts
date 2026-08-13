export type Evidence = {
  id: string;
  documentId: string;
  label: string;
  snippet: string;
};

export type Invoice = {
  id: string;
  invoiceNumber: string;
  projectName: string;
  vendorName: string;
  amount: number;
  invoiceDate: string;
  dueDate: string;
  status: "unpaid" | "paid";
  referencedChangeOrders: string[];
};

export type PaymentFact = {
  key: string;
  value: string | number | boolean;
  evidenceId?: string;
};

export type RiskFinding = {
  code:
    | "OVERDUE_INVOICE"
    | "MISSING_REQUIRED_WAIVER"
    | "PENDING_CHANGE_ORDER"
    | "PAYMENT_DISPUTE_FOUND"
    | "PAYMENT_RECEIPT_CONFIRMED";
  severity: "high" | "medium" | "low";
  description: string;
  evidenceIds: string[];
};

export type InvestigationResult = {
  summary: string;
  causalityStatus: "confirmed" | "unverified";
  findings: Array<{
    text: string;
    evidenceIds: string[];
  }>;
  recommendedAction: string;
  draftEmail: {
    subject: string;
    body: string;
  };
  // "ai" when a real model call produced this result, "fallback" when the
  // deterministic canned response was used instead (no model configured,
  // the call failed, or its output failed validation). The UI should
  // disclose "fallback" rather than presenting it as a live AI response.
  source: "ai" | "fallback";
};
