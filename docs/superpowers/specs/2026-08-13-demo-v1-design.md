# Demo v1 — design spec

Status: approved by user, 2026-08-13.

## Goal

Turn the working single-invoice vertical slice into a coherent end-to-end demo:

```
Dashboard → select invoice → Investigation → Evidence → Action → Editable draft → Copy → persisted state
```

Six synthetic invoices, real navigation, state that survives refresh/navigation. No backend,
no database, no auth, no external integrations — everything stays client + one server route,
same as today.

## Non-goals (explicit)

- No database (Supabase or otherwise) — localStorage only.
- No auth, no multi-user, no multi-tenant anything.
- No real document ingestion — hardcoded seed data, same pattern as today's single invoice.
- No configuration UI for adding/editing invoices.
- No changes to AI guardrail behavior, the AI Gateway call, or the response-validation logic
  added previously — only the *fallback* content generation changes (see below), because it
  was hardcoded to one invoice's numbers and would now be wrong for the other five.

## Framing constraint: money recovery, not a generic AI invoice analyzer

The product's job is getting the user paid, not producing generic invoice insights. This
constrains the dashboard specifically:

- The dashboard leads with a **money summary strip above the table**, not just a list:
  total outstanding across all unpaid invoices, and a "$ at risk" figure (sum of amounts on
  invoices with ≥1 finding — i.e. invoices with something plausibly between them and getting
  paid). This is the first thing on the page, mirroring `PRODUCT_SPEC.md`'s own primary
  hierarchy (amount/status before anything else).
- **Rows are sorted by risk, highest first** (HIGH → MEDIUM/LOW → ON TRACK/PAID), not by invoice
  number or alphabetically. This directly executes the product's stated promise — "find the
  invoices most likely to get stuck" — rather than making the user hunt across a neutral table.
- No generic "insights" / "analytics" / "AI-generated summary" framing anywhere in UI copy, on
  the dashboard or the workspace. Every finding, recommended action, and draft email already
  reads as "here's what's between you and getting paid" (per `AI_GUARDRAILS.md`'s existing
  language rules) — this is a constraint to hold onto while writing any new copy for the
  dashboard, not a change to the guardrails themselves.

## Routes

- `/` — **Dashboard** (rewrite of today's `app/page.tsx`). A money summary strip (total
  outstanding, total $ at risk — see framing constraint above) above a table of all 6 invoices,
  **sorted by risk descending**: invoice number, vendor, project, amount, due date /
  days-overdue-or-on-track, and a deterministic risk badge (HIGH/MEDIUM/LOW/ON TRACK, computed
  live via the existing risk engine — never persisted, always freshly computed since it's free
  and instant). Also shows, per row, whether that invoice has been investigated and whether it's
  been marked followed-up (read from localStorage). Clicking a row navigates to `/invoices/[id]`.
