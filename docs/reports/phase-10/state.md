# Phase 10 State

- Phase: 10
- Title: calendar `.ics` download only
- Status: **in_progress**
- Current feature: **F02** — `.ics` download on Plan and Settings
- Feature order: F01, F02
- Features accepted: **F01 — RFC 5545 `.ics` builder in `packages/planner`** (gate **ACCEPT**,
  rework loop 0; QA **PASS**, **0 production defects**, **49/49** acceptance tests; F01 ACCEPT
  at loop 0; commit authorized `B-10-01`).
- Rework loop: 0
- Blocked: no; escalations open: none
- Branch: `phase-10-ics` (from `integration` at `e7ad9e7`, Phase 09 owner-approved 2026-12-24)
- Next: **F02** (`features/F02-ics-download-ui.md`) — developer builds the download button on
  Plan + the new Calendar section of Settings, QA authors `tests/phase-10/f02-ics-download-ui/**`
  and applies the two **DR-125** QA-only pins (`B-10-02`), then QA verifies, PM gates F02, then
  the one phase-end pass (DR-123 B: cross-phase re-pin consolidation, one fresh clone, one full
  Phase 01–10 regression, phase report + gate) — stop for owner.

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
