# Phase 06 Report — Activity import (manual + FIT/GPX/TCX + backfill, no Strava)

## Summary

Phase 06 makes logged running real, entirely on the device. The owner records a run two ways — a manual
form, or a `.fit` / `.gpx` / `.tcx` file (max 10 MiB) parsed in a Web Worker, previewed in an editable
form and saved as an `Activity` in the local database — and every activity is matched to the planned
session on the same local date (`>= 70 %` of planned distance = `done`, `30–70 %` = `partial`), with past
planned runs marked `missed` on app open and backfilled activities matching once a plan covers the date.
Re-importing the same file does not create a second activity. **No Strava, no network, no server data,
no new server surface.**

Delivered in `apps/web` (100 % of the phase's production code; `packages/**`, `apps/api`, `db`,
`templates`, `scripts` and all root configs are **unchanged** — measured at the regression):

- `src/import/{types,activity,duplicates,activityStore,schema}.ts` — draft schema + `ActivityDraftError`,
  `buildActivityRecord` (envelope, ULID, denormalized `localDate`, `schemaVersion 1`), `sha256Hex` via
  `crypto.subtle` (lowercase 64-hex, byte-identical to `node:crypto`), `findDuplicate`
  (`±300 s` **and** `5 %` fallback after the digest rule), `ActivityStore` over the injected
  `StorageAdapter`, `createBrowserActivityStore`.
- `src/import/parse/**` — pure `detectFormat` / `parseActivityFile` for FIT (`fit-file-parser`), GPX and
  TCX (strict-subset `fast-xml-parser` with `XMLValidator` well-formedness, DOCTYPE/ENTITY refused
  pre-parse), `MAX_IMPORT_BYTES = 10 485 760`, typed `ImportError` (`too-large` / `unsupported-format` /
  `corrupt` / `no-records`, bounded payload-free messages), device laps else 1 km auto-splits else `[]`.
- `src/import/{parse.worker.ts,workerClient,services,ImportPanel,PreviewForm}.ts(x)` — worker boundary
  (one post / one reply / terminate, 10 s timeout → `ImportError('corrupt')`), upload → parse → editable
  preview → save state machine with `Start over` recovery, on the existing `/plan` route (no new route,
  no nav entry, `h1` stays `Plan`).
- `src/import/{match,ManualEntryForm,MatchSummary}.ts(x)` + `ImportPanel.selectPlan` — `matchActivities`
  (done/partial/missed/pending, same local date, same-day summation, explicit link wins, status derived
  on read and **never persisted**), the manual entry form (date/time, distance, duration, avg HR, RPE
  1–10, pain flag, notes; > 5 min future rejected; backfill with no lower bound) and the derived summary.

Phase record: branch `phase-06-activity-import`, HEAD **`baecac0`** (reported by the orchestrator as the
post-re-pin phase-close commit; QA's regression measurements were taken at the F04 commit `91ad39b` with
the one QA re-pin diff applied — see `phase-regression-report.md` §2.1/§2.3 — and the re-pin is now
committed, which is what closes `B-06-15`). Four feature commits `f9db360` F01 · `d34a271` F02 ·
`2d829d1` F03 · `91ad39b` F04, range **125 files, +26 895 / −29**, plus the QA re-pin commit
(12 `tests/**` files, `+348 / −48`). **4/4 feature gates ACCEPT**; **QA full Phase 01–06 regression PASS
WITH NOTES — 0 product defects**. Decisions **DR-74 … DR-82**; plan `plan.md`; state `state.md`
(**`awaiting_owner`**); regression `phase-regression-report.md`; time log `time-log.md`.

## Features Accepted

