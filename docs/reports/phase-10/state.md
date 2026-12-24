# Phase 10 State

- Phase: 10
- Title: calendar `.ics` download only
- Status: **awaiting_owner** (phase complete, stopped for owner review, **`DR-128`**)
- Branch / HEAD: `phase-10-ics` / **`341e580`** (`phase-10: phase 5 importer pin update and phase
  regression [gate]` = the DR-127 three-file re-pin + the regression report); features `c5f4702` F01,
  `9c0762d` F02; range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files, `+291 / −1`
- Current feature: **none — all features accepted (F01, F02 — 2 of 2)**
- Feature order: F01, F02 — **complete**
- Features accepted: **F01 — RFC 5545 `.ics` builder in `packages/planner`** (gate **ACCEPT**,
  rework loop 0; QA **PASS**, **0 production defects**, **49/49** acceptance tests; commit `c5f4702`,
  `B-10-01` CLOSED); **F02 — `.ics` download on Plan and Settings** (gate **ACCEPT**, rework loop 0;
  QA **PASS**, **0 production defects**, **42/42** acceptance tests; commit `9c0762d`, `B-10-03`
  CLOSED).
- Rework loop: **0** (phase budget unspent)
- Regression: **PASS** — **0 product defects**; `D-10-R-01` (3 deterministic stale Phase 05 exact
  `storageImporters` pins) ruled a PM enumeration gap and **CLOSED** by the DR-127 QA-only
  exact/additive three-file re-pin; one fresh clone outside the repository
  (`phase-regression-report.md`)
- Blocked: no; escalations open: none
- Branch: `phase-10-ics` (from `integration` at `e7ad9e7`, Phase 09 owner-approved 2026-12-24)
- Records: **DR-120 … DR-128** (`DR-128` = this phase gate); plan `plan.md`; report `phase-report.md`;
  gate `phase-gate.md`; regression `phase-regression-report.md`; time log `time-log.md`
- Owner action: **`OA-13`** — the manual Google/Apple `.ics` import check + accept or override
  DR-120 … DR-127 (`docs/reports/owner-actions.md` §"Phase 10 owner review")
- Next: **stop for owner review** (WORKFLOW §3-4); only the owner writes
  `docs/reports/phase-10/OWNER_APPROVED.md` (`Authorized next phase: 11`). **No `OWNER_APPROVED.md`,
  nothing merged, no tag, no deploy or secret command.** `B-10-04` **CLOSED**; open non-blocking and
  unchanged: `B-09-09`, `B-09-13`, `B-09-05`, `B-08-14` and every earlier carried item.
- **Phase 10 phase-end regression (DR-123 B): PASS after DR-127** — first pass FAIL on
  `D-10-R-01` only (3 deterministic stale exact `storageImporters` pins in tests/phase-05 f01/f02/f03
  source-scan; pin 17 files, tree 20; missing F02 test files `IcsDownloadButton.test.tsx`,
  `planIcsExport.test.ts`, `PlanPage.test.tsx`; phase-05 node 145/148); **0 production defects**;
  DR-127 re-pin committed at `341e580` → phase-05 node **148/148**, node guards **1449/1449**,
  root **172 files / 3013 tests ×4 `NODE_ENV`**, typecheck **8** `Done`, build precache
  **1300.66 KiB**, runners phase-02 **2372** / phase-03 **742** / phase-04 **1102** / phase-05
  **553** / phase-06 **142** / phase-07 **184** / phase-08 **164** / phase-09 **190** / phase-10
  **91**; clean clone; verdict **PASS**.

## Phase 10 records (2026-12-24 — Phase 10 closeout — DR-128)

- **Phase 10 COMPLETE, `awaiting_owner`** (owner gate **REQUIRED**, **`OA-13`**) at branch
  `phase-10-ics` HEAD **`341e580`**. **2/2 features ACCEPT at rework loop 0** (phase rework budget
  unspent; **0 blocker / 0 major / 0 minor open**); not blocked; no escalation open.
- **QA full Phase 01–10 regression PASS** (`docs/reports/phase-10/phase-regression-report.md`): one
  fresh clone outside the repository, **0 product defects**; `D-10-R-01` ruled a PM enumeration gap
  and closed by the DR-127 QA-only exact/additive three-file re-pin (17 → 20, +4 lines per file;
  phase-05 node **148/148 exit 0**), committed at `341e580` with the report. Node guards
  **1449 / 1449** zero `not ok`; root **172 files / 3013 tests ×4 `NODE_ENV`**; `typecheck` **8**
  `Done`; build 389 modules, JS 956.81 kB, CSS 12.01 kB, precache **8 / 1300.66 KiB** (record only);
  install / lint / format / e2e / `wrangler deploy --dry-run` 0; isolated runners phase-02 **2372**,
  phase-03 **742**, phase-04 **1102**, phase-05 **553**, phase-06 **142**, phase-07 **184**,
  phase-08 **164**, phase-09 **190**, phase-10 **91** (F01 49 + F02 42); Phase 10 node **46/46**.
