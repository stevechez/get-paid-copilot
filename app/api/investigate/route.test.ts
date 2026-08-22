import { describe, expect, it, vi, beforeEach } from "vitest";
import type { InvestigationResult } from "@/lib/domain/types";

const investigateInvoiceMock = vi.fn();
vi.mock("@/lib/ai/investigator", () => ({
  investigateInvoice: (...args: unknown[]) => investigateInvoiceMock(...args)
}));

const { POST } = await import("@/app/api/investigate/route");

const aiResult: InvestigationResult = {
  summary: "The invoice is overdue.",
  causalityStatus: "unverified",
  findings: [{ text: "Invoice is overdue.", evidenceIds: ["EV-001"] }],
  recommendedAction: "Ask the GC to confirm payment status.",
  draftEmail: { subject: "Payment Status", body: "Hi [Contact], ..." },
  source: "ai"
};

function request(body: unknown) {
  return new Request("http://localhost/api/investigate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
}

describe("POST /api/investigate", () => {
  beforeEach(() => investigateInvoiceMock.mockReset());

  it("returns 400 when invoiceId is missing", async () => {
    const res = await POST(request({}));
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/invoiceId/i);
    expect(investigateInvoiceMock).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown invoice", async () => {
    const res = await POST(request({ invoiceId: "DOES-NOT-EXIST" }));
    expect(res.status).toBe(404);
    expect(investigateInvoiceMock).not.toHaveBeenCalled();
  });

  it("returns the deterministic findings and AI investigation for a known invoice (success path)", async () => {
    investigateInvoiceMock.mockResolvedValue(aiResult);
    const res = await POST(request({ invoiceId: "INV-2024-089" }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.findings.map((f: { code: string }) => f.code)).toEqual([
      "OVERDUE_INVOICE",
      "MISSING_REQUIRED_WAIVER",
      "PENDING_CHANGE_ORDER"
    ]);
    expect(json.investigation.source).toBe("ai");
  });

  it("still returns 200 with deterministic findings when the AI layer reports a fallback result", async () => {
    investigateInvoiceMock.mockResolvedValue({ ...aiResult, source: "fallback" });
    const res = await POST(request({ invoiceId: "INV-2024-089" }));
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.investigation.source).toBe("fallback");
    expect(json.findings.length).toBe(3);
  });

  it("handles a malformed (non-JSON) request body as a 400 rather than crashing", async () => {
    const res = await POST(
      new Request("http://localhost/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "not json"
      })
    );
    expect(res.status).toBe(400);
  });
});
