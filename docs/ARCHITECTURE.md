# Architecture

## Design principle

> **Code determines what is true. AI explains what is true.**

## Pipeline

```text
Seeded Documents
      |
      v
Structured Facts
      |
      v
Evidence Index
      |
      v
Deterministic Risk Engine
      |
      v
Risk Findings
      |
      v
AI Investigator
      |
      v
Grounded Investigation
      |
      +------> Evidence IDs
      |
      v
Recommended Action
      |
      v
Draft Email
```

## Layer responsibilities

### Documents

Stores source material or seeded representations.

For this MVP, use seeded content rather than building PDF/OCR ingestion.

### Structured facts

Normalized values required for rules and UI.

Examples:

- invoice amount
- invoice date
- due date
- payment status
- change order status
- waiver status

### Evidence

Short source snippets tied to a document.

Evidence is the unit the AI can cite.

### Rule engine

Pure TypeScript functions.

Rules must be deterministic.

Example:

```ts
if (invoice.dueDate < today && invoice.status !== "paid") {
  addFinding("OVERDUE_INVOICE")
}
```

### AI investigator

Receives only:

- structured facts
- deterministic findings
- evidence

It explains the situation.

It does not discover new facts.

### Action generator

Can be part of the same structured AI response for this MVP, but must operate from the same evidence payload.

### Draft email

Human-review-only output.

No send capability.

## Server/client boundary

AI calls must occur server-side.

Secrets must never reach client components.

Use a server action or route handler.

## Failure behavior

If AI is unavailable:

- still show deterministic facts
- still show deterministic findings
- show "AI investigation unavailable"
- optionally show a clearly labeled static demo explanation

Do not make the core application unusable.

## Future architecture

Do not implement these now:

- OAuth
- background job processing
- event bus
- rule configuration UI
- multi-tenancy
- queues
- workflow orchestration
- external accounting integrations
