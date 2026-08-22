# Handoff

## Current status

The vertical slice is complete and verified end-to-end, both locally and in production, **including a live,
successful AI-sourced investigation** (`source: "ai"`). Every item in the Definition of Done (`CLAUDE.md`,
`README.md`) passes:

- Dashboard loads, sorts by risk, shows correct outstanding/at-risk totals.
- Selecting INV-2024-089 → Run Diagnostic produces exactly the three expected deterministic findings
  (`OVERDUE_INVOICE`, `MISSING_REQUIRED_WAIVER`, `PENDING_CHANGE_ORDER`), each with real evidence citations.
- Evidence panel shows all 6 seeded snippets, correctly cited.
- Run Investigation produces a grounded result from a real model call. Causality is explicitly `unverified`.
  Recommended action and draft email are AI-generated, professional, non-accusatory, and copyable.
- The fallback path (AI unavailable) is also verified, separately, still fully intact.

No functional bugs were found in the existing implementation. The work done this session was: verifying the
AI Gateway wiring end-to-end (including working around a free-tier model restriction, see "AI status"),
adding automated tests, and deploying/publishing the demo. No product code paths changed except exporting one
already-existing internal function (`validate`) so it could be unit-tested directly.

## Last verified commit

`f4afb72ddbb25ae59cb9b685b0143ab532c97ec1` — "test: cover investigation grounding and fallback" (pushed to
`origin/main`). The `AI_GATEWAY_MODEL` change described below is an environment variable set on Vercel, not a
code change, so there is no additional commit for it.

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

- **Gateway configured?** Yes. `lib/ai/investigator.ts` calls `generateText` from the `ai` package, routed
  through `https://ai-gateway.vercel.sh`. Locally, auth is a `VERCEL_OIDC_TOKEN` obtained via `vercel link`
  (already done — `.vercel/repo.json` points at project `get-paid-copilot` in team
  `steves-projects-c31e806e`). In production, Vercel provisions the same OIDC token automatically; no
  `AI_GATEWAY_API_KEY` is set or needed.
- **Model?** The code's hardcoded default (`lib/ai/investigator.ts:9`) is still
  `"anthropic/claude-sonnet-5"`, unchanged, per instructions not to modify it without cause. However, an
  **`AI_GATEWAY_MODEL=xai/grok-4.6` environment variable is currently set on Vercel** (Production + Preview —
  see "Why xai/grok-4.6" below), which overrides that default. The code already supported this override
  mechanism before this session; only the env var is new.
- **Successful AI call?** **Yes — verified live, twice** (via API and via a full browser walkthrough) against
  the deployed production URL, with `source: "ai"` and a properly grounded, well-written, non-accusatory
  summary/recommendation/draft email that correctly cited only supplied evidence IDs and preserved
  `causalityStatus: "unverified"`.
- **Why xai/grok-4.6, not Claude Sonnet 5?** `anthropic/claude-sonnet-5` (and every OpenAI/Google/Anthropic
  model) returns a **403 `RestrictedModelsError`** on the `steves-projects-c31e806e` Vercel team: `"Free tier
  users do not have access to this model."` This is a team-plan restriction, not a credits-balance issue —
  confirmed via Vercel's own AI Gateway usage dashboard, which showed **$0 spend and 0 tokens across all 13
  requests** despite a live $4.99 free-credit balance, meaning none of those calls ever reached a model.
  Vercel's free-tier-eligible model list (`https://vercel.com/ai-gateway/models?freeTier=true`) contains no
  Anthropic/OpenAI/Google model at all — only smaller/niche providers. `xai/grok-4.6` was the most
  capable-looking option on that list and was verified, live, to produce valid structured JSON that passes
  this app's evidence-grounding validator. **To switch back to Claude Sonnet 5** (or any paid model): add AI
  Gateway credits to the team (moves it off the free tier entirely — https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fai%3Fmodal%3Dtop-up),
  then remove the `AI_GATEWAY_MODEL` override (`vercel env rm AI_GATEWAY_MODEL production preview`) so the
  code's own default takes over again, and redeploy.
