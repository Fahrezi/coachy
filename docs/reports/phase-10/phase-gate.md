# Phase 10 Gate

- Feature gates: **all ACCEPT** — **2/2** (F01, F02, each at rework loop 0 — the phase's rework
  budget is **unspent**); **0 blocker / 0 major / 0 minor open**
- Regression: **PASS** — QA full Phase 01–10 regression, **0 product defects**; one deterministic
  stale Phase 05 pin set `D-10-R-01` (3 files) ruled a PM enumeration gap and **CLOSED** by the
  DR-127 QA-only exact/additive re-pin; one fresh clone outside the repository
  (`docs/reports/phase-10/phase-regression-report.md`)
- Owner gate: **REQUIRED** — state **`awaiting_owner`**
- Milestone tag: **not yet** (`m1-ready` is only eligible after the Phase 11 owner approval)
- Next: **stop for owner review** (WORKFLOW §3-4); **no `OWNER_APPROVED.md`, no merge, no tag**

## Gate summary

| Item | State |
|---|---|
| Phase / title | 10 — calendar `.ics` download only |
| Branch / HEAD | `phase-10-ics` / **`341e580`** (`phase-10: phase 5 importer pin update and phase regression [gate]` = the DR-127 three-file re-pin + the regression report); features at `c5f4702` F01 · `9c0762d` F02; base `e7ad9e7` (Phase 09 merge) |
| Phase 10 commits | range `e7ad9e7..341e580` = **82 files, +11 226 / −58**; gate commit 6 files, `+291 / −1` (3 phase-05 source-scan pins `+4` each, the regression report, `memory-bank/{activeContext,progress}.md`) |
| Feature order | F01 → F02 (one at a time, QA test authoring in parallel) |
| Rework loops | **0** (unspent — F01 and F02 both at loop 0) |
| Blocked | **no**; escalations open: **none** (DR-120 … DR-128 are recorded, owner-overridable defaults) |
| Records | DR-120 … **DR-128** (`DR-128` = this phase gate) |
| Deliverable | `packages/planner/src/ics.ts` (`buildPlanIcs`: RFC 5545 whole-plan `.ics`, stable UID `<session.id>@coach-app.local`, one `VTIMEZONE`, two `VALARM`s on long runs only, `DESCRIPTION` with week/phase/distance + target paces, CRLF / 75-octet folding / escaping, fail-closed `RangeError` guards) + barrel runtime surface **9 → 10**, planner `src` flat **19** files, root `devDependencies` `ical.js` `^2.2.1` (resolved 2.2.1, **test-only**); `apps/web/src/calendar/{planIcsExport.ts,downloadIcs.ts,IcsDownloadButton.tsx}` + colocated tests, one button on `/plan` (ready view only) and the new Calendar `<h2>` section on `/settings`, 8 additive `calendar.*` keys. **No** `apps/api/**`, `db/**`, `templates/**`, `scripts/**`, `apps/web` manifest, root config or `vitest.config.ts` change |
| Scope | build plan Phase 10 **option 2 only** — `.ics` download. **No Google permission / OAuth scope / calendar API / sync** (M2 Phase 14), no network, no new runtime dependency, no new route or nav, no Playwright (DR-109), no README refresh (`B-08-14` unchanged) |
| State file | `docs/reports/phase-10/state.md` → **`awaiting_owner`** |
| Report | `docs/reports/phase-10/phase-report.md` |
| Owner action | **`OA-13`** — the manual Google/Apple `.ics` import check + accept or override the recorded Phase 10 defaults (`docs/reports/owner-actions.md` §"Phase 10 owner review") |
| Time | **Step 5 / 6 h combined with Phase 8 — not certifiable**: measured wall span `2026-12-24T14:16:13` → closeout `2026-12-24T16:19:42` (+07:00) = **2 h 3 min 29 s**, same day, no overnight gap; logged rows `14:16:13` → `16:00:48` = 1 h 44 min 35 s; **active time not certifiable** (durations on 3 of 6 rows; both dev+QA rows wall spans only with `~` starts; QA phase-end tail unlogged). Combined with Phase 08's measured **4 h 22 min 36 s** = **6 h 26 min 5 s** on wall spans — the 6 h cap is exceeded by 26 min 5 s on the clock and can be certified neither way — phase-report §Time |

## Regression evidence (QA, verdict PASS, 0 product defects)

- **The committed state and the measured state are the same.** The DR-127 QA-only re-pin of three
  test files and the regression report are **committed at `341e580`**, so the branch HEAD is the state
  the regression measured green.
- Fresh clone **outside** the repository (`git clone --no-hardlinks`) at `9c0762d`,
  `git status --porcelain` **0 lines** before the first command and after all runs; no `git` write,
  no deploy, no secret command.
