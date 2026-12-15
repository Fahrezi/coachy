# Owner Actions

Only the owner performs these. Agents never deploy, set secrets, or use production credentials.

| Id | Phase | Action | Instructions | Result file | Status |
|---|---|---|---|---|---|
| OA-01 | 1 | Confirm health result is visible in the browser | After F04 is accepted: run `pnpm install`, then `pnpm dev` in the repo root; open `http://localhost:5173`; confirm Home shows `API: ok` with service `coach-api`. | `docs/reports/owner-feedback.md` | pending — **actionable now** (F04 accepted; automation cannot do this, Phase 1 has no browser harness per DR-07; due before the Phase 1 owner review) |
| OA-02 | 1 | Confirm 375 px usability | With `pnpm dev` running, open devtools device toolbar at 375 px width; check Home, Plan, Reviews, Settings render with no horizontal scroll and nav links are easy to tap. | `docs/reports/owner-feedback.md` | pending |
| OA-03 | 1 | Confirm offline app shell (after F05) | Run `pnpm build`, then `pnpm --filter @coach/web preview`; load the app once, switch devtools to Offline, reload `/plan`; confirm the shell renders and Home shows `API: unreachable (network)`. | `docs/reports/owner-feedback.md` | pending |
| OA-04 | 1 / 12 | Confirm web hosting target and real D1 id | `deploy:web` default is Cloudflare Pages (`wrangler pages deploy dist`, project `coach-app-web`). Confirm or override at Phase 1 review. Since DR-09, `wrangler` is also a devDependency of `apps/web` (same `^4.173.1` range as `apps/api`) so the script resolves after `pnpm install`; if `wrangler pages deploy dist` prompts or fails non-interactively, add `--project-name coach-app-web` (owner-only command; agents never run it). Replace the placeholder D1 `database_id` in `apps/api/wrangler.toml` when D1 is created in Phase 12. | `docs/reports/decisions.md` | pending |
