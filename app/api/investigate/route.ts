import { NextResponse } from "next/server";
import { demoEvidence, demoFacts, demoInvoice } from "@/lib/demo/data";
import { evaluateInvoiceRisk } from "@/lib/domain/risk-engine";
import { investigateInvoice } from "@/lib/ai/investigator";

export async function POST() {
  const findings = evaluateInvoiceRisk(demoInvoice, demoFacts, demoEvidence);

  const result = await investigateInvoice({
    invoice: demoInvoice,
    facts: demoFacts,
    findings,
    evidence: demoEvidence
  });

  return NextResponse.json({
    invoice: demoInvoice,
    facts: demoFacts,
    findings,
    evidence: demoEvidence,
    investigation: result
  });
}
