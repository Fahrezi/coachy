# Phase 10 State

- Phase: 10
- Title: calendar `.ics` download only
- Status: **in_progress**
- Current feature: **none — all features accepted (F01, F02)**
- Feature order: F01, F02
- Features accepted: **F01 — RFC 5545 `.ics` builder in `packages/planner`** (gate **ACCEPT**,
  rework loop 0; QA **PASS**, **0 production defects**, **49/49** acceptance tests; commit
  authorized `B-10-01`); **F02 — `.ics` download on Plan and Settings** (gate **ACCEPT**, rework
  loop 0; QA **PASS**, **0 production defects**, **42/42** acceptance tests; commit authorized
  `B-10-03`).
- Rework loop: 0
- Blocked: no; escalations open: none
- Branch: `phase-10-ics` (from `integration` at `e7ad9e7`, Phase 09 owner-approved 2026-12-24)
- Next: **commit F02 (`B-10-03`)**, then the **one DR-123 B phase-end pass (`B-10-04`)** —
  cross-phase re-pin consolidation, one fresh clone, one full Phase 01–10 regression, phase
  report + gate — then stop for owner.

## Phase 10 records (2026-12-24 — F02 gate — DR-126)

- **F02 ACCEPT at rework loop 0** — `features/F02-ics-download-ui-gate.md`; **0 open defects**,
  **0 rework**. Shipped `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}`
  (+ colocated tests), the button on `/plan` (ready state only) and the new Calendar `<h2>`
  section on `/settings`, 8 additive `calendar.*` translation keys, `PlanPage.test.tsx` /
  `source-scan.test.ts` updates. **All features accepted (F01, F02 — 2 of 2).**
- **Pins applied (3, exact/additive):** `f01-ui-primitives.acceptance.test.tsx:163` (exact group
  list + `'calendar'`, 16 → 17); `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs:147`
  (`rootAllow` + `'ical.js'`, 7 → 8); `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307`
  (planner barrel 9 → 10). **`B-10-02` CLOSED.**
- **DR-126 rulings:** QA fixture bug (`settings` vs `[settings]`) ACCEPT AS-IS; the 3
  unauthorized dirty-worktree guards red ACCEPT AS-IS (not pin breaks — clear on the F02 commit;
  phase-end pass confirms); phase-04 strict virtual-typecheck probe timeout under concurrency =
  `B-09-13` class, no test tuned; `calendar.filename` not a translation key (REQ-F02-9 = 8 keys);
  `/plan` button ready-state-only literal REQ-F02-1 + DR-118; planner barrel bridge = `B-09-09`
  unchanged; build baseline 389 modules / JS 956.81 kB / CSS 12.01 kB / precache 8 record only.
- **Evidence (from the QA report, not re-run by PM):** F02 Vitest **42/42 ×2** (5 files, cap 50);
  F02 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`; Phase 09 **190/190**, Phase 02
  **2372/2372**, Phase 06 **142/142**, Phase 07 **184/184**, `tests/f01` **79/79**,
  `tests/f03`+`tests/f04` **212/212**; root `pnpm test` **172 files / 3013 tests** under
  `NODE_ENV` unset and `production`; `pnpm typecheck` **8** `Done`; install/lint/format/build 0.
- **Commit authorized (`B-10-03`)**: `phase-10: ICS download on Plan and Settings [F02]`, explicit
  paths only (list in the F02 gate file); never `git add -A`; `.commandcode/taste/taste.md`,
  `.openidea/`, `docs/reports/phase-10/time-log.md`, `apps/web/dist` stay out; F01 commit
  (`B-10-01`) runs first if not yet landed.
- **Backlog:** `B-10-02` CLOSED; `B-10-03` opened (F02 commit); `B-10-04` opened (the DR-123 B
  phase-end pass). `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier item unchanged;
  nothing reopens.
- **Owner manual check still pending at the Phase 10 gate:** importing the generated `.ics` into
  Google and Apple Calendar shows correct local times (DR-123 E).

## Phase 10 records (2026-12-24 — F01 gate — DR-125)

- **F01 ACCEPT at rework loop 0** — `features/F01-plan-ics-builder-gate.md`; **0 open defects**,
  **0 rework**. Shipped `packages/planner/src/ics.ts` `buildPlanIcs` (+ `ics.test.ts`,
  `index.ts` barrel runtime surface **9 → 10**, `index.test.ts`), `packages/planner/src` flat at
  **19** files, root `devDependencies` `ical.js` `^2.2.1` (resolved **2.2.1**, test-only) and
  lockfile root importer.
