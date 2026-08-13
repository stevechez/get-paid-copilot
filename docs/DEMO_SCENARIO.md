# Synthetic Demo Scenario

## Scenario

Commercial High-Rise — Phase 2

## Vendor

SteelFrame Construction LLC

## Target invoice

```text
Invoice: INV-2024-089
Amount: $42,500.00
Status: Overdue
Days overdue: 18
```

Use a fixed demo/reference date rather than relying on wall-clock time so tests remain deterministic.

Recommended reference date:

```text
2026-08-13
```

Set invoice due date:

```text
2026-07-26
```

## Documents

### 1. Invoice

Title:

`Invoice_INV-2024-089`

Important facts:

- invoice number: INV-2024-089
- amount: $42,500
- project: Commercial High-Rise — Phase 2
- vendor: SteelFrame Construction LLC
- referenced change order: CO #3

Evidence:

```text
EV-001
Invoice_INV-2024-089
"Invoice INV-2024-089 — Total Due: $42,500.00"
```

```text
EV-002
Invoice_INV-2024-089
"Reference: Change Order #3"
```

### 2. Contract

Title:

`Contract_SteelFrame`

Important fact:

A conditional lien waiver is required before disbursement under the synthetic contract scenario.

Evidence:

```text
EV-003
Contract_SteelFrame
"Required conditional waiver must be provided before disbursement."
```

Do not present this as real legal advice. It is synthetic contractual data for the demo.

### 3. Waiver log

Title:

`Lien_Waiver_Log`

Evidence:

```text
EV-004
Lien_Waiver_Log
"CO #3 — Conditional Lien Waiver — MISSING"
```

### 4. Change order log

Title:

`CO_Log`

Evidence:

```text
EV-005
CO_Log
"Change Order #3 — Amount: $8,750 — Status: Pending GC Signature"
```

### 5. Email thread

Title:

`GC_Email_Thread`

Evidence:

```text
EV-006
GC_Email_Thread
"Accounting is reviewing the latest pay application."
```

This deliberately does NOT establish that the missing waiver or pending change order caused the delay.

## Expected deterministic findings

```text
OVERDUE_INVOICE
MISSING_REQUIRED_WAIVER
PENDING_CHANGE_ORDER
```

Expected false/unavailable:

```text
PAYMENT_DISPUTE_FOUND
PAYMENT_RECEIPT_CONFIRMED
```

## Expected investigation behavior

The AI should explain:

- the invoice is overdue
- a required waiver is missing
- CO #3 remains pending
- the GC email indicates accounting is reviewing the pay application
- the records do not establish which condition is causing the delay

Causality should be:

```text
unverified
```

## Expected recommended action

Ask the GC/accounting contact to confirm:

1. current payment status
2. whether the missing waiver is required for release
3. whether CO #3's pending signature affects payment

## Expected draft

The email should be professional, neutral, and non-accusatory.

It should not:

- threaten a lien
- make legal claims
- accuse the GC of withholding money
- state that a particular issue is definitely blocking payment