- **Latency note:** `xai/grok-4.6` took **~40–48 seconds** per investigation in testing (both local and
  production), consistently. That's well within Vercel's Hobby-plan function duration limit (300s default
  with Fluid Compute — no timeout risk), and the UI already shows a "Running investigation…" spinner while
  waiting, but it is noticeably slower than a snappy demo would ideally feel. Worth knowing if a live demo is
  planned in front of an audience.
- **Fallback tested?** Yes, extensively — see "What was tested" above. The app fails closed exactly as
  designed: `investigateInvoice()` catches the Gateway error, logs it server-side (no secrets), and returns
  `deterministicFallback()`, which the UI renders with an explicit "AI ENRICHMENT UNAVAILABLE" badge and
  explanatory copy. The deterministic facts, findings, and evidence are never affected. `source: "fallback"`
  is correctly threaded through to the UI and never presented as if it came from the model. This was verified
  against the free-tier-restricted `anthropic/claude-sonnet-5` default before the `xai/grok-4.6` override was
  added, so both paths (success and fail-closed) are independently confirmed working.
- **Grounding validation tested?** Yes, both as unit tests against the real `validate()` function and as
  integration tests through `investigateInvoice()` with a mocked model response: an unknown evidence-ID
  citation and a zero-findings response are both rejected and correctly trigger the fallback path. Also
  implicitly re-confirmed live: the real `xai/grok-4.6` output passed grounding validation without needing
  any relaxation of the validator.

## Deployment

- **Production URL:** https://get-paid-copilot-steves-projects-c31e806e.vercel.app (also aliased as the
  shorter https://get-paid-copilot.vercel.app — both serve the same production deployment).
- Deploys automatically on push to `main` via Vercel's GitHub integration (already connected before this
  session — no new CI was built). One manual `vercel deploy --prod` was also run this session, solely to pick
  up the new `AI_GATEWAY_MODEL` env var immediately rather than waiting on a throwaway commit.
- Vercel's default SSO/deployment-protection was enabled on this project (redirecting all visitors to a
  Vercel login) and was **disabled this session with explicit user approval**
  (`vercel project protection disable get-paid-copilot --sso`) so the demo URL is publicly viewable.
- Environment configuration: `VERCEL_OIDC_TOKEN` (Preview + Production, auto-provisioned by Vercel) and
  `AI_GATEWAY_MODEL=xai/grok-4.6` (Preview + Production, set this session — see "AI status"). No secrets are
  client-side; the AI call happens only in `app/api/investigate/route.ts` (server-side route handler).
- Full browser walkthrough (see "What was tested") was run against the production URL twice: once before the
  `AI_GATEWAY_MODEL` override (confirming the fallback path in production), and once after (confirming the
  live AI-success path in production, including a real `source: "ai"` result, Copy Email, etc.).

## Remaining work

Nothing is outstanding against the Definition of Done — every step, including a live AI success path, is now
verified in production. The only optional follow-up is a product/cost decision, not a gap:

1. **Decide whether to stay on `xai/grok-4.6` (free) or switch to Claude Sonnet 5 (paid).** The current
   production config uses the free-tier override described in "AI status" above. It works and passes
   grounding validation, but it's ~40–48s per call and is a smaller/less-proven model than the one the app
   was originally built around. If a snappier, more predictable demo matters more than avoiding cost, add AI
   Gateway credits and remove the `AI_GATEWAY_MODEL` env var (see "Why xai/grok-4.6" above for the exact
   steps).
2. Any further work (more scenarios, richer UI polish, etc.) is optional scope expansion, not a gap — see
   `CLAUDE.md`'s stop condition before starting any of it.

## Known bugs

None found. All 6 seeded scenarios, all API error paths, and the full UI flow — both the AI-success path
(live, on `xai/grok-4.6`) and the AI-fallback path — behave exactly as specified in `docs/DEMO_SCENARIO.md`
and `docs/AI_GUARDRAILS.md`.

## Next recommended action

The product works end-to-end today with no open item. If a paid model is preferred for a live demo (faster,
more predictable than the current free-tier `xai/grok-4.6`), add AI Gateway credits to the
`steves-projects-c31e806e` Vercel team and remove the `AI_GATEWAY_MODEL` override — see "AI status" above for
the exact commands. Otherwise, no action is required before showing the demo.
