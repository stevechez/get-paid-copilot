# Handoff

## Current status

The vertical slice is complete and verified end-to-end, both locally and in production. Every item in the
Definition of Done (`CLAUDE.md`, `README.md`) passes:

- Dashboard loads, sorts by risk, shows correct outstanding/at-risk totals.
- Selecting INV-2024-089 → Run Diagnostic produces exactly the three expected deterministic findings
  (`OVERDUE_INVOICE`, `MISSING_REQUIRED_WAIVER`, `PENDING_CHANGE_ORDER`), each with real evidence citations.
- Evidence panel shows all 6 seeded snippets, correctly cited.
- Run Investigation produces a grounded result. Causality is explicitly `unverified`. Recommended action and
  draft email are generated and copyable.
- The one thing **not yet verified** is a live, successful AI-sourced (`source: "ai"`) investigation — see
  "AI status" below. Everything upstream and downstream of that one model call is verified working.

No functional bugs were found in the existing implementation. The work done this session was: verifying the
AI Gateway wiring, adding automated tests, and deploying/publishing the demo. No product code paths changed
except exporting one already-existing internal function (`validate`) so it could be unit-tested directly.

## Last verified commit

`f4afb72ddbb25ae59cb9b685b0143ab532c97ec1` — "test: cover investigation grounding and fallback" (pushed to
`origin/main`).

## What was tested

Manual browser walkthrough (via Chrome automation), performed twice — once against `localhost:3000` and once
against the deployed production URL — following the exact flow:

```
Dashboard → INV-2024-089 → Run Diagnostic → 3 findings → Evidence (6 items)
  → Run Investigation → AI/fallback state → Causality: Unverified
  → Recommended Action → Generate Draft → Copy Email
```

Also verified via direct API calls (`curl`):

- All 6 demo scenarios (`INV-2024-089`, `-071`, `-102`, `-118`, `-126`, `-133`) produce the exact expected
  finding sets from `docs/DEMO_SCENARIO.md` / `docs/IMPLEMENTATION_PLAN.md`.
- `POST /api/investigate` error paths: 400 for missing `invoiceId`, 404 for unknown invoice, 400 for a
  non-JSON body — none of these crash the server.

Automated test suite (new this session, `pnpm test`, vitest, 27 tests, all passing):

- `lib/domain/risk-engine.test.ts` — the primary demo scenario's exact 3 findings, each rule fires only
  under its documented condition (isolation tests), and a defensive test that a finding never carries an
  evidence ID the caller didn't supply.
- `lib/ai/investigator.test.ts` — the evidence-grounding `validate()` function directly (accepts grounded
  output, rejects an unknown evidence ID, rejects zero findings), plus `investigateInvoice`'s success path
  and its fail-closed fallback (model throws, model cites unknown evidence, model returns no findings).
- `app/api/investigate/route.test.ts` — 400/404/200 (both AI and fallback response shapes)/malformed body.

`pnpm lint` and `pnpm build` both pass clean.

## AI status

- **Gateway configured?** Yes. `lib/ai/investigator.ts` calls `generateText` from the `ai` package with a
  plain `"anthropic/claude-sonnet-5"` model string, routed through `https://ai-gateway.vercel.sh`. Locally,
  auth is a `VERCEL_OIDC_TOKEN` obtained via `vercel link` (already done — `.vercel/repo.json` points at
  project `get-paid-copilot` in team `steves-projects-c31e806e`). In production, Vercel provisions the same
  OIDC token automatically; no `AI_GATEWAY_API_KEY` is set or needed.
- **Model?** `anthropic/claude-sonnet-5` (the `AI_GATEWAY_MODEL` env var default in `lib/ai/investigator.ts:9`).
  Not changed this session, per instructions.
- **Successful AI call?** **No — blocked by billing, not by code.** The Gateway request reaches
  `ai-gateway.vercel.sh` correctly and comes back **403**: `"Free tier users do not have access to this
  model. Upgrade to paid credits at https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dtop-up..."`.
  The Vercel team `steves-projects-c31e806e` is on the free tier, which blocks all AI Gateway model access
  regardless of which model is requested. This was confirmed identically in both local dev and the deployed
  production environment.
- **Fallback tested?** Yes, extensively — see "What was tested" above. The app fails closed exactly as
  designed: `investigateInvoice()` catches the Gateway error, logs it server-side (no secrets), and returns
  `deterministicFallback()`, which the UI renders with an explicit "AI ENRICHMENT UNAVAILABLE" badge and
  explanatory copy. The deterministic facts, findings, and evidence are never affected. `source: "fallback"`
  is correctly threaded through to the UI and never presented as if it came from the model.
- **Grounding validation tested?** Yes, both as unit tests against the real `validate()` function and as
  integration tests through `investigateInvoice()` with a mocked model response: an unknown evidence-ID
  citation and a zero-findings response are both rejected and correctly trigger the fallback path.

## Deployment

- **Production URL:** https://get-paid-copilot-steves-projects-c31e806e.vercel.app
- Deploys automatically on push to `main` via Vercel's GitHub integration (already connected before this
  session — no new CI was built).
- Vercel's default SSO/deployment-protection was enabled on this project (redirecting all visitors to a
  Vercel login) and was **disabled this session with explicit user approval**
  (`vercel project protection disable get-paid-copilot --sso`) so the demo URL is publicly viewable.
- Environment configuration: only `VERCEL_OIDC_TOKEN` is set (Preview + Production), auto-provisioned by
  Vercel. No secrets are client-side; the AI call happens only in `app/api/investigate/route.ts`
  (server-side route handler).
- Full browser walkthrough (see "What was tested") was re-run against the production URL after deploying and
  passed identically to local, including the same free-tier fallback behavior described above.

## Remaining work

1. **Unblock the AI Gateway.** Add paid credits / upgrade the `steves-projects-c31e806e` Vercel team via
   https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dtop-up, then re-run the investigation on
   INV-2024-089 and confirm `investigation.source === "ai"` with a real, grounded, non-fallback summary. This
   is the only unverified item in the entire product flow.
2. Nothing else is outstanding against the Definition of Done. Any further work (more scenarios, richer UI
   polish, etc.) is optional scope expansion, not a gap — see `CLAUDE.md`'s stop condition before starting
   any of it.

## Known bugs

None found. All 6 seeded scenarios, all API error paths, and the full UI flow (both AI-fallback and,
pending item 1 above, the AI-success path) behave exactly as specified in `docs/DEMO_SCENARIO.md` and
`docs/AI_GUARDRAILS.md`.

## Next recommended action

Add AI Gateway credits to the `steves-projects-c31e806e` Vercel team, then open
https://get-paid-copilot-steves-projects-c31e806e.vercel.app/invoices/INV-2024-089, click **Run
Investigation**, and confirm the "AI INVESTIGATION" panel no longer shows the "AI ENRICHMENT UNAVAILABLE"
badge — that single check is the last unverified step in the product.
