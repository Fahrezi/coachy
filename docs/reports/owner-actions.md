# Owner Actions

Only the owner performs these. Agents never deploy, set secrets, or use production credentials.

| Id | Phase | Action | Instructions | Result file | Status |
|---|---|---|---|---|---|
| OA-01 | 1 | Confirm health result is visible in the browser | Run `pnpm install`, then `pnpm dev` in the repo root; open `http://localhost:5173`; confirm Home shows `API: ok` with service `coach-api`. | `docs/reports/owner-feedback.md` | pending — **actionable now**; due **before Phase 01 approval** (automation cannot do this: Phase 01 has no browser harness, DR-07; `tests/f04` evidences the API, the client and the render states) |
| OA-02 | 1 | Confirm 375 px usability | With `pnpm dev` running, open devtools device toolbar at 375 px width; check Home, Plan, Reviews, Settings render with no horizontal scroll and nav links are easy to tap. | `docs/reports/owner-feedback.md` | pending — **actionable now**; due **before Phase 01 approval** (structural evidence is green: `tests/f03`/`tests/f04` fluid-layout and 44 px tap-target checks) |
| OA-03 | 1 | Confirm offline app shell (after F05) | Run `pnpm build`, then `pnpm --filter @coach/web preview`; load the app once, switch devtools to Offline, reload `/plan`; confirm the shell renders and Home shows `API: unreachable (network)`. | `docs/reports/owner-feedback.md` | pending — **actionable now**; due **before Phase 01 approval**. This is `AC-F05-11`, the only F05 acceptance criterion not evidenced by automation; structural evidence is green (`tests/f05`: 7-entry precache, `navigateFallback` + `/^\/api\//` denylist, `/api/` `NetworkOnly`, no `/api/` URL cached) |
| OA-04 | 1 / 12 | Confirm web hosting target and real D1 id | `deploy:web` default is Cloudflare Pages (`wrangler pages deploy dist`, project `coach-app-web`). Confirm or override at the Phase 01 review. Since DR-09, `wrangler` is also a devDependency of `apps/web` (same `^4.173.1` range as `apps/api`) so the script resolves after `pnpm install`; if `wrangler pages deploy dist` prompts or fails non-interactively, add `--project-name coach-app-web` (owner-only command; agents never run it). Replace the placeholder D1 `database_id` in `apps/api/wrangler.toml` when D1 is created in Phase 12. | `docs/reports/decisions.md` (DR-07, DR-09) | pending — **the one owner clarification pending at the Phase 01 review**; non-blocking (no Phase 01 code behavior depends on it) |

## Phase 01 owner review

Phase 01 is **complete and awaiting owner approval** (`docs/reports/phase-01/state.md` status
`awaiting_owner`, branch `phase-01-scaffold` at commit `dcc4404`). Workflow stops here
(`docs/workflow/WORKFLOW.md` §3-4). Nothing is merged into `integration` or `main` and no tag
exists; `m1-ready` is only eligible after Phase 11 owner approval. **No
`docs/reports/phase-01/OWNER_APPROVED.md` exists — PM never creates it.**

### 1. Read (in this order)

1. `docs/reports/phase-01/phase-gate.md` — the gate: 7/7 feature gates ACCEPT, regression PASS
   (506/506 QA tests, fresh clone at `dcc4404`, root commands, PWA build, dry-run, prod stub
   absent), owner gate REQUIRED.
2. `docs/reports/phase-01/phase-report.md` — what was delivered, per-feature evidence, commands,
   backlog, review checklist.
3. `docs/reports/phase-01/phase-regression-report.md` — QA's independent full regression.
4. `docs/reports/phase-01/plan.md` and `state.md` — the contracted scope and the phase record.
5. `docs/reports/backlog.md`, `docs/reports/decisions.md` (DR-06…DR-13) — open minors and every
   PM decision taken during the phase.
6. Feature detail as needed: `docs/reports/phase-01/features/F01…F07` cards, dev reports, QA
   test reports and gate reports (F06 includes the round-0 SEND BACK and rework-1 instruction).

### 2. Run the manual checks (`OA-01`, `OA-02`, `OA-03`)

These three are the only Phase 01 acceptance halves not evidenced by automation. Steps are in
the table above. Copy the exact commands from `README.md`; `pnpm install` and `pnpm build` are
safe, `pnpm dev`/`preview` are local-only. Do **not** run `pnpm deploy:api` or `pnpm deploy:web`
unless you intend to deploy.

### 3. Answer `OA-04`

Confirm or override the web hosting default (Cloudflare Pages, `wrangler pages deploy dist`,
project `coach-app-web`) and confirm the placeholder D1 `database_id` will be replaced when D1
is created in Phase 12. Non-blocking — no Phase 01 behavior depends on it.

### 4. Record the decision in `docs/reports/owner-feedback.md`

- **Approve:** write `docs/reports/phase-01/OWNER_APPROVED.md` (use the template in
  `docs/workflow/TEMPLATES.md`: date, `Decision: APPROVED`, owner notes, `Authorized next phase:
  02`). The orchestrator then merges `phase-01-scaffold` into `integration` (no milestone tag)
  and `/phase 2` becomes allowed.
- **Reject / request changes:** write the notes in `docs/reports/owner-feedback.md`. The phase
  stays on the branch; PM opens a rework loop from your feedback.

### Notes for the owner

- Optional: set `WRANGLER_SEND_METRICS=false` to silence the wrangler CLI telemetry notice.
- `pnpm install` prints two expected non-fatal warnings: `Ignored build scripts: esbuild,
  workerd` (`B-01-03`) and an unmet peer `vitest@"^4.1.0 || ^5.0.0": found 3.2.7` from
  `@cloudflare/workers-utils` (`B-01-05`, disposition in DR-08). Neither affects any check.
- `pnpm test:e2e` is an honest placeholder in Phase 1: it prints one notice line and exits 0.
  Real browser e2e (Playwright) arrives in Phase 9 (DR-13 C).
- `pnpm deploy:web` uses `wrangler pages deploy dist`; if it prompts or fails non-interactively,
  add `--project-name coach-app-web` (see `OA-04`).
