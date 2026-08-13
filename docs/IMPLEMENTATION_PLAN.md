# Implementation Plan

## Phase 0 — Inspect

Before coding:

- inspect existing app structure
- inspect package.json
- inspect existing Supabase setup
- inspect existing UI components
- identify reusable components
- do not rewrite unrelated code

## Phase 1 — Seed the scenario

Create the synthetic SteelFrame scenario described in `DEMO_SCENARIO.md`.

Seed:

- project
- invoice
- contract
- waiver log
- change order log
- email thread
- evidence snippets

The seed should be repeatable.

## Phase 2 — Deterministic domain model

Create small TypeScript types for:

- Invoice
- PaymentFact
- Evidence
- RiskFinding
- InvestigationResult

Do not create a generic framework.

## Phase 3 — Rule engine

Create a pure function such as:

```ts
evaluateInvoiceRisk(invoice, facts, evidence)
```

For the demo, implement:

### OVERDUE_INVOICE

Invoice due date is before the deterministic demo date and status is not paid.

### MISSING_REQUIRED_WAIVER

The contract/facts establish that a required conditional waiver is missing.

### PENDING_CHANGE_ORDER

The invoice references CO #3 and the change-order log says it is pending GC signature.

### PAYMENT_DISPUTE_FOUND

False for the seeded scenario unless explicit evidence exists.

### PAYMENT_RECEIPT_CONFIRMED

False for the seeded scenario.

Return explicit evidence IDs with findings.

## Phase 4 — Investigation API

Create a server-side route/action that:

1. loads the invoice
2. loads facts
3. loads findings
4. loads evidence
5. constructs the compact AI payload
6. calls the configured LLM provider
7. validates the response
8. returns structured investigation data

Do not expose API keys to the browser.

## Phase 5 — UI

Build one focused investigation workspace.

Required sections:

- invoice header/status
- facts
- deterministic findings
- evidence
- AI investigation
- causality status
- recommended action
- draft email
- copy button

Avoid unnecessary navigation.

## Phase 6 — Failure states

Test:

- no API key
- AI request failure
- malformed AI output
- unknown evidence ID
- missing fact

The deterministic diagnostic must remain usable.

## Phase 7 — Polish

Only after the complete workflow works:

- improve typography
- improve spacing
- add loading states
- add empty states
- add subtle status indicators
- make evidence easy to inspect

Do not add features.

## Phase 8 — Stop

Stop when the Definition of Done in README is satisfied.

Report:

- files changed
- commands run
- tests performed
- remaining limitations
- next recommended validation step

Do not automatically continue into integrations or production hardening.
