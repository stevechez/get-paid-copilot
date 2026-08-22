import { describe, expect, it, vi } from "vitest";
import type { Evidence, Invoice, PaymentFact, RiskFinding } from "@/lib/domain/types";

// Mock the AI SDK's generateText — these tests exercise our grounding/validation
// logic and fail-closed fallback behavior, not the real Vercel AI Gateway call.
const generateTextMock = vi.fn();
vi.mock("ai", async () => {
  const actual = await vi.importActual<typeof import("ai")>("ai");
  return {
    ...actual,
    generateText: generateTextMock
  };
});

const { investigateInvoice, validate } = await import("@/lib/ai/investigator");

const invoice: Invoice = {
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

const facts: PaymentFact[] = [{ key: "invoice_amount", value: 42500, evidenceId: "EV-001" }];

const evidence: Evidence[] = [
  { id: "EV-001", documentId: "DOC-INVOICE", label: "Invoice", snippet: "Total Due: $42,500.00" },
  { id: "EV-003", documentId: "DOC-CONTRACT", label: "Contract", snippet: "Waiver required." }
];

const findings: RiskFinding[] = [
  { code: "OVERDUE_INVOICE", severity: "high", description: "Invoice is past due.", evidenceIds: ["EV-001"] }
];

const validAiOutput = {
  summary: "The invoice is overdue and a waiver is outstanding.",
  causalityStatus: "unverified" as const,
  findings: [{ text: "Invoice is overdue.", evidenceIds: ["EV-001"] }],
  recommendedAction: "Ask the GC to confirm payment status.",
  draftEmail: { subject: "Payment Status", body: "Hi [Contact], ..." }
};

describe("validate — evidence-grounding guardrail", () => {
  it("accepts output that only cites supplied evidence IDs and tags it as AI-sourced", () => {
    const result = validate(validAiOutput, evidence);
    expect(result.source).toBe("ai");
    expect(result.summary).toBe(validAiOutput.summary);
  });

  it("rejects output that cites an evidence ID the application never supplied", () => {
    const ungrounded = {
      ...validAiOutput,
      findings: [{ text: "Invented claim.", evidenceIds: ["EV-999"] }]
    };
    expect(() => validate(ungrounded, evidence)).toThrow(/evidence ID/i);
  });

  it("rejects output with zero findings", () => {
    expect(() => validate({ ...validAiOutput, findings: [] }, evidence)).toThrow(/no findings/i);
  });
});

describe("investigateInvoice — success path", () => {
  // Reset is done inline at the top of each test rather than via beforeEach:
  // a beforeEach-scheduled mockReset() shifts the microtask timing enough
  // that Node's unhandled-rejection detector flags the mocked rejection
  // below as unhandled even though investigateInvoice's own try/catch does
  // handle it (verified independently). Inline reset avoids the false positive.

  it("returns a grounded AI result when the model call succeeds with valid, grounded output", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockResolvedValue({ output: validAiOutput });
    const result = await investigateInvoice({ invoice, facts, findings, evidence });
    expect(result.source).toBe("ai");
    expect(result.causalityStatus).toBe("unverified");
  });
});

describe("investigateInvoice — fail-closed fallback", () => {
  it("falls back to the deterministic investigation when the model call throws", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockImplementation(() => Promise.reject(new Error("network error")));
    const result = await investigateInvoice({ invoice, facts, findings, evidence });
    expect(result.source).toBe("fallback");
    expect(result.causalityStatus).toBe("unverified");
    expect(result.findings.length).toBeGreaterThan(0);
  });

  it("falls back when the model output cites an unknown evidence ID (malformed/ungrounded output)", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockResolvedValue({
      output: { ...validAiOutput, findings: [{ text: "Invented.", evidenceIds: ["EV-DOES-NOT-EXIST"] }] }
    });
    const result = await investigateInvoice({ invoice, facts, findings, evidence });
    expect(result.source).toBe("fallback");
  });

  it("falls back when the model returns no findings", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockResolvedValue({ output: { ...validAiOutput, findings: [] } });
    const result = await investigateInvoice({ invoice, facts, findings, evidence });
    expect(result.source).toBe("fallback");
  });

  it("never presents fallback text as if it came from the model", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockImplementation(() => Promise.reject(new Error("gateway unavailable")));
    const result = await investigateInvoice({ invoice, facts, findings, evidence });
    expect(result.source).toBe("fallback");
  });

  it("fallback for zero findings reports no outstanding risk rather than fabricating one", async () => {
    generateTextMock.mockReset();
    generateTextMock.mockImplementation(() => Promise.reject(new Error("network error")));
    const result = await investigateInvoice({ invoice, facts, findings: [], evidence });
    expect(result.source).toBe("fallback");
    expect(result.findings).toEqual([]);
  });
});
