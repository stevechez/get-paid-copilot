# Get Paid Copilot

A narrow, single-user MVP for investigating why construction subcontractor invoices are unpaid.

## Product promise

> Find the invoices most likely to get stuck—and tell me what to do next.

The first demo answers one question:

> **Why hasn't Invoice #INV-2024-089 been paid?**

This is intentionally **not** a construction-management suite, legal filing platform, AR automation platform, or production SaaS.

## MVP architecture

```text
Synthetic Documents
        ↓
Structured Facts
        ↓
Evidence Index
        ↓
Deterministic Risk Engine
        ↓
Risk Findings
        ↓
Evidence-Grounded AI Investigator
        ↓
Recommended Action
        ↓
Human-Reviewed Draft Email
```

### Core rule

**Code determines what is true. AI explains what is true.**

The AI must never invent a project fact, legal conclusion, payment blocker, date, amount, party, or document condition.

## Current scope

Build only the smallest convincing vertical slice:

1. Seed one realistic commercial construction payment scenario.
2. Select Invoice #INV-2024-089.
3. Run a deterministic diagnostic.
4. Show structured facts and evidence.
5. Run an AI investigation using only those facts/evidence.
6. Show a grounded explanation.
7. Show recommended next action.
8. Generate a conservative draft email.
9. Let the user copy the email.

## Explicit non-goals

Do NOT build:

- authentication
- billing
- multi-tenancy
- Gmail/Outlook OAuth
- QuickBooks integration
- SMS
- payment processing
- automatic lien filing
- legal advice
- state-by-state lien deadline engine
- customer portals
- mobile app
- production notification infrastructure
- document OCR/upload pipeline
- generic agent framework
- configurable rule-management UI
- autonomous sending of emails
- autonomous legal or collections actions

## Run

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

## AI configuration

The AI provider is isolated behind `lib/ai/investigator.ts`, called only from the server-side
`app/api/investigate` route handler. It routes through the Vercel AI Gateway using a plain
`"provider/model"` string — no provider SDK installed directly.

```bash
AI_GATEWAY_API_KEY=      # for local dev without a linked Vercel project
AI_GATEWAY_MODEL=        # optional override, defaults to anthropic/claude-sonnet-5
```

Never expose API keys to the browser.

If no key is configured, the model call fails, or the model's response fails evidence-grounding
validation, the app falls back to a clearly labeled deterministic investigation
(`InvestigationResult.source === "fallback"`) rather than crashing or silently presenting scripted
text as a live AI response.

## Implementation order

Read these documents before changing code:

1. `CLAUDE.md`
2. `docs/PRODUCT_SPEC.md`
3. `docs/ARCHITECTURE.md`
4. `docs/DATA_MODEL.md`
5. `docs/AI_GUARDRAILS.md`
6. `docs/IMPLEMENTATION_PLAN.md`
7. `docs/DEMO_SCENARIO.md`

Then inspect the repository and implement the vertical slice in the order described in `docs/IMPLEMENTATION_PLAN.md`.

## Definition of done

A reviewer can:

- open the app
- select INV-2024-089
- click Run Diagnostic
- see the three deterministic findings
- inspect evidence snippets
- run the investigation
- see an evidence-grounded explanation
- see that causality is explicitly marked unverified
- see a recommended action
- generate/copy a draft email

No unsupported claim should appear in the investigation.
