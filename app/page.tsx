"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { demoScenarios } from "@/lib/demo/data";
import { evaluateInvoiceRisk, overallRisk } from "@/lib/domain/risk-engine";
import { isOverdue, daysOverdue } from "@/lib/domain/reference-date";
import { loadInvoiceState } from "@/lib/client/persistence";
import type { RiskFinding } from "@/lib/domain/types";

const RISK_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2, none: 3 };

type Row = {
  id: string;
  invoiceNumber: string;
  vendorName: string;
  projectName: string;
  amount: number;
  dueDate: string;
  status: "unpaid" | "paid";
  findings: RiskFinding[];
  risk: "high" | "medium" | "low" | "none";
  investigated: boolean;
  followedUp: boolean;
};

export default function Dashboard() {
  const [rows, setRows] = useState<Row[]>([]);

  // One-time hydration on mount: computes risk findings and reads persisted
  // per-invoice state from localStorage. Not a reactive sync of in-React
  // state, so react-hooks/set-state-in-effect doesn't apply here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const computed = demoScenarios.map(({ invoice, facts, evidence }) => {
      const findings = evaluateInvoiceRisk(invoice, facts, evidence);
      const persisted = loadInvoiceState(invoice.id);
      return {
        id: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        vendorName: invoice.vendorName,
        projectName: invoice.projectName,
        amount: invoice.amount,
        dueDate: invoice.dueDate,
        status: invoice.status,
        findings,
        risk: overallRisk(findings),
        investigated: Boolean(persisted?.investigation),
        followedUp: Boolean(persisted?.followedUp)
      };
    });
    computed.sort((a, b) => RISK_ORDER[a.risk] - RISK_ORDER[b.risk]);
    setRows(computed);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const totalOutstanding = demoScenarios
    .filter((scenario) => scenario.invoice.status !== "paid")
    .reduce((sum, scenario) => sum + scenario.invoice.amount, 0);

  const totalAtRisk = rows
    .filter((row) => row.status !== "paid" && row.findings.length > 0)
    .reduce((sum, row) => sum + row.amount, 0);

  return (
    <main className="min-h-screen bg-[#0b0d10] text-zinc-100">
      <header className="border-b border-zinc-800 px-8 py-5">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between">
          <div>
            <div className="text-lg font-semibold">Get Paid Copilot</div>
            <div className="text-sm text-zinc-500">Payment investigation workspace</div>
          </div>
          <div className="rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">
            SYNTHETIC DEMO
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1500px] px-8 py-8">
        <div className="mb-2 text-sm text-zinc-500">INVOICES</div>
        <h1 className="mb-6 text-3xl font-semibold">Find the invoices most likely to get stuck</h1>

        <div className="mb-6 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
            <div className="text-xs tracking-widest text-zinc-500">TOTAL OUTSTANDING</div>
            <div className="mt-2 text-2xl font-semibold">${totalOutstanding.toLocaleString()}</div>
          </div>
          <div className="rounded-xl border border-red-900/60 bg-red-950/10 p-4">
            <div className="text-xs tracking-widest text-red-400">AT RISK</div>
            <div className="mt-2 text-2xl font-semibold text-red-400">${totalAtRisk.toLocaleString()}</div>
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-zinc-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-950 text-xs uppercase tracking-widest text-zinc-500">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Vendor / Project</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Due</th>
                <th className="px-4 py-3">Risk</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-zinc-800 hover:bg-zinc-900/50">
                  <td className="px-4 py-4">
                    <Link href={`/invoices/${row.id}`} className="font-medium text-white hover:underline">
                      {row.invoiceNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-zinc-400">
                    {row.vendorName}
                    <div className="text-xs text-zinc-600">{row.projectName}</div>
                  </td>
                  <td className="px-4 py-4">${row.amount.toLocaleString()}</td>
                  <td className="px-4 py-4 text-zinc-400">
                    {row.status === "paid"
                      ? "Paid"
                      : isOverdue(row.dueDate)
                        ? `${daysOverdue(row.dueDate)} days overdue`
                        : "Not yet due"}
                  </td>
                  <td className="px-4 py-4">
                    <RiskBadge risk={row.risk} />
                  </td>
                  <td className="px-4 py-4">
                    {row.investigated || row.followedUp ? (
                      <div className="flex gap-2">
                        {row.investigated && (
                          <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-xs text-zinc-400">
                            Investigated
                          </span>
                        )}
                        {row.followedUp && (
                          <span className="rounded-full border border-emerald-800/60 px-2 py-0.5 text-xs text-emerald-400">
                            Followed up
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-zinc-600">Not reviewed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-zinc-600">
          <CheckCircle2 size={14} />
          Demo uses synthetic construction records. No legal advice or autonomous action is provided.
        </div>
      </div>
    </main>
  );
}

function RiskBadge({ risk }: { risk: "high" | "medium" | "low" | "none" }) {
  const label = risk === "none" ? "ON TRACK" : risk.toUpperCase();
  const color =
    risk === "high"
      ? "border-red-800/60 bg-red-950/20 text-red-400"
      : risk === "medium"
        ? "border-amber-800/60 bg-amber-950/20 text-amber-400"
        : risk === "low"
          ? "border-zinc-700 bg-zinc-900/40 text-zinc-300"
          : "border-emerald-800/60 bg-emerald-950/20 text-emerald-400";
  return <span className={`rounded-full border px-2 py-1 text-xs font-medium ${color}`}>{label}</span>;
}