- **All Phase 10 ACs PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse, events/times/`TZID`/
  `VTIMEZONE`, stable UIDs, `VALARM` on long runs only, `DESCRIPTION` + paces, framing/escaping,
  fail-closed `RangeError`, download UI on `/plan` and `/settings`, offline, 375 px / 44 px / a11y /
  dark-light, **no Google permission / OAuth / scope / sync, no network**, `ical.js` root
  devDependency only. **One line is NOT automatable — the manual Google/Apple `.ics` import — and is
  the owner action at this gate.**
- **Closed:** `B-10-04` (this phase-end pass), `B-10-01` / `B-10-03` (F01 / F02 commits landed at
  `c5f4702` / `9c0762d`), `B-10-02` (DR-125 B pins, closed at the F02 gate). **Open, non-blocking,
  unchanged:** `B-09-09` (planner `exports` gap), `B-09-13` (`SettingsPage` flake — did not recur),
  `B-09-05` (Playwright milestone — no Playwright in Phase 10), `B-08-14` (README stale), and every
  earlier carried item; **no earlier item reopens**.
- **Time:** measured wall span `2026-12-24T14:16:13+07:00` → closeout `2026-12-24T16:19:42+07:00` =
  **2 h 3 min 29 s**; active time **not certifiable** (durations on 3 of 6 rows; both dev+QA rows
  wall spans only with `~` starts; QA phase-end tail unlogged). Combined with Phase 08's measured
  4 h 22 min 36 s = **6 h 26 min 5 s** on wall spans — the **6 h combined cap is exceeded by
  26 min 5 s** on the clock and can be certified neither way; recorded honestly.
- PM wrote only docs (`phase-report.md`, `phase-gate.md`, this state file, `status.md`,
  `backlog.md`, `decisions.md`, `owner-actions.md`, `time-log.md`, `memory-bank/*`): no code, test,
  config or git write; no `OWNER_APPROVED.md`, nothing merged, no tag, no deploy or secret command.

## Phase 10 records (2026-12-24 — phase-end regression — DR-127)

- **QA half of `B-10-04` executed on a fresh clone at `9c0762d`** (`docs/reports/phase-10/phase-regression-report.md`):
  **FAIL** on **`D-10-R-01`** only — **3 deterministic stale exact pins** (one per Phase 05 source-scan
  file): `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs:825`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs:701`,
  `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs:594`. Each sorted
  `deepStrictEqual` `storageImporters` array pins **17** files; tree has **20** — missing the new F02
  test files `apps/web/src/calendar/IcsDownloadButton.test.tsx`,
  `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`.
  Phase-05 node family **145/148**; isolated rerun **114 / 111 pass / 3 fail** (deterministic).
  **0 production defects.** Everything else green: fresh clone status 0 lines before/after, install /
  lint / `typecheck` **8** `Done` / format / build (389 modules, JS 956.81 kB, CSS 12.01 kB, precache
  8 / 1300.66 KiB — record only) / e2e / wrangler dry-run exit 0; root **4 × (172 files / 3013 tests)**;
  all 9 isolated Vitest runners green (phase-05 29/553, phase-04 48/1102, phase-10 **15/91**);
  Phase 10 node **46/46**; every other node family zero `not ok` (**1446/1449** overall); `B-10-01`,
  `B-10-02`, `B-10-03` confirmed landed/closed; the 3 dirty-worktree guards green on the committed tree.
- **DR-127 ruling: PM enumeration gap** (these three pins were not in Phase 10's re-pin set; same
  class as `D-09-R-01` / `B-10-02`), **not a QA overreach**, **no production defect, no rework
  (loop 0)**; F01 + F02 ACCEPT stand.
- **DR-127 AUTHORIZED — QA-only, exact/additive, those three files only:** insert the three file
  names into each sorted `deepStrictEqual` `storageImporters` array (**17 → 20**) with a one-line
  Phase 10 F02 comment; nothing removed, skipped, lowered or widened; no other test, production,
  config or dependency file.
- **Next:** QA applies DR-127 → isolated phase-05 node family **148/148** → updates
  `docs/reports/phase-10/phase-regression-report.md` (`D-10-R-01` CLOSED, verdict PASS) → PM
  `phase-report.md` + `phase-gate.md` + `awaiting_owner` + owner review (pending Google/Apple manual
  `.ics` import check, DR-123 E). **`B-10-04` stays open.** No code/test/config/git write by PM;
  nothing merged, no tag.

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