- Root: install 0 · lint 0 · format 0 · **typecheck 8 `Done`** · `pnpm test` **172 files / 3013 tests**
  under `NODE_ENV` **unset, `development`, `test` and `production`** (no `SettingsPage` flake) ·
  build 0 (389 modules; JS 956.81 kB, CSS 12.01 kB; precache **8 entries / 1300.66 KiB** — record
  only) · `pnpm test:e2e` 0 (Phase 1 placeholder) · `wrangler deploy --dry-run` 0.
- Durable guard layer: **1449 / 1449 `node --test` assertions, zero `not ok`** — `tests/f01…f07`
  **533** (79 / 38 / 83 / 129 / 92 / 56 / 56) + `tests/phase-02…08` **805** (271 / 207 / **148** /
  57 / 62 / 60) + `tests/phase-09` **65** + `tests/phase-10` **46** (F01 23 + F02 23).
- Isolated runners: phase-02 **2372** · phase-03 **742** · phase-04 **1102** · phase-05 **553** ·
  phase-06 **142** · phase-07 **184** · phase-08 **164** · phase-09 **190** · phase-10 **91**
  (F01 49 + F02 42).
- **All Phase 10 acceptance criteria PASS** (`AC-F01-1…11`, `AC-F02-1…10`): RFC 5545 parse with
  `ical.js` (one `VCALENDAR`, one `VTIMEZONE`, `VEVENT` count = plan sessions = `uids.length`);
  event times and `TZID` from `session.date` + `defaultSessionTimes[slot]` and the contract
  duration; one `VTIMEZONE` with correct per-date offsets (`STANDARD`, and `DAYLIGHT` on a
  transition); stable UIDs across edit / add / remove / dropped week; two `VALARM`s on long runs
  only; `DESCRIPTION` structure + paces; CRLF / folding / escaping with hostile text as data;
  fail-closed `RangeError`; the download UI on `/plan` and `/settings` with failure modes; **no
  Google permission, no OAuth/scope/token, no network** (`/api/health` the only fetch site);
  `ical.js` root devDependency only, no runtime dependency. The **Google/Apple manual import** is the
  one non-automatable line and is the owner action at this gate.
- **The one red (`D-10-R-01`) — CLOSED (DR-127).** The fresh-clone pass was FAIL on three
  deterministic stale exact `storageImporters` pins (one per Phase 05 source-scan file; pin 17 files,
  tree 20 — the three new F02 test files absent; phase-05 node 145/148). Ruled a **PM enumeration
  gap**, **no production defect, no rework**. QA's exact/additive re-pin (17 → 20, +4 lines per
  file, nothing removed/skipped/lowered/widened) closed it: phase-05 node **148/148 exit 0**, node
  guards overall **1449/1449**. **Production defects: 0 confirmed.**
- Out of scope by decision, not omission: Playwright / real-browser e2e (`B-09-05`), real-device
  perf, mutation testing, TZ matrix, Google/Apple manual import, deploy, secrets.

## Backlog at this gate

**Closed (4):** **`B-10-04`** (the DR-123 B phase-end pass — QA regression PASS, `D-10-R-01` closed
by DR-127, PM phase report + gate, owner review opened), **`B-10-03`** (F02 commit `9c0762d`),
**`B-10-01`** (F01 commit `c5f4702`), **`B-10-02`** (both DR-125 B pins applied in F02 QA, closed
DR-126).

**Open, non-blocking (unchanged):** **`B-09-09`** (`@coach/planner` has no `exports` map — relative
bridge + `@ts-expect-error`, no test fails; owner a later `packages/planner` manifest card),
**`B-09-13`** (pre-existing `SettingsPage` timing flake — did not recur; owner a later QA
test-stability card), **`B-09-05`** (the real-browser Playwright milestone — owner decision; single
owner of `B-06-11`, `B-07-02`, `B-09-03`), **`B-08-14`** (`README.md` stale — owner a later README
refresh card). Carried Phase 01–09 items (`B-09-01/02/03/04/11`, `B-08-06`, `B-08-09`, `B-03-05`,
`B-02-05` AI half, …) stay open with their owners; **no earlier item reopens**.

## Owner review (`OA-13`)

`docs/reports/owner-actions.md` §"Phase 10 owner review" — **the manual check**: import the generated
`.ics` into **Google Calendar** and **Apple Calendar** and confirm local dates and times; and accept
or override **DR-120 … DR-127**, with particular attention to **no Google permission/sync** (DR-120),
**`ical.js` test-only** (DR-121), the **recorded `.ics` contract defaults** (DR-122), the **`B-10-02`
/ `D-10-R-01` pin findings** ruled PM enumeration gaps (DR-125 B / DR-127) and the **time-log
result**. Only the owner writes `docs/reports/phase-10/OWNER_APPROVED.md` (`Authorized next phase:
11`); the orchestrator then merges `phase-10-ics` into `integration` (**no milestone tag**).