- **DR-125 B — two out-of-scope QA pins AUTHORIZED, QA-only, exact/additive (`B-10-02`, must
  close before the Phase 10 gate; apply in F02 QA or the phase-end pass):**
  `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:146` (`rootAllow`
  + `'ical.js'`, exact list; also turns `tests/phase-04/f01-…/f01-guard-bite.test.ts` baseline
  green) and `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` (planner
  barrel **9 → 10**). PM enumeration gap in DR-123 C, not a QA overreach; `tests/phase-02/**`
  and `tests/f07/**` otherwise untouched.
- **DR-125 C — readings ACCEPT AS-IS (owner-overridable):** DESCRIPTION line 1 distance =
  `session.plannedDistanceM` (one decimal; strength `0.0 km`); `null`-pace target renders
  `<label>: no target pace`; Appendix D strength exercise names duplicated as frozen data in
  `ics.ts` (package boundary); multi-transition `VTIMEZONE` uses yearly `RRULE`s; truncation
  before escaping.
- **Evidence (from the QA report, not re-run by PM):** F01 Vitest **49/49 ×2** (10 files, cap
  50); `tests/f01` **79/79 ×2**; F01 `node --test` **23/23 ×2** (3 files, cap 15) zero
  `not ok`; `pnpm install --frozen-lockfile` / `lint` / `format:check` 0; `pnpm typecheck`
  **8** `Done`; `pnpm test` **169 files / 3000 tests** under `NODE_ENV` unset and `production`;
  `pnpm build` 0 (386 modules, JS 939.16 kB, CSS 11.98 kB, precache 8); pre-existing
  `TrendsScreen2year` budget trip under a concurrent run only (`B-09-13` class, no test tuned).
- **Commit authorized (`B-10-01`)**: `phase-10: plan ICS builder [F01]`, explicit paths only
  (list in the F01 gate file); never `git add -A`; `.commandcode/taste/taste.md`, `.openidea/`,
  `apps/web/.vite/` stay out; the `B-10-02` pins are **not** in this commit.
- **Backlog:** `B-10-01` opened + closed on the gate commit; `B-10-02` open (the two DR-125
  pins). `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier item unchanged; nothing
  reopens.
- **Owner manual check still pending at the Phase 10 gate:** importing the generated `.ics` into
  Google and Apple Calendar shows correct local times (not automatable offline in this repo; QA
  pins parsed wall times, `TZID` and offsets — DR-123 E).

## Phase 10 records (2026-12-24 — PM plan)

- Plan: `docs/reports/phase-10/plan.md`; cards `features/F01-plan-ics-builder.md`,
  `features/F02-ics-download-ui.md`.
- Decisions: **DR-120** (scope + two cards), **DR-121** (no runtime dependency; `ical.js`
  root devDependency, test-only; pre-authorized dependency pins), **DR-122** (`.ics` contract
  defaults where the spec is silent), **DR-123** (test layout, caps, pre-authorized QA pins,
  phase-end pass), **DR-124** (backlog posture).
- Scope: build plan Phase 10 **option 2 only** — whole-plan RFC 5545 `.ics` with stable UIDs,
  `VTIMEZONE`, `VALARM` (12 h + 1 h before long runs), `DESCRIPTION` with structure and target
  paces, default times from `UserSettings.defaultSessionTimes`, download button on Plan and
  Settings, **no network**. **No Google permission, OAuth scope or sync** (M2 Phase 14).
- Pins pre-authorized: `tests/f01/lib.mjs` + `tests/f01/workspace-contract.test.mjs` (root dev
  allowlist + `ical.js`; planner `src` 17 → 19; runtime surface 9 → 10), the three
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/*` pins (+ DR-55 blanket over
  `tests/phase-04/f02…f06-*/**`), `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs`
  (if it enumerates root devDependencies), the `/plan` + `/settings` page/source pins from
  Phase 03–09 named in DR-123 C. Not pre-authorized: `tests/f07/**`, `tests/f02/**`,
  `tests/phase-02/**`, `tests/phase-03/**`, `packages/**` guards, any no-network/no-AI/privacy
  assertion.
- Backlog: no new item at phase start. `B-09-09` (planner `exports` gap), `B-09-13` (`SettingsPage`
  flake), `B-09-05` (Playwright milestone — **no Playwright in Phase 10**), `B-08-14` (README stale)
  and the other open items are unchanged (DR-124).
- Owner manual check at the phase review: importing the generated `.ics` into Google and Apple
  Calendar shows the correct local times (build plan acceptance line) — not automatable in this
  repo; to be opened as a pending owner action at the phase gate.
- Time: time-log row for this PM pass is stamped with exact ISO start/end in
  `docs/reports/phase-10/time-log.md`.
