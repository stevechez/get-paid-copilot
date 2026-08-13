# Claude Instructions — Get Paid Copilot

## Mission

Build the smallest possible convincing vertical slice for **Get Paid Copilot**, a single-user demonstration that investigates unpaid construction invoices.

The product's core question is:

> **Why hasn't this invoice been paid?**

The application is an evidence-grounded payment investigation tool for subcontractors.

## Most important constraint

### CODE DETERMINES WHAT IS TRUE. AI EXPLAINS WHAT IS TRUE.

Do not allow an LLM to decide whether an invoice is overdue, whether a waiver is missing, whether a change order is approved, or whether a document exists.

Those are deterministic facts/rules.

The AI receives the resulting facts, findings, and evidence and produces a plain-English explanation.

## Before coding

Read, in order:

1. `docs/PRODUCT_SPEC.md`
2. `docs/ARCHITECTURE.md`
3. `docs/DATA_MODEL.md`
4. `docs/AI_GUARDRAILS.md`
5. `docs/IMPLEMENTATION_PLAN.md`
6. `docs/DEMO_SCENARIO.md`

Inspect the existing repository before creating new infrastructure.

Reuse existing conventions where possible.

## Technology assumptions

Prefer:

- Next.js App Router
- TypeScript
- Tailwind CSS
- shadcn/ui
- Lucide icons
- Supabase/Postgres if already present
- pnpm

Do not introduce a framework or dependency without a concrete reason.

## Token discipline

This is a constrained MVP.

Do not:

- refactor unrelated code
- build abstractions for hypothetical future features
- build integrations before the core workflow works
- create generic agent infrastructure
- build configurable rule engines
- build authentication
- build billing
- build production-grade ingestion
- polish every edge case before the vertical slice works

Prefer a simple implementation over an extensible implementation.

## Product boundary

The application should:

- show payment facts
- show evidence
- calculate deterministic risk findings
- ask AI to explain those findings
- clearly distinguish facts from interpretation
- recommend a human action
- draft a conservative email
- let the user copy it

The application should NOT:

- provide legal advice
- claim a lien right exists or is preserved
- determine legal deadlines
- file anything
- send email
- claim a particular condition caused nonpayment unless evidence establishes that
- invent missing facts

## Critical language rule

Use language such as:

- "The records show..."
- "The available evidence indicates..."
- "Potential payment blocker"
- "The records do not establish..."
- "Causality: Unverified"
- "Confirm with the GC..."

Avoid:

- "This is why they haven't paid."
- "The GC is withholding payment because..."
- "You have lost your lien rights."
- "You are legally entitled to..."
- "This violates the contract."

## Evidence requirements

Every AI finding must reference one or more evidence IDs supplied to the model.

The UI must make those evidence items inspectable.

If a requested fact is absent:

> Unverified

Do not infer it.

## Architecture rule

Keep the pipeline explicit:

Documents → Facts → Evidence → Rules → Findings → AI Investigation → Action → Draft

Do not collapse these into one LLM call.

## AI call boundary

The model should receive a compact, structured payload containing:

- invoice facts
- deterministic findings
- evidence records
- explicit instructions

It should return structured JSON.

Validate the returned structure before rendering it.

If the AI call fails, preserve the deterministic diagnostic and show a graceful fallback state.

## UI priority

The main screen should make the value obvious within 5–10 seconds.

Primary hierarchy:

1. Invoice amount/status
2. Risk level
3. What the records show
4. Why payment may be delayed
5. Evidence
6. Recommended action
7. Draft email

Do not bury the investigation under generic dashboard chrome.

## Stop condition

Once the complete seeded investigation works end-to-end, stop and report what remains.

Do not continue expanding the product without explicit approval.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
