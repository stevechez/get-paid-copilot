"use client";

import { useRef, useState } from "react";
import { ArrowRight, CheckCircle2, Check, FileSearch, Loader2, ShieldAlert } from "lucide-react";
import { demoEvidence, demoFacts, demoInvoice } from "@/lib/demo/data";
import { evaluateInvoiceRisk } from "@/lib/domain/risk-engine";
import type { Evidence, InvestigationResult, RiskFinding } from "@/lib/domain/types";

type Stage = "idle" | "diagnosed" | "investigating" | "investigated" | "investigation_failed";

const SEVERITY_LABEL: Record<RiskFinding["severity"], string> = {
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW"
};

export default function Home() {
  const [stage, setStage] = useState<Stage>("idle");
  const [findings, setFindings] = useState<RiskFinding[]>([]);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [showDraft, setShowDraft] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const draftRef = useRef<HTMLTextAreaElement>(null);

  const daysOverdue = Math.round(
    (Date.parse("2026-08-13") - Date.parse(demoInvoice.dueDate)) / (1000 * 60 * 60 * 24)
  );

  function runDiagnostic() {
    // Deterministic. Runs entirely from seeded facts/evidence — no network call.
    setFindings(evaluateInvoiceRisk(demoInvoice, demoFacts, demoEvidence));
    setStage("diagnosed");
  }

  async function runInvestigation() {
    setStage("investigating");
    try {
      const res = await fetch("/api/investigate", { method: "POST" });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      setInvestigation(data.investigation as InvestigationResult);
      setStage("investigated");
    } catch {
      setStage("investigation_failed");
    }
  }

  async function copyEmail() {
    if (!investigation) return;
    // Copy whatever is currently in the textarea, including any edits the
    // user made — not the original AI-generated draft.
    const text =
      draftRef.current?.value ??
      `Subject: ${investigation.draftEmail.subject}\n\n${investigation.draftEmail.body}`;
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error("Clipboard API unavailable");
      }
      setCopied(true);
      setCopyFailed(false);
    } catch {
      // Clipboard permission can be denied or unavailable; fall back to a
      // manual copy so the user is never stuck with no feedback.
      setCopied(false);
      setCopyFailed(true);
    }
    setTimeout(() => {
      setCopied(false);
      setCopyFailed(false);
    }, 2500);
  }

  const evidenceById = new Map<string, Evidence>(demoEvidence.map((item) => [item.id, item]));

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
        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="mb-2 text-sm text-zinc-500">INVOICE INVESTIGATION</div>
            <h1 className="text-3xl font-semibold">{demoInvoice.invoiceNumber}</h1>
            <p className="mt-1 text-zinc-400">
              {demoInvoice.projectName} · {demoInvoice.vendorName}
            </p>
          </div>
          <button
            onClick={runDiagnostic}
            disabled={stage !== "idle"}
            className="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black disabled:opacity-40"
          >
            {stage === "idle" ? "Run Diagnostic" : "Diagnostic complete"} <ArrowRight size={16} />
          </button>
        </div>

        <div className="mb-6 grid grid-cols-4 gap-3">
          <Metric label="AMOUNT" value={`$${demoInvoice.amount.toLocaleString()}`} />
          <Metric label="STATUS" value="OVERDUE" danger />
          <Metric label="DAYS OVERDUE" value={String(daysOverdue)} danger />
          <Metric
            label="RISK"
            value={stage === "idle" ? "PENDING" : findings.length > 0 ? "HIGH" : "LOW"}
            danger={stage !== "idle" && findings.length > 0}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr_360px]">
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold">
              <FileSearch size={16} />
              What we know
            </div>

            <div className="space-y-4">
              <Fact label="Invoice" value={demoInvoice.invoiceNumber} />
              <Fact label="Amount" value={`$${demoInvoice.amount.toLocaleString()}.00`} />
              <Fact label="Due date" value="Jul 26, 2026" />
              <Fact label="Project" value={demoInvoice.projectName} />
              <Fact label="Vendor" value={demoInvoice.vendorName} />
              <Fact label="Referenced CO" value={demoInvoice.referencedChangeOrders.join(", ")} />
              <Fact label="Waiver" value="Required / Missing" danger />
            </div>
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold">
              <ShieldAlert size={16} />
              Why payment may be delayed
            </div>

            {stage === "idle" && (
              <EmptyState text="Click Run Diagnostic to evaluate this invoice against deterministic payment-risk rules." />
            )}

            {stage !== "idle" && (
              <>
                <div className="mb-5 rounded-xl border border-red-900/60 bg-red-950/20 p-5">
                  <div className="mb-2 text-xs font-semibold tracking-widest text-red-400">
                    {findings.length} UNRESOLVED PAYMENT CONDITION{findings.length === 1 ? "" : "S"} DETECTED
                  </div>
                  <p className="text-sm leading-6 text-zinc-400">
                    The available records identify potential administrative blockers, but they do not
                    establish which condition is actually causing the payment delay.
                  </p>
                  <div className="mt-4 inline-flex rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">
                    CAUSALITY: UNVERIFIED
                  </div>
                </div>

                <div className="space-y-3">
                  {findings.map((finding) => (
                    <div key={finding.code} className="rounded-lg border border-zinc-800 p-4">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">{finding.code.replaceAll("_", " ")}</div>
                        <span className="text-xs text-zinc-500">{SEVERITY_LABEL[finding.severity]}</span>
                      </div>
                      <p className="mt-2 text-sm leading-6 text-zinc-400">{finding.description}</p>
                      <div className="mt-2 flex gap-2 text-xs font-mono text-zinc-600">
                        {finding.evidenceIds.map((id) => (
                          <span key={id}>{id}</span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-6">
                  <div className="mb-3 text-sm font-semibold">Evidence</div>
                  <div className="space-y-2">
                    {demoEvidence.map((item) => (
                      <div key={item.id} className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs">
                          <span className="font-mono text-zinc-500">{item.id}</span>
                          <span className="text-zinc-400">{item.label}</span>
                        </div>
                        <div className="text-sm text-zinc-300">&ldquo;{item.snippet}&rdquo;</div>
                      </div>
                    ))}
                  </div>
                </div>

                {stage === "diagnosed" && (
                  <button
                    onClick={runInvestigation}
                    className="mt-6 w-full rounded-lg bg-white px-4 py-3 text-sm font-medium text-black"
                  >
                    Run Investigation
                  </button>
                )}

                {stage === "investigating" && (
                  <div className="mt-6 flex items-center justify-center gap-2 rounded-lg border border-zinc-800 py-3 text-sm text-zinc-400">
                    <Loader2 size={16} className="animate-spin" /> Running investigation…
                  </div>
                )}

                {stage === "investigation_failed" && (
                  <div className="mt-6 rounded-lg border border-amber-900/60 bg-amber-950/20 p-4 text-sm text-amber-300">
                    AI investigation unavailable. The deterministic facts, findings, and evidence above remain
                    valid and were not affected.
                    <button
                      onClick={runInvestigation}
                      className="mt-3 block rounded-lg border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {stage === "investigated" && investigation && (
                  <div className="mt-6 rounded-xl border border-zinc-800 bg-zinc-900/30 p-5">
                    <div className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-widest text-zinc-500">
                      AI INVESTIGATION
                      {investigation.source === "fallback" && (
                        <span className="rounded-full border border-amber-800/60 px-2 py-0.5 text-[10px] font-medium tracking-normal text-amber-400">
                          DETERMINISTIC FALLBACK — MODEL UNAVAILABLE
                        </span>
                      )}
                    </div>
                    <p className="text-sm leading-6 text-zinc-300">{investigation.summary}</p>
                    <div className="mt-4 inline-flex rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">
                      CAUSALITY: {investigation.causalityStatus.toUpperCase()}
                    </div>
                    <div className="mt-4 space-y-3">
                      {investigation.findings.map((item, idx) => (
                        <div key={idx} className="text-sm leading-6 text-zinc-400">
                          <span className="text-zinc-300">{item.text}</span>{" "}
                          <span className="font-mono text-xs text-zinc-600">
                            [{item.evidenceIds.join(", ")}]
                          </span>
                          {item.evidenceIds.some((id) => !evidenceById.has(id)) && (
                            <span className="ml-2 text-xs text-red-400">unverified evidence reference</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>

          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 text-sm font-semibold">What to do next</div>

            {stage !== "investigated" || !investigation ? (
              <EmptyState text="Recommended action and draft email appear after the investigation runs." />
            ) : (
              <>
                <div className="rounded-xl border border-zinc-800 p-4">
                  <div className="mb-2 text-xs font-semibold tracking-widest text-zinc-500">
                    RECOMMENDED ACTION
                  </div>
                  <p className="text-sm leading-6 text-zinc-300">{investigation.recommendedAction}</p>
                </div>

                {!showDraft ? (
                  <button
                    onClick={() => setShowDraft(true)}
                    className="mt-4 w-full rounded-lg bg-white px-4 py-3 text-sm font-medium text-black"
                  >
                    Generate Draft
                  </button>
                ) : (
                  <div className="mt-5">
                    <div className="mb-2 text-xs font-semibold tracking-widest text-zinc-500">DRAFT EMAIL</div>
                    <textarea
                      ref={draftRef}
                      className="h-56 w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm leading-6 text-zinc-300 focus:outline-none"
                      defaultValue={`Subject: ${investigation.draftEmail.subject}\n\n${investigation.draftEmail.body}`}
                    />
                    <button
                      onClick={copyEmail}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300"
                    >
                      {copied ? <Check size={14} /> : null}
                      {copied ? "Copied" : "Copy Email"}
                    </button>
                    {copyFailed && (
                      <p className="mt-2 text-xs text-amber-400">
                        Couldn&apos;t access the clipboard. Select the text above and copy it manually.
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>

        <div className="mt-5 flex items-center gap-2 text-xs text-zinc-600">
          <CheckCircle2 size={14} />
          Demo uses synthetic construction records. No legal advice or autonomous action is provided.
        </div>
      </div>
    </main>
  );
}

function Metric({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-4">
      <div className="text-xs tracking-widest text-zinc-500">{label}</div>
      <div className={`mt-2 text-xl font-semibold ${danger ? "text-red-400" : ""}`}>{value}</div>
    </div>
  );
}

function Fact({ label, value, danger = false }: { label: string; value: string; danger?: boolean }) {
  return (
    <div>
      <div className="text-xs text-zinc-600">{label}</div>
      <div className={`mt-1 text-sm ${danger ? "text-red-400" : "text-zinc-300"}`}>{value}</div>
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <p className="text-sm leading-6 text-zinc-600">{text}</p>;
}