| Feature | Gate | Evidence |
|---|---|---|
| F01 — activity write path, duplicate detection, storage wiring, dependency/manifest foundation | **ACCEPT** (rework loop 0) — `features/F01-activity-write-path-and-duplicates-gate.md`, **DR-77** | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **AC-F01-1 … AC-F01-10 PASS**; F01 suite **28/28** ×2 (+ `TZ=UTC`, `TZ=Pacific/Kiritimati` 28/28), guards **11/11** zero `not ok` ×2, `tests/f01/workspace-contract` **58/58**, `tests/f04/dependency-contract` **9/9**; `pnpm test` **74 / 2134** ×2 `NODE_ENV`, typecheck **8** `Done`, lint/format/build 0. Ratified: `parseActivityDraft`, bare-offset `RangeError`, `elapsedTimeS: null` draft → absent field. The two QA-found items were QA's own assets (`B-06-01`/`B-06-02`), no rework. |
| F02 — pure FIT/GPX/TCX parsers (10 MiB cap, typed errors, laps or 1 km splits) | **ACCEPT** (rework loop **1**, round 2) — `features/F02-fit-gpx-tcx-parsers-gate.md` §Round 2, **DR-79** (round 1 = **DR-78** SEND BACK, superseded) | Round 1: QA **FAIL**, 0 blocker / **2 major** / 1 minor (`D-06-F02-1` truncated/malformed XML half-parsed; `D-06-F02-3` TCX `ns3:hr` dropped; `D-06-F02-2` DOCTYPE misclassified). Round 2: QA **PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-06-F02-4`** → `B-06-07`, **AC-F02-1 … AC-F02-11 all PASS**; the four round-1 reds flipped **PASS unedited** (hash-pinned); 40 Vitest / 4 guard files / 19 assertions (caps held); `pnpm test` **82 / 2251** ×2, build = `DR-77` baseline. Rework audit: Allowed Files only, no new dependency, no `any`, authorised `hasForbiddenDeclaration` only; 810-cut sweep → **zero silent imports**; `TCX_NS3_HR` → `avgHr 152` / `maxHr 152`. |
| F03 — worker boundary + upload/preview/save UI on `/plan` | **ACCEPT** (rework loop 0) — `features/F03-worker-upload-preview-save-gate.md`, **DR-80** | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **AC-F03-1 … AC-F03-12 all PASS**; suite **34/34** ×5, guards **12/12** ×4, Phase 06 runner 21 / 102; `pnpm test` **86 / 2295** ×2; build 0 (worker **362.21 kB**, CSS 8.01 kB, main 540.90 kB, precache 8 / 890.45 KiB — re-pinned at phase end). 10 MiB boundary asserted from both sides (`parseFile` calls 0 over, one call of `10 485 760` at), edited preview → saved record deep-equal `{25 fields}`, duplicate refusal with zero writes. Three QA-owned assets fixed in-pass (`QA-06-F03-1…3`), no rework. Notes: `B-06-10` (≤ 5 m display round-trip, pinned), `B-06-11` (route composition root → Phase 9 e2e), `B-06-12` (copy + bundle). |
| F04 — manual entry form, matching (done/partial/missed), backfill | **ACCEPT** (rework loop 0) — `features/F04-manual-entry-matching-and-backfill-gate.md`, **DR-81** | QA **PASS WITH NOTES**, 0 blocker / 0 major / 0 minor, **AC-F04-1 … AC-F04-12 all PASS**; suite **40/40** ×3 (cap exactly 40 → `B-06-14`), guards **15/15** ×2, Phase 06 runner 27 / 142 ×3, `vitest --project apps/web` 33 / 456; `pnpm test` **90 / 2352** ×2, format 0, build 0 (worker 362.21 kB, CSS **8.41 kB**, main **551.86 kB** │ gzip 174.29 kB, precache 8 / **901.53 KiB**). Thresholds on both sides (7 000 `done` / 6 999 `partial` / 3 000 `partial` / 2 999 `missed`), zone-correct same-date match, backfill 2020 accepted + `missed → done` on the next read with only `activities` written. `selectPlan` **ratified** (DR-81 A). Three QA-owned assets fixed in-pass (`QA-06-F04-1…3`), no rework. |

Feature gate totals: **4/4 ACCEPT**, **0 blocker / 0 major**; one rework loop consumed (**F02**, 1/3,
spent and closed at round 2 — the phase's only budgeted rework); every minor was QA-owned or a recorded
observation. **No acceptance criterion, tolerance, threshold, guardrail or test was weakened, skipped or
deleted anywhere in the phase**; no test was retried until green and no timeout was raised.

## Phase 6 acceptance criteria (14/14 PASS — `phase-regression-report.md` §4)

| # | Criterion | Result |
|---|---|---|
| 1 | Manual form: date/time, distance, duration, avg HR, RPE 1–10, pain flag, notes | PASS — note 200 accepted / 201 **refused, not truncated**; one stored record `source 'manual'`, `fileSha256 null`, `laps []` |
| 2 | `.fit` / `.gpx` / `.tcx`, max 10 MB, parsed in a Worker | PASS — `10 MiB + 1` refused with `parseFile` calls **0**; worker posted once, replied once, terminated; emitted `parse.worker-*.js` **362.21 kB** |
| 3 | Each valid fixture within **1 %** of expected distance and time | PASS — band never widened |
| 4 | Corrupt file shows a clear error | PASS — truncated FIT, bad CRC, malformed GPX/TCX, DOCTYPE/ENTITY, `no-records` → `ImportError` ≤ 200 chars, never echoes file name/content; panel stays usable |
| 5 | Extract start time, distance, moving time, avg/max HR, cadence, elevation, laps or 1 km splits | PASS — device laps win; 1 km auto-splits incl. final partial; `laps []` + `splitSource 'none'` when impossible |
| 6 | Preview editable, then saved | PASS — edited preview → saved record deep-equal (25 fields); stored distance equals displayed km (≤ 5 m pin) |
| 7 | Duplicate detection by SHA-256 plus start-time/distance similarity | PASS — digest matches `node:crypto` (incl. 1 MiB vector); same file twice → one activity; padded re-export refused by ±300 s / 5 %; zero writes on refusal |
| 8 | Match to the planned session on the same local date; `>= 70 %` done, `30–70 %` partial | PASS — 7 000/10 000 `done`, 6 999 `partial`, 3 000 `partial`, 2 999 `missed`; `17:30Z` → Jakarta `2026-12-23` vs UTC `2026-12-22` |
| 9 | Past planned runs with no activity marked `missed` on app open | PASS — derived on read; only `activities` written; strength always `pending` |
| 10 | Backfill: activities dated before the app existed allowed and matched afterwards | PASS — 2020 date accepted; `missed → done` on the next read, no migration step; +6 min future start refused |
| 11 | No Strava, no network, no new server surface | PASS — no `strava` in any Phase 06 source (only the pre-existing Phase 2 enum); one same-origin health `fetch` in the whole web app; `apps/api`, `packages/{shared,planner,fitness,coach-engine,agent}`, `db`, `templates`, `scripts` **0 lines changed** |
| 12 | 375 px usable, offline (no fixed width, 44 px targets) | PASS — every control labelled and ≥ 44 px in idle/busy/error/saved; no fixed width > 320 px; precache carries index + JS + CSS, no `/api/` URL |
| 13 | Untrusted file/text handling (XSS, control chars, truncation) | PASS — script payloads stay data, NUL/C0/C1 stripped by the shared schema, zero injected nodes, no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function` |
| 14 | Privacy: no health data logged or sent | PASS — `console.` **0 hits** in `apps/web/src` (excl. tests), no request body, no telemetry; `activities` is the only collection written |

