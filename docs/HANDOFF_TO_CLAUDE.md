# Handoff To Claude

## Start here

You are taking over an intentionally constrained MVP.

Do not interpret the repository as an invitation to build a full SaaS product.

Read:

1. `CLAUDE.md`
2. `docs/PRODUCT_SPEC.md`
3. `docs/ARCHITECTURE.md`
4. `docs/DATA_MODEL.md`
5. `docs/AI_GUARDRAILS.md`
6. `docs/IMPLEMENTATION_PLAN.md`
7. `docs/DEMO_SCENARIO.md`

## First task

Inspect the repository and tell the user:

- what exists
- what is missing
- what can be reused
- whether the current scaffold matches the requested architecture

Do not make a large batch of changes before that inspection.

## Then implement

The target vertical slice is:

**Select invoice → Run Diagnostic → Deterministic findings → Evidence → AI investigation → Recommended action → Draft email → Copy**

## Important

The current scaffold intentionally contains a deterministic AI fallback so the UI can be developed before an external model is connected.

Do not remove the fallback until the real AI integration has been validated.

Do not build PDF/OCR ingestion yet.

Do not build authentication, billing, integrations, or legal workflows.

## Verification

Before declaring completion:

```bash
pnpm install
pnpm build
```

If linting is configured differently by the existing repository, use its existing lint command.

Then manually verify the demo scenario against `docs/TEST_PLAN.md`.

## Stop

When the vertical slice works, stop.

Report what was built and what should be validated with real subcontractors before expanding the product.
