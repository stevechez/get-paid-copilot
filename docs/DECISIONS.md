# Architecture Decisions

## 2026-08-13 — Narrow vertical slice

Build one excellent investigation rather than a broad construction AR platform.

## 2026-08-13 — Deterministic risk engine

Risk findings are produced by TypeScript rules, not an LLM.

Reason: reproducibility, auditability, debugging, token efficiency.

## 2026-08-13 — Evidence as first-class data

Every material AI claim must point to an evidence ID.

Reason: demonstrate grounded reasoning and make the UI auditable.

## 2026-08-13 — No risk_rules table

The MVP has too few rules to justify configurable rule storage.

Reason: avoid premature architecture.

## 2026-08-13 — No real ingestion

Use seeded synthetic documents first.

Reason: prove the product before spending implementation time on PDF/OCR/OAuth/integration work.

## 2026-08-13 — No autonomous action

The application generates drafts but never sends messages or takes legal/financial action.

Reason: safety, legal boundary, and MVP simplicity.

## 2026-08-13 — Causality is separate from risk

A finding such as "waiver missing" does not prove that the waiver caused nonpayment.

Reason: avoid false certainty.

## 2026-08-13 — Human review

The user owns the final action.

Reason: payment disputes and contractual/legal matters require human judgment.