## Commands / Regression

QA ran the **one** permitted guard re-pin pass (12 `tests/**` files, `+348 / −48`, exact/additive, bite
controls kept or added) plus one full Phase 01–06 regression, measured in the working tree and in **one
fresh clone outside the repository** at `91ad39b` (pristine, then clone + the same test-only re-pin diff so
the delta is isolated). Verdict **PASS WITH NOTES**, **0 blocker / 0 major / 4 minor** (all QA test
assets; three closed in the pass, one pre-existing load flake). Source:
`docs/reports/phase-06/phase-regression-report.md`. Clone `git status --porcelain` **0 lines** before the
first command; no `git` write, no deploy, no secret command.

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` … `Done in 487ms` (clone: `Done in 4.4s`) |
| `pnpm lint` | PASS (0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 90 passed (90)` / `Tests 2352 passed (2352)` |
| `NODE_ENV={development,test,production} pnpm test` | PASS (0) ×3 | `90 / 2352` each (clone: **×4** `NODE_ENV` values) |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) — **Phase 06 baseline** | worker **362.21 kB**, CSS **8.41 kB** │ gzip 2.60, main **551.86 kB** │ gzip 174.29 (Vite >500 kB advisory), `precache 8 entries (901.53 KiB)`; identical sizes and content hashes in working tree, pristine clone and clone + re-pin |
| `pnpm test:e2e` | PASS (0) | Phase 9 placeholder line, no tests run |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` | PASS (0) | **515/515**, zero `not ok` (f01 78 · f02 38 · f03 76 · f04 122 · f05 89 · f06 56 · f07 56) |
| `node --test --test-concurrency=1 tests/phase-0{2,3,5,6}/f*/*.test.mjs` | PASS (0) | **681**, zero `not ok` (269 · 207 · 148 · 57) |
| Phase 02 runner (isolated) | PASS (0) | **47 files / 2372 tests** |
| Phase 03 runner (isolated) | PASS (0) | **44 / 742** |
| Phase 04 runner (isolated) | PASS (0) | **48 / 1100** (3 isolated runs) — 1 load flake in 4 concurrent runs → `B-06-16` |
| Phase 05 runner (isolated) | PASS (0) | **29 / 553** |
| Phase 06 runner (isolated) | PASS (0) | **27 / 142** (working tree + clone + clone + re-pin) |
| Guard total (all families) | PASS | **1196 `node --test` assertions, zero `not ok`** (515 + 681) |

Regression notes: the committed F04 HEAD **alone** (`91ad39b`) is red on the guard layer — 19 assertions
in 12 files plus 1 Phase 04 test. This is the recorded stale-pin debt (`N-3`/`N-4`) **plus 10 assertions
the enumeration had missed**, not a product regression: §2.2 (pristine clone) vs §2.3 (clone + re-pin)
isolates the delta, and every red is a QA pin (`D-06-R-01…03`, all closed in the pass). The one remaining
red, `D-06-R-04`, is a pre-existing QA harness load flake with the Phase 04 runner's 5 s default.

## Known Issues / Backlog

**0 product defects.** Backlog at this gate: `B-06-15` **CLOSED** (the QA re-pin diff is committed at
phase HEAD `baecac0` — the regression measured the identical clone + re-pin state, so the phase gate is
no longer blocked); `B-06-03`, `B-06-04`, `B-06-08`, `B-06-09`, `B-06-13`, `B-06-12` **CLOSED** by the
single clone (§6). **Open, non-blocking, each owned by a later card:** `B-06-05` (FIT cadence unreachable
through the parser library), `B-06-07` (1–4-byte / partial-root truncations classified
`unsupported-format`), `B-06-10` (≤ 5 m preview display round-trip), `B-06-11` (route composition root +
Phase 9 note-render pin), `B-06-14` (Vitest cap 40/40, no seeded sweep), `B-06-16` (Phase 04 runner 5 s
default, QA-only `testTimeout` headroom). Carried Phase 01–05 items stay open; **no earlier item reopens**.

Two observations the owner should see even though they are not defects: the bundle main chunk is
**551.86 kB** (+10.96 kB in F04, Vite >500 kB advisory) with the parser libraries and a second chunk —
the size review stays with `B-01-10`/`B-06-12`; and the phase's one budgeted rework was spent on F02
(truncated XML imported as a complete activity), which is exactly the class of defect the two-major
verdict existed to catch.

## Owner Review Checklist

- [ ] branch reviewed (`phase-06-activity-import` @ `baecac0`; four feature commits + the QA re-pin
      commit)
- [ ] reports reviewed (`phase-gate.md`, this report, `phase-regression-report.md`, `plan.md`,
      `state.md`, the four feature gates, `backlog.md`, `decisions.md` **DR-74 … DR-82**)
- [ ] **`OA-09`** answered — accept or override the recorded Phase 06 defaults
      (`docs/reports/owner-actions.md` §"Phase 06 owner review"; recommended default: **accept as
      recorded**)
- [ ] six open non-blocking items acknowledged (`B-06-05`, `B-06-07`, `B-06-10`, `B-06-11` (Phase 9
      owner), `B-06-14`, `B-06-16`) and the **time-log result** acknowledged (§Time below)
- [ ] approve (only the **owner** writes `docs/reports/phase-06/OWNER_APPROVED.md`,
      `Authorized next phase: 07`) or reject with notes in `docs/reports/owner-feedback.md`

## Time

- Target: **4 h active** (the 8 h planning cap is shared with Phase 07, `TIMELINE.md`).
- **Measured wall span: `2026-12-22 10:53:39` → `2026-12-22 13:47:43` (+07:00) = 2 h 54 min 04 s**, from
  `time-log.md` (phase start → F04 accepted).
- **The phase-end tail is not instrumented** — the guard re-pin pass, the full Phase 01–06 regression,
  the fresh clone and this closeout ran after the last logged row. So the 4 h target **cannot be
  certified either way** from the log: the logged span is 2 h 54 min and the tail is unmeasured. **No
  smaller active figure is claimed**; per-checkpoint active minutes exist for only 2 of the 7 logged
  work rows (phase plan `6.7 min`), so the Phase 05 standing rule ("log active minutes per checkpoint")
  is only partially honoured. The log also has defects to fix next phase: **F03 appears twice with
  overlapping spans**, one of those rows ends with a phrase ("end of the F03 pass") instead of a
  timestamp, and two start times are approximate (`~`). No check or test was skipped because of time.

**No `OWNER_APPROVED.md` exists** (PM never creates it), nothing is merged into `integration` or `main`,
no tag exists (`m1-ready` is only eligible after the Phase 11 owner approval), no deploy or secret
command was run, and PM made no code, test, config or git write in this phase.
