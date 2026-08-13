"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, FileSearch, Loader2, ShieldAlert } from "lucide-react";
import { evaluateInvoiceRisk, overallRisk } from "@/lib/domain/risk-engine";
import { isOverdue, daysOverdue } from "@/lib/domain/reference-date";
import { loadInvoiceState, saveInvoiceState } from "@/lib/client/persistence";
import type { InvoiceScenario } from "@/lib/demo/data";
import type { InvestigationResult, RiskFinding } from "@/lib/domain/types";

type Stage = "idle" | "diagnosed" | "investigating" | "investigated" | "investigation_failed";

const SEVERITY_LABEL: Record<RiskFinding["severity"], string> = {
  high: "HIGH",
  medium: "MEDIUM",
  low: "LOW"
};

export function InvoiceWorkspace({ scenario }: { scenario: InvoiceScenario }) {
  const { invoice, facts, evidence } = scenario;

  const [stage, setStage] = useState<Stage>("idle");
  const [findings, setFindings] = useState<RiskFinding[]>([]);
  const [investigation, setInvestigation] = useState<InvestigationResult | null>(null);
  const [showDraft, setShowDraft] = useState(false);
  const [draftText, setDraftText] = useState("");
  const [followedUp, setFollowedUp] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // One-time hydration from localStorage on mount; not a reactive sync of
  // in-React state, so react-hooks/set-state-in-effect doesn't apply here.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    const persisted = loadInvoiceState(invoice.id);
    if (persisted) {
      if (persisted.diagnosed) {
        setFindings(evaluateInvoiceRisk(invoice, facts, evidence));
        setStage(persisted.investigation ? "investigated" : "diagnosed");
      }
      setInvestigation(persisted.investigation);
      setDraftText(persisted.draftText);
      setShowDraft(persisted.showDraft);
      setFollowedUp(persisted.followedUp);
    }
    setHydrated(true);
    // Intentionally runs once per mounted invoice id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoice.id]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!hydrated) return;
    saveInvoiceState(invoice.id, {
      diagnosed: stage !== "idle",
      investigation,
      draftText,
      showDraft,
      followedUp
    });
  }, [invoice.id, hydrated, stage, investigation, draftText, showDraft, followedUp]);

  const overdue = isOverdue(invoice.dueDate);
  const overdueDays = daysOverdue(invoice.dueDate);
  const statusLabel = invoice.status === "paid" ? "PAID" : overdue ? "OVERDUE" : "ON TRACK";
  const risk = stage === "idle" ? null : overallRisk(findings);
  const waiverRequired = facts.some((fact) => fact.key === "waiver_required" && fact.value === true);
  const waiverMissing = facts.some((fact) => fact.key === "waiver_status" && fact.value === "missing");
  const hasBlockingFindings = findings.length > 0 && overallRisk(findings) !== "low";

  function runDiagnostic() {
    setFindings(evaluateInvoiceRisk(invoice, facts, evidence));
    setStage("diagnosed");
  }

  async function runInvestigation() {
    setStage("investigating");
    try {
      const res = await fetch("/api/investigate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ invoiceId: invoice.id })
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      const data = await res.json();
      const result = data.investigation as InvestigationResult;
      setInvestigation(result);
      setDraftText(`Subject: ${result.draftEmail.subject}\n\n${result.draftEmail.body}`);
      setStage("investigated");
    } catch {
      setStage("investigation_failed");
    }
  }

  async function copyEmail() {
    try {
      if (!navigator.clipboard) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(draftText);
      setCopied(true);
      setCopyFailed(false);
    } catch {
      setCopied(false);
      setCopyFailed(true);
    }
    setTimeout(() => {
      setCopied(false);
      setCopyFailed(false);
    }, 2500);
  }

  const evidenceById = new Map(evidence.map((item) => [item.id, item]));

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
        <Link href="/" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-300">
          <ArrowLeft size={14} /> Back to dashboard
        </Link>

        <div className="mb-6 flex items-end justify-between">
          <div>
            <div className="mb-2 text-sm text-zinc-500">INVOICE INVESTIGATION</div>
            <h1 className="text-3xl font-semibold">{invoice.invoiceNumber}</h1>
            <p className="mt-1 text-zinc-400">
              {invoice.projectName} · {invoice.vendorName}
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
          <Metric label="AMOUNT" value={`$${invoice.amount.toLocaleString()}`} />
          <Metric label="STATUS" value={statusLabel} danger={statusLabel === "OVERDUE"} />
          <Metric label="DAYS OVERDUE" value={overdue ? String(overdueDays) : "—"} danger={overdue} />
          <Metric
            label="RISK"
            value={risk === null ? "PENDING" : risk === "none" ? "ON TRACK" : risk.toUpperCase()}
            danger={risk === "high" || risk === "medium"}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[280px_1fr_360px]">
          <section className="rounded-xl border border-zinc-800 bg-zinc-950 p-5">
            <div className="mb-5 flex items-center gap-2 text-sm font-semibold">
              <FileSearch size={16} />
              What we know
            </div>

            <div className="space-y-4">
              <Fact label="Invoice" value={invoice.invoiceNumber} />
              <Fact label="Amount" value={`$${invoice.amount.toLocaleString()}.00`} />
              <Fact label="Due date" value={formatDate(invoice.dueDate)} />
              <Fact label="Project" value={invoice.projectName} />
              <Fact label="Vendor" value={invoice.vendorName} />
              {invoice.referencedChangeOrders.length > 0 && (
                <Fact label="Referenced CO" value={invoice.referencedChangeOrders.join(", ")} />
              )}
              {waiverRequired && (
                <Fact
                  label="Waiver"
                  value={waiverMissing ? "Required / Missing" : "Required / Provided"}
                  danger={waiverMissing}
                />
              )}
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
                {!hasBlockingFindings ? (
                  <div className="mb-5 rounded-xl border border-emerald-900/60 bg-emerald-950/20 p-5">
                    <div className="mb-2 text-xs font-semibold tracking-widest text-emerald-400">
                      {findings.length === 0 ? "NO PAYMENT RISK CONDITIONS DETECTED" : "NO BLOCKING PAYMENT CONDITIONS DETECTED"}
                    </div>
                    <p className="text-sm leading-6 text-zinc-400">
                      {findings.length === 0
                        ? "The current records do not show any unresolved conditions affecting this invoice."
                        : "The current records do not show any conditions likely to be blocking payment."}
                    </p>
                  </div>
                ) : (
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
                )}

                {findings.length > 0 && (
                  <div className="space-y-3">
                    {findings.map((finding) => (
                      <div key={finding.code} className="rounded-lg border border-zinc-800 p-4">
                        <div className="flex items-center justify-between">
                          <div className="font-medium">{finding.code.replaceAll("_", " ")}</div>
                          <span className="text-xs text-zinc-500">{SEVERITY_LABEL[finding.severity]}</span>
                        </div>
                        <p className="mt-2 text-sm leading-6 text-zinc-400">{finding.description}</p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {finding.evidenceIds.map((id) => (
                            <EvidenceBadge key={id} id={id} />
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-6">
                  <div className="mb-3 text-sm font-semibold">Evidence</div>
                  <div className="space-y-2">
                    {evidence.map((item) => (
                      <div key={item.id} className="rounded-lg border border-zinc-800 bg-zinc-900/40 p-3">
                        <div className="mb-1 flex items-center gap-2 text-xs">
                          <EvidenceBadge id={item.id} />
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
                        <span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] font-medium tracking-normal text-zinc-400">
                          AI ENRICHMENT UNAVAILABLE
                        </span>
                      )}
                    </div>
                    {investigation.source === "fallback" && (
                      <p className="mb-3 text-xs leading-5 text-zinc-500">
                        Completed by the deterministic investigation engine. AI-generated enrichment is
                        unavailable in this environment — the findings and evidence above are unaffected.
                      </p>
                    )}
                    <p className="text-sm leading-6 text-zinc-300">{investigation.summary}</p>
                    <div className="mt-4 inline-flex rounded-full border border-zinc-700 px-3 py-1 text-xs text-zinc-400">
                      CAUSALITY: {investigation.causalityStatus.toUpperCase()}
                    </div>
                    <div className="mt-4 space-y-3">
                      {investigation.findings.map((item, idx) => (
                        <div key={idx} className="text-sm leading-6 text-zinc-400">
                          <span className="text-zinc-300">{item.text}</span>{" "}
                          <span className="inline-flex flex-wrap gap-1.5 align-middle">
                            {item.evidenceIds.map((id) => (
                              <EvidenceBadge key={id} id={id} />
                            ))}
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
                    className="mt-3 w-full rounded-lg bg-white px-4 py-3 text-sm font-medium text-black"
                  >
                    Generate Draft
                  </button>
                ) : (
                  <div className="mt-3">
                    <div className="mb-2 text-xs font-semibold tracking-widest text-zinc-500">DRAFT EMAIL</div>
                    <textarea
                      value={draftText}
                      onChange={(event) => setDraftText(event.target.value)}
                      className="h-56 w-full resize-none rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 text-sm leading-6 text-zinc-300 focus:outline-none"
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

                <button
                  onClick={() => setFollowedUp((value) => !value)}
                  className={`mt-4 w-full rounded-lg border px-4 py-2 text-sm ${
                    followedUp
                      ? "border-emerald-800/60 bg-emerald-950/20 text-emerald-400"
                      : "border-zinc-700 text-zinc-300"
                  }`}
                >
                  {followedUp ? "✓ GC Contacted" : "Mark GC Contacted"}
                </button>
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

function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00`);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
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

// A citation, not a raw ID: every place a finding or AI claim references
// supporting evidence renders it as one of these, visually tying it back to
// the matching card in the Evidence list below.
function EvidenceBadge({ id }: { id: string }) {
  return (
    <span className="rounded border border-zinc-700 bg-zinc-900/60 px-1.5 py-0.5 font-mono text-[11px] text-zinc-400">
      {id}
    </span>
  );
}