- `/invoices/[id]` — the investigation workspace. `app/invoices/[id]/page.tsx` is a server
  component: looks up the scenario by id, calls `notFound()` (Next's standard 404) if the id
  doesn't match a seeded invoice, then renders `InvoiceWorkspace` (client component) with the
  scenario as a prop. `InvoiceWorkspace` is today's `app/page.tsx` logic, generalized to work for
  any invoice instead of the one hardcoded `demoInvoice`.

## Data layer changes

### `lib/domain/reference-date.ts` (new)

Single source of truth for the fixed demo date, replacing the two independent hardcoded
`"2026-08-13"` strings currently in `risk-engine.ts` and `page.tsx`.

```ts
export const DEMO_REFERENCE_DATE = "2026-08-13";
export function isOverdue(dueDate: string): boolean;
export function daysOverdue(dueDate: string): number; // 0 if not overdue
```

### `lib/domain/risk-engine.ts` (edit)

- Import `DEMO_REFERENCE_DATE`/`isOverdue` from the new module instead of a local constant.
- Add the two `RiskFinding` codes that were always in `IMPLEMENTATION_PLAN.md`'s Phase 3 scope
  but never implemented (the original single scenario never needed them):
  - `PAYMENT_RECEIPT_CONFIRMED`: fires when `invoice.status === "paid"` and a
    `payment_status === "paid"` fact is present. Severity `low`.
  - `PAYMENT_DISPUTE_FOUND`: fires when a `dispute_status === "disputed"` fact is present.
    Severity `high`.
  Both cite the evidence ID attached to the triggering fact, same pattern as the existing rules.
- Add `overallRisk(findings: RiskFinding[]): "high" | "medium" | "low" | "none"` — highest
  severity present, or `"none"` if `findings.length === 0`. Replaces the current binary
  HIGH/LOW logic living inline in the page component.

### `lib/demo/data.ts` (rewrite)

Replace the single `demoInvoice`/`demoFacts`/`demoEvidence` exports with:

```ts
export type InvoiceScenario = {
  invoice: Invoice;
  facts: PaymentFact[];
  evidence: Evidence[];
};

export const demoScenarios: InvoiceScenario[] = [ /* 6 entries, below */ ];
export function getScenario(id: string): InvoiceScenario | undefined;
```

Evidence IDs continue the existing global `EV-XXX` sequence (`EV-001`..`EV-006` already belong
to INV-2024-089 and are unchanged). New evidence is `EV-007` onward, allocated in the order
below.

**1. INV-2024-089 — unchanged.** Same invoice, facts, evidence, findings as today (3 findings:
`OVERDUE_INVOICE`, `MISSING_REQUIRED_WAIVER`, `PENDING_CHANGE_ORDER`; HIGH). This is the
flagship deep-dive invoice; nothing about it changes.

**2. INV-2024-071 — paid on time.** Cascade Electrical Co., Riverside Medical Center — Phase 1,
$18,250, invoice date 2026-06-01, due 2026-06-15, status `paid`.
- Facts: `invoice_amount` (EV-007), `invoice_due_date` (EV-007), `payment_status: "paid"` (EV-008)
- Evidence: EV-007 `Invoice_INV-2024-071` "Invoice INV-2024-071 — Total Due: $18,250.00"; EV-008
  `Payment_Confirmation_071` "Payment received in full — INV-2024-071 — $18,250.00 — Cleared
  2026-06-14"
- Findings: `PAYMENT_RECEIPT_CONFIRMED` only. LOW.

**3. INV-2024-102 — overdue, no other blockers.** Bright Line Plumbing Inc., Lakeside Office
Park — Building B, $9,400, invoice date 2026-06-20, due 2026-07-10, status `unpaid`.
- Facts: `invoice_amount` (EV-009), `invoice_due_date` (EV-009)
- Evidence: EV-009 `Invoice_INV-2024-102` "Invoice INV-2024-102 — Total Due: $9,400.00 — Due
  2026-07-10"
- Findings: `OVERDUE_INVOICE` only. HIGH (34 days overdue).

**4. INV-2024-118 — not yet due.** Timber & Stone Masonry LLC, Riverside Medical Center — Phase
1, $27,600, invoice date 2026-08-05, due 2026-09-04, status `unpaid`.
- Facts: `invoice_amount` (EV-010), `invoice_due_date` (EV-010)
- Evidence: EV-010 `Invoice_INV-2024-118` "Invoice INV-2024-118 — Total Due: $27,600.00 — Due
  2026-09-04"
- Findings: none. "ON TRACK" (not overdue, not yet due).

**5. INV-2024-126 — overdue + missing waiver, no CO involved.** Apex Drywall & Paint Co.,
Lakeside Office Park — Building B, $15,300, invoice date 2026-07-01, due 2026-07-21, status
`unpaid`.
- Facts: `invoice_amount` (EV-011), `invoice_due_date` (EV-011), `waiver_required: true` (EV-012),
  `waiver_status: "missing"` (EV-013)
- Evidence: EV-011 `Invoice_INV-2024-126` "Invoice INV-2024-126 — Total Due: $15,300.00 — Due
  2026-07-21"; EV-012 `Contract_ApexDrywall` "Unconditional waiver required prior to final
  payment release."; EV-013 `Lien_Waiver_Log` "INV-2024-126 — Unconditional Waiver — MISSING"
- Findings: `OVERDUE_INVOICE`, `MISSING_REQUIRED_WAIVER`. HIGH (23 days overdue).

**6. INV-2024-133 — disputed amount.** Golden State Glass & Glazing, Riverside Medical Center —
Phase 1, $22,150, invoice date 2026-07-05, due 2026-07-25, status `unpaid`.
- Facts: `invoice_amount` (EV-014), `invoice_due_date` (EV-014), `dispute_status: "disputed"`
  (EV-015)
- Evidence: EV-014 `Invoice_INV-2024-133` "Invoice INV-2024-133 — Total Due: $22,150.00 — Due
  2026-07-25"; EV-015 `GC_Email_Thread_133` "GC disputes glazing quantities billed on
  INV-2024-133; requests revised invoice before payment."
- Findings: `OVERDUE_INVOICE`, `PAYMENT_DISPUTE_FOUND`. HIGH (19 days overdue).

## AI investigator changes

`lib/ai/investigator.ts`'s `callModel()` path is already generic (built from whatever
invoice/facts/findings/evidence it's given) — no changes needed there.

`deterministicFallback()` is currently hardcoded prose describing INV-2024-089's specific
numbers. With six invoices this would silently show the wrong invoice's story if the model call
ever fails for any of the other five — a real correctness bug, not just cosmetic. Replacing it
with a generic generator built from the same `findings` the risk engine already produced
(descriptions and evidence IDs are already correct and evidence-grounded per invoice — reusing
them rather than re-deriving anything):

- 0 findings → "no outstanding payment risk conditions" summary, neutral recommended action,
  a short "just confirming status" draft email.
- ≥1 findings → summary lists each finding's `description`, causality `unverified` (unchanged),
  findings array built directly from `RiskFinding[]` (`text: description, evidenceIds`),
  recommended action asks for confirmation on the identified condition(s), draft email built
  from `invoice.invoiceNumber`/`amount`/overdue status via the new `daysOverdue()` helper.

Still returns `source: "fallback"`; still only used on model failure or failed validation,
exactly as today.

## Persistence

`lib/client/persistence.ts` (new), localStorage only, keyed `gpc:invoice:{id}`:

```ts
export type PersistedInvoiceState = {
  diagnosed: boolean;
  investigation: InvestigationResult | null;
  draftText: string;   // "" until Generate Draft is clicked
  showDraft: boolean;
  followedUp: boolean;
};

export function loadInvoiceState(id: string): PersistedInvoiceState | null;
export function saveInvoiceState(id: string, state: PersistedInvoiceState): void;
```

Findings are **not** persisted — `evaluateInvoiceRisk` is pure and free, so `InvoiceWorkspace`
always recomputes them fresh from the scenario on every mount, regardless of `diagnosed`. Only
`diagnosed` is persisted, purely to decide whether to show the findings/evidence panel
immediately on return visits or wait for the "Run Diagnostic" click on a first visit. This keeps
findings single-sourced (the risk engine, always) rather than ever risking a persisted copy going
stale relative to the seed data. `investigation` **is** persisted, since it either came from a
real network call or (in the fallback case) is still worth not silently re-triggering a call for.

Fails soft (try/catch around JSON parse/stringify and localStorage access) so a corrupted or
unavailable localStorage never breaks the page — falls back to the same fresh-start behavior as
today.

`InvoiceWorkspace` hydrates from `loadInvoiceState` on mount; every state change that matters
(diagnosed, investigation result, draft text, followedUp) writes back.

The Dashboard reads `loadInvoiceState(id)` for all 6 ids on mount to render "Investigated" /
"Followed up" status chips per row. It does **not** use persisted `findings` for the risk badge —
that's always freshly computed from `evaluateInvoiceRisk`, so the badge can never go stale
relative to the (fixed, deterministic) seed data.

## UI/UX fixes bundled into this work

These are real bugs that six invoices with varied statuses would expose immediately, not
optional polish:

- **Top status metric was a hardcoded `"OVERDUE"` literal**, not derived from the invoice.
  Becomes computed, **checking `paid` first**: `invoice.status === "paid" ? "PAID" : isOverdue(dueDate) ? "OVERDUE" : "ON TRACK"`.
  Order matters — INV-2024-071 is paid but its due date (2026-06-15) is before the reference
  date, so checking overdue-ness first would wrongly show "OVERDUE" on a paid invoice, directly
  contradicting its own `PAYMENT_RECEIPT_CONFIRMED` finding a few lines below it. This exactly
  mirrors the risk engine's own `OVERDUE_INVOICE` rule, which already excludes paid invoices
  (`invoice.status !== "paid" && dueDate < reference`) — the display must use the same precedence
  or the top metric and the findings panel could visibly disagree.
- **Due date was a hardcoded `"Jul 26, 2026"` literal.** Becomes
  `new Date(invoice.dueDate).toLocaleDateString(...)`, works for any invoice.
- **Risk badge was binary HIGH/LOW**, collapsing MEDIUM. Uses the new `overallRisk()` helper;
  adds an "ON TRACK" neutral state for zero findings (was previously unreachable since the only
  seeded invoice always had 3 findings).
- **"Why payment may be delayed" panel unconditionally rendered a red alert box** even for zero
  findings. Gets a neutral/positive variant ("No payment risk conditions detected in the current
  records.") instead of "0 unresolved payment conditions detected" in red.
- **Draft textarea becomes fully controlled** (`value`/`draftText` state +
  `onChange`) instead of the ref-based read added in the previous fix — one source of truth that
  both Copy Email and the persistence layer read from, instead of two.

## New: "Mark GC Contacted"

A toggle in the "What to do next" panel, visible once investigated: "Mark GC Contacted" ↔
"✓ GC Contacted" (click again to undo). Purely a persisted UI flag (`followedUp` in
`PersistedInvoiceState`) — no new deterministic rule, no AI involvement. Closes the loop the
pipeline implies: dashboard → act → the dashboard shows you acted.

## API route changes

`app/api/investigate/route.ts`: `POST` body becomes `{ invoiceId: string }`. Looks up the
scenario via `getScenario(invoiceId)`; returns `404` with `{ error: "Unknown invoice" }` if not
found (this can only happen from a malformed client request, not through normal navigation,
since the workspace always has a valid scenario from the server component). Otherwise identical
to today's flow: evaluate risk, call `investigateInvoice`, return facts/findings/evidence/investigation.

## Testing / manual verification

No test framework in this project (unchanged from before — manual verification only, per
`HANDOFF_TO_CLAUDE.md`). Verification pass after implementation:

1. `pnpm build` and `pnpm lint` clean.
2. Dashboard shows the money summary strip (correct sum of outstanding / at-risk totals) above
   all 6 invoices, sorted HIGH risk first, with correct, varied risk badges (one of each: HIGH×3 with
   different finding combos, LOW, LOW/receipt-confirmed, ON TRACK).
3. For at least the flagship (INV-2024-089) and one new invoice: full click-through — Run
   Diagnostic → Run Investigation → Generate Draft → edit the draft → Copy Email → Mark GC
   Contacted.
4. Refresh mid-flow (after investigating, before marking followed-up) — confirm state survives
   via localStorage; dashboard reflects "Investigated" status without re-running anything.
5. Navigate to a bad id (`/invoices/DOES-NOT-EXIST`) — confirm `notFound()` 404 page, not a crash.
6. Re-run the original `TEST_PLAN.md` UI acceptance script against INV-2024-089 specifically —
   confirm it still passes unchanged (it's now reached via the dashboard instead of being the
   only screen, but the workspace behavior for that invoice is unchanged).

## File-level change list

- New: `lib/domain/reference-date.ts`
- New: `lib/client/persistence.ts`
- New: `app/invoices/[id]/page.tsx`
- New: `app/invoices/[id]/invoice-workspace.tsx`
- Rewrite: `lib/demo/data.ts`
- Rewrite: `app/page.tsx` (becomes the dashboard)
- Edit: `lib/domain/risk-engine.ts`
- Edit: `lib/ai/investigator.ts` (fallback generation only)
- Edit: `app/api/investigate/route.ts`
- No changes to: `lib/domain/types.ts`, `app/layout.tsx`, `app/globals.css`, guardrail/system
  instruction text, AI Gateway wiring, validation logic.
