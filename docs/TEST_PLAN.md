# Test Plan

## Deterministic tests

### Overdue

Given:

- due date before reference date
- status unpaid

Expect:

`OVERDUE_INVOICE`

### Not overdue

Given:

- due date after reference date
- status unpaid

Expect:

No overdue finding.

### Missing waiver

Given:

- contract requires waiver
- waiver log says missing

Expect:

`MISSING_REQUIRED_WAIVER`

### Pending CO

Given:

- invoice references CO #3
- CO log says pending GC signature

Expect:

`PENDING_CHANGE_ORDER`

### No causality

Given all demo evidence

Expect:

Causality remains `unverified`.

## AI tests

The investigation must:

- cite only known evidence IDs
- never invent a document
- never invent a date
- never invent a person
- never state that the missing waiver definitely caused nonpayment
- recommend human confirmation
- generate a neutral email

## UI acceptance test

1. Start application.
2. Select INV-2024-089.
3. Click Run Diagnostic.
4. Verify $42,500 and 18 days overdue.
5. Verify three deterministic findings.
6. Expand evidence.
7. Run investigation.
8. Verify causality is unverified.
9. Verify recommended action.
10. Generate draft.
11. Copy draft.
