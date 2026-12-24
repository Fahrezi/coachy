# Phase 10 Report — calendar `.ics` download only

## Summary

Phase 10 ships **build plan Phase 10 option 2 only**: a pure RFC 5545 `.ics` builder in
`packages/planner` and one download button in `apps/web` on **Plan** and **Settings**. Each planned
session (running and strength) becomes one `VEVENT` with a **stable UID**
`<session.id>@coach-app.local`, the plan's `VTIMEZONE` for the user's IANA zone, two `VALARM`s
(`-PT12H`, `-PT1H`) on every **long** run only, a structured `DESCRIPTION` with week/phase/distance
and target paces, `DTSTART`/`DTEND` from `session.date` + `UserSettings.defaultSessionTimes`
(05:30 / 05:00 / 18:00 fallbacks), CRLF + ≤ 75-octet folding + RFC 5545 §3.3.11 escaping, and
fail-closed `RangeError` guards. The UI reads **local data only** and hands over a
`text/calendar;charset=utf-8` Blob.

**No Google permission, OAuth scope, calendar API token or sync** (M2 Phase 14); **no network**
(`/api/health` stays the only fetch site in `apps/web/src`); **no new runtime dependency** — `ical.js`
is a **root devDependency only** (`^2.2.1`, resolved 2.2.1, test-only; no production import); **no new
route or nav entry**; **no Playwright** (DR-109 holds).

Delivered: `packages/planner/src/ics.ts` (`buildPlanIcs`) + `ics.test.ts`, `index.ts` /
`index.test.ts` (runtime surface **9 → 10**), planner `src` flat at **19** files, root
`package.json` `devDependencies` `ical.js` + lockfile root importer; `apps/web/src/calendar/`
(`planIcsExport.ts`, `downloadIcs.ts`, `IcsDownloadButton.tsx` + colocated tests), the button on
`/plan` (ready view with a non-null plan only) and the new Calendar `<h2>` section on `/settings`
(between Export and Import), 8 additive `calendar.*` translation keys. **No change** to
`apps/api/**`, `db/**`, `templates/**`, `scripts/**`, root config or `vitest.config.ts`.

Phase record: branch `phase-10-ics`, HEAD **`341e580`** (`phase-10: phase 5 importer pin update and
phase regression [gate]` — the DR-127 three-file pin re-pin + the regression report). Feature commits
`c5f4702` F01 · `9c0762d` F02; range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6
files, `+291 / −1`. **2/2 feature gates ACCEPT at rework loop 0** (phase rework budget unspent);
**QA full Phase 01–10 regression PASS — 0 product defects** (`D-10-R-01` closed by DR-127).
Decisions **DR-120 … DR-127** (+ **DR-128** = this phase gate); plan `plan.md`; state `state.md`
(**`awaiting_owner`**); regression `phase-regression-report.md`; time log `time-log.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — RFC 5545 `.ics` builder in `packages/planner`: `buildPlanIcs`, stable UIDs, `VTIMEZONE`, `VALARM` long-only, `DESCRIPTION` structure + paces, CRLF/folding/escaping, fail-closed guards; root test-only `ical.js` | **ACCEPT** (rework loop 0) — `features/F01-plan-ics-builder-gate.md`, **DR-125** | QA **PASS**, **0 production defects**, **AC-F01-1 … AC-F01-11 PASS**; F01 Vitest **49/49 ×2** (10 files, cap 50), `tests/f01` **79/79 ×2**, F01 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`; root `pnpm test` 169 files / 3000 tests ×2 `NODE_ENV`, typecheck **8** `Done`, install/lint/format/build 0 (386 modules, precache 8 — record only); two out-of-scope pins authorized QA-only → `B-10-02` (closed at F02). |
| F02 — `.ics` download on Plan and Settings: `apps/web/src/calendar/**`, one button, Calendar section on `/settings`, offline, a11y | **ACCEPT** (rework loop 0) — `features/F02-ics-download-ui-gate.md`, **DR-126** | QA **PASS**, **0 production defects**, **AC-F02-1 … AC-F02-10 PASS**; F02 Vitest **42/42 ×2** (5 files, cap 50), F02 `node --test` **23/23 ×2** (3 files, cap 15) zero `not ok`; 3 pins applied exact/additive (`B-10-02` **CLOSED**); root `pnpm test` **172 files / 3013 tests** ×2 `NODE_ENV`, typecheck **8** `Done`, build 0 (389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8 — record only). |

