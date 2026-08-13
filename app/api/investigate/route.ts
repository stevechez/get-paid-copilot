import { NextResponse } from "next/server";
import { getScenario } from "@/lib/demo/data";
import { evaluateInvoiceRisk } from "@/lib/domain/risk-engine";
import { investigateInvoice } from "@/lib/ai/investigator";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const invoiceId = body?.invoiceId;

  if (typeof invoiceId !== "string") {
    return NextResponse.json({ error: "invoiceId is required" }, { status: 400 });
  }

  const scenario = getScenario(invoiceId);
  if (!scenario) {
    return NextResponse.json({ error: "Unknown invoice" }, { status: 404 });
  }

  const { invoice, facts, evidence } = scenario;
  const findings = evaluateInvoiceRisk(invoice, facts, evidence);

  const result = await investigateInvoice({
    invoice,
    facts,
    findings,
    evidence
  });

  return NextResponse.json({
    invoice,
    facts,
    findings,
    evidence,
    investigation: result
  });
}
