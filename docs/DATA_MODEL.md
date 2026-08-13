# Data Model

The MVP can use Supabase/Postgres if the repository already uses Supabase.

Keep the model intentionally small.

## documents

```text
id
title
type
raw_content
created_at
```

Suggested document types:

- invoice
- contract
- waiver_log
- change_order_log
- email
- other

## invoices

```text
id
document_id
invoice_number
project_name
vendor_name
amount
invoice_date
due_date
status
created_at
```

## payment_facts

```text
id
invoice_id
fact_type
fact_key
fact_value
evidence_id
created_at
```

JSONB is acceptable for fact_value.

## evidence

```text
id
document_id
label
snippet
metadata
created_at
```

Evidence must contain the exact short source snippet used to support a fact.

## risk_findings

```text
id
invoice_id
rule_code
severity
description
evidence_ids
created_at
```

`evidence_ids` can be a JSON array for this MVP.

## investigations

```text
id
invoice_id
summary
causality_status
recommended_action
evidence_ids
draft_email
created_at
```

## Important

Do not add a `risk_rules` table yet.

The rule set is tiny and should live in TypeScript.

Do not create a generic EAV schema beyond what is needed to make the demo work.