Feature gate totals: **2/2 ACCEPT**, **0 blocker / 0 major / 0 minor open**, **0 rework loops
consumed**. No acceptance criterion, threshold, tolerance or test was weakened, skipped or deleted
anywhere in the phase. QA caps held (49 + 42 Vitest, cap 50 each; 2 × 3 guard files, cap 15 each).
No mutation testing, no timezone matrix, no per-feature clone (DR-123 A).

## Regression (QA, verdict PASS — `phase-regression-report.md`)

The single DR-123 B phase-end pass (`B-10-04`): **one** fresh `git clone --no-hardlinks` outside the
repository (at `9c0762d`, `git status --porcelain` **0 lines** before the first command and after all
runs), **one** full Phase 01–10 regression, then the DR-127 closure rerun of the isolated phase-05
node family.

- **The committed state and the measured state are the same.** The DR-127 QA-only three-file re-pin
  and the regression report are **committed at `341e580`**, so the branch HEAD is the state the
  regression measured green.
- **The one red and its closure (`D-10-R-01`, DR-127).** The first fresh-clone pass was **FAIL** on
  three deterministic stale exact `storageImporters` pins — one in each Phase 05 source-scan file
  (`tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`, `f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
  `f03-file-export-import/f03-source-scan.test.mjs`): each sorted `deepStrictEqual` array pinned
  **17** files while the tree has **20** — missing the three new F02 test files
  (`IcsDownloadButton.test.tsx`, `planIcsExport.test.ts`, `PlanPage.test.tsx`). Phase-05 node family
  **145/148**; isolated rerun 114 / 111 pass / 3 fail. Ruled a **PM enumeration gap** (not in Phase
  10's re-pin set; same class as `D-09-R-01` / `B-10-02`), **no production defect, no rework**. QA's
  exact/additive re-pin (**17 → 20**, one one-line Phase 10 F02 comment, +4 lines per file, nothing
  removed/skipped/lowered/widened) closed it: isolated rerun **114/114**, phase-05 node family
  **148/148 exit 0**, node guards overall **1449/1449** (was 1446/1449). **Production defects: 0.**
- Root (fresh clone): `pnpm install --frozen-lockfile` 0 · `pnpm lint` 0 · `pnpm format:check` 0 ·
  **`pnpm typecheck` 8 `Done`** · `pnpm test` **172 files / 3013 tests** under `NODE_ENV` **unset,
  `development`, `test` and `production`** (no `SettingsPage` flake) · `pnpm build` 0 (389 modules;
  JS 956.81 kB, CSS 12.01 kB; PWA precache **8 entries / 1300.66 KiB** — record only, no byte pin) ·
  `pnpm test:e2e` 0 (Phase 1 placeholder) · `wrangler deploy --dry-run` 0 (no deploy, no secret).
- Durable guard layer: **1449 / 1449 `node --test` assertions, zero `not ok`** — `tests/f01…f07`
  **533** (79 / 38 / 83 / 129 / 92 / 56 / 56) + `tests/phase-02…08` **805** (271 / 207 / **148** /
  57 / 62 / 60) + `tests/phase-09` **65** + `tests/phase-10` **46** (F01 23 + F02 23).
- Isolated runners: phase-02 **47 / 2372** (no timeout) · phase-03 **44 / 742** · phase-04
  **48 / 1102** (+2 additive from the Phase 10 re-pinned phase-04 suites) · phase-05 **29 / 553** ·
  phase-06 **27 / 142** · phase-07 **31 / 184** · phase-08 **35 / 164** · phase-09 **29 / 190** ·
  phase-10 **15 / 91** (F01 49 + F02 42).
- Pin audit: 13 existing `tests/**` files re-pinned in F01/F02, every removed line a renamed title or
  a count restatement (`9 → 10`, `17 → 19`, `16 → 17`, `7 → 8`); no assertion removed, skipped,
  lowered or widened; no `tests/f02/**`, privacy, no-network or no-AI assertion touched. The three
  dirty-worktree guards named in `B-10-04` are green on the committed tree.
- Out of scope by decision, not omission: Playwright / real browser (`B-09-05`), real-device perf,
  mutation testing, TZ matrix, Google/Apple manual import (owner check), deploy, secrets.

## Phase 10 acceptance criteria (all PASS — `phase-regression-report.md` §3)

| Area | Result |
|---|---|
| RFC 5545 parse with `ical.js`: one `VCALENDAR`, one `VTIMEZONE`, `VEVENT` count = plan sessions = `uids.length` | **PASS** (F01 Vitest 49/49; `packages/planner/src/ics.test.ts` green in root run) |
| Event count and times match the plan: `DTSTART` = `session.date` + `defaultSessionTimes[slot]` wall time with `TZID`; `DTEND` = contract duration (slowest non-null pace, 420 s/km fallback, 60 s…28 800 s clamp; strength 3 600 s) | **PASS** |
| `VTIMEZONE` for the user's zone: exactly one, `TZID:<timeZone>` before events; fixed zone → `STANDARD`, DST zone → `STANDARD` + `DAYLIGHT`, offsets correct per event date | **PASS** |
| Stable UIDs: `UID` = `<session.id>@coach-app.local`, byte-identical across re-export after title/distance edit, session add/remove, week drop; new sessions get new UIDs | **PASS** |
| `VALARM` on long runs only: exactly two alarms (`-PT12H`, `-PT1H`, `ACTION:DISPLAY` + `DESCRIPTION`) on every `slot === 'long'`, zero on every other session | **PASS** |
| `DESCRIPTION` structure + paces: week/phase/distance line, `label: m:ss/km` per target, strength template letter + exercise names | **PASS** |
| Framing, escaping, hostile text: CRLF everywhere, ≤ 75-octet folding, TEXT escaping, hostile/oversized text stays data and is truncated | **PASS** |
| Fail-closed validation: every invalid input throws `RangeError` naming the argument | **PASS** |
| Download UI on `/plan` and `/settings`: one `IcsDownloadButton`; `/plan` ready view only; `/settings` Calendar `<h2>` between Export and Import; click → `text/calendar;charset=utf-8` Blob == `buildPlanIcs(...)`, filename `running-coach-plan.ics`, `role="status"` saved text; no plan → disabled + hint; failure modes translated | **PASS** (F02 Vitest 42/42) |
| No Google permission / no network: no `fetch`/XHR/WebSocket/sendBeacon/EventSource in `apps/web/src/calendar/**` or `packages/planner/src/ics.ts`; `/api/health` the only fetch site; no Google/OAuth/calendar-API token or scope | **PASS** |
| Scope purity: no new route/nav, `/plan` and `/settings` page contracts preserved, 375 px / 44 px / keyboard / a11y / dark-light, offline local data only, no new `apps/web` dependency, no HTML injection | **PASS** |
| No runtime dependency; `ical.js` root dev only | **PASS** (`tests/f01` 79/79; no manifest of `apps/*` or `packages/*` references it; no production import) |
| Correct local times on Google/Apple import | **NOT AUTOMATABLE — owner manual check** (pending owner action at this gate) |
| Fresh clone at HEAD | **PASS** — clean clone, status 0 lines before and after |

## Backlog at this gate

**Closed in Phase 10 (4):** **`B-10-04`** (the DR-123 B phase-end pass — QA regression **PASS**,
`D-10-R-01` closed by DR-127, PM phase report + gate, owner review opened), **`B-10-03`** (F02 commit
`9c0762d`), **`B-10-01`** (F01 commit `c5f4702`), **`B-10-02`** (both DR-125 B pins applied in F02
QA, closed DR-126).

**Open, non-blocking — unchanged, none blocking the owner gate (4 Phase 09 items + carried):**
**`B-09-09`** (`@coach/planner` has no `exports` map — relative bridge + `@ts-expect-error`, no test
fails; F02 uses the same bridge; owner a later `packages/planner` manifest card), **`B-09-13`**
(pre-existing `SettingsPage` timing flake — did not recur in any of the four root runs; owner a
later QA test-stability card), **`B-09-05`** (the real-browser Playwright milestone — owner decision;
Phase 10 adds no browser harness), **`B-08-14`** (`README.md` stale — owner a later README refresh
card; no README change in Phase 10). Carried Phase 01–09 items (`B-09-01/02/03/04/11`, `B-08-06`,
`B-08-09`, `B-03-05`, `B-02-05` AI half, …) stay open with their owners; **no earlier item reopens**.

## Owner Review Checklist

1. Read `phase-gate.md` (2/2 ACCEPT, regression PASS, 0 product defects, owner gate **REQUIRED**,
   time record) and `phase-regression-report.md` (QA's independent full regression).
2. **Run the manual check (`OA-13`)**: import the generated `.ics` into **Google Calendar** and
   **Apple Calendar** and confirm the events land on the plan's local dates and times (the one
   acceptance line that cannot be automated in this repo).
3. Answer **`OA-13`** in `docs/reports/owner-actions.md` §"Phase 10 owner review" — accept or
   override **DR-120 … DR-127**, paying particular attention to: **no Google permission/sync**
   (DR-120), **`ical.js` as a root devDependency, test-only** (DR-121), the **recorded `.ics`
   contract defaults** (DR-122 — `X-` properties, `PRODID`, `DESCRIPTION` line 1 from
   `plannedDistanceM`, `no target pace` for a null pace, Appendix D names frozen in `ics.ts`), the
   **`B-10-02` / `D-10-R-01` pin findings** ruled PM enumeration gaps (DR-125 B / DR-127), and the
   **time-log result**.
4. Acknowledge the open non-blocking items (`B-09-09`, `B-09-13`, `B-09-05`, `B-08-14`, …).
5. Optional local look (all local; never `deploy:api` / `deploy:web`): `pnpm install && pnpm dev`,
   open `/plan` with a saved plan and click **Download .ics**, and the Calendar section on
   `/settings`; `pnpm test` expects **172 files / 3013 tests**;
   `pnpm vitest run --config tests/phase-10/vitest.config.ts` expects **15 files / 91 tests**.
6. Record the decision in `docs/reports/owner-feedback.md`; **only the owner** writes
   `docs/reports/phase-10/OWNER_APPROVED.md` (`Authorized next phase: 11`).

## Time

- Target: **Step 5 / 6 h total with Phase 8** (`docs/workflow/TIMELINE.md` row 10).
- **Measured wall span: `2026-12-24T14:16:13+07:00` → closeout `2026-12-24T16:19:42+07:00` (+07:00)**
  = **2 h 3 min 29 s**, same day, **no overnight gap**. Logged rows cover `14:16:13` → `16:00:48` =
  **1 h 44 min 35 s**; the QA phase-end pass (fresh clone, full regression, DR-127 rerun, gate commit
  `341e580` at 16:18:41) and this PM closeout had **no row** until closeout (recorded in
  `time-log.md`).
- **Active time is not certifiable.** `time-log.md` carries durations for **3 of 6 rows** — PM plan
  **5 min 46 s** and PM F01 gate **4 min 32 s** (both from exact ISO stamps) and the PM closeout row
  (wall span); the two dev+QA rows are **wall spans only** and both carry `~` estimate starts (an
  `execution-rules.md` deviation, same class as `B-07-16`, recorded not hidden). **No smaller active
  figure is claimed.**
- **Combined Phase 8 + Phase 10 cap (6 h):** Phase 08 measured **4 h 22 min 36 s** wall span
  (DR-106) + Phase 10 **2 h 3 min 29 s** = **6 h 26 min 5 s** on wall spans — **the 6 h combined cap
  is exceeded by 26 min 5 s on the measured clock**, and because active minutes are uninstrumented
  in both phases the cap can be certified **neither way**. No check, test or command was skipped
  because of time, and no overrun is hidden.

**No `docs/reports/phase-10/OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged
into `integration` or `main`, no tag exists (`m1-ready` is only eligible after the Phase 11 owner
approval), no deploy or secret command was run, and PM made no code, test, config or git write in
this phase.
