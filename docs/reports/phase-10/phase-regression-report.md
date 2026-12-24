# Phase 10 Regression Report — calendar `.ics` download only

## Scope

One QA Phase 01–10 regression for branch `phase-10-ics` at HEAD `9c0762d` (`B-10-04` / DR-123 B):
one fresh clone outside the repository, root install/lint/typecheck/test matrix/format/build/e2e and
Worker dry-run, every `tests/f0*` and `tests/phase-0*` `node --test` guard family, every isolated
Phase 02–10 Vitest runner (Phase 10 = **91** Vitest tests: F01 **49** + F02 **42**; Phase 10 node
guards **46**: F01 23 + F02 23), and the Phase 10 acceptance map (`AC-F01-1…11`, `AC-F02-1…10`).

**This run was report-only** (caller scope: write this report and nothing else). The phase-end pass
otherwise allows QA to re-pin remaining stale point-in-time pins exact/stricter; because test writes
were out of scope here, the red pins found below were **recorded as a defect, not edited**. QA wrote
only `docs/reports/phase-10/phase-regression-report.md`; no production, config, dependency, test,
PM, git, deploy, secret, `.openidea` or taste change was made.

**Follow-up (DR-127, QA-only exact/additive re-pin APPLIED and this report updated in place):** the
fresh-clone pass was **FAIL** on three deterministic stale Phase 05 `node --test` pins
(`D-10-R-01`); DR-127 ruled a PM enumeration gap and authorized QA to insert the three missing F02
test file names into the three sorted `storageImporters` arrays (17 → 20) with a one-line Phase 10
F02 comment. That re-pin is now **applied to those three files only** — no other test, production,
config, dependency or PM file touched — and the isolated phase-05 node family now runs
**148 / 148, exit 0** (`D-10-R-01` **CLOSED**). Everything else was already green: root matrix
**4 × (172 files / 3013 tests)**, `typecheck` **8** `Done`, build/e2e/wrangler dry-run exit 0, all 9
isolated Vitest runners green (Phase 10 **15 files / 91/91**), Phase 10 node guards **46/46**, and
all other node families **zero `not ok`** (now **1449 / 1449**). **0 production defects.** The
verdict is **PASS** (§7).

## Environment

- Branch **`phase-10-ics`**, HEAD **`9c0762dac2ec7ba02be57ede6c791b97e6ee54dd`**
  (`phase-10: ICS download on Plan and Settings [F02]`)
- Phase 10 commits both present in the clone ancestry: `c5f4702` F01 (`phase-10: plan ICS builder
  [F01]`), `9c0762d` F02; base `e7ad9e7` (`Merge phase-09-ui into integration`)
- Fresh clone: **yes** — `$COMMANDCODE_SCRATCHPAD/clone-p10` (`git clone --no-hardlinks`), outside
  the repository; `git status --porcelain` **0 lines before** the first command and **0 lines after**
  all runs
- Commit range `e7ad9e7..9c0762d`: **78 files, +10 936 / −58** (46 added, 32 modified); `apps/web`
  (calendar module + tests, Plan/Settings wiring, translation, source-scan), `packages/planner`
  (`ics.ts`, `ics.test.ts`, barrel + test), root `package.json` / `pnpm-lock.yaml`, `tests/**`
  pins + new `tests/phase-10/**`, `docs/reports/**`, `memory-bank`. No `apps/api`, `db/`,
  `templates/`, `scripts/`, root config or `vitest.config.ts` change
- Node `v22.19.0`, pnpm `10.18.0`, Darwin arm64
- No deploy, secret or git write; all logs in the session scratchpad

## 1. Commands Run (fresh clone)

| Command | Result | Evidence |
|---|---|---|
| `git clone --no-hardlinks <repo> clone-p10` | PASS | HEAD `9c0762d`, branch `phase-10-ics`, status 0 lines |
| `pnpm install --frozen-lockfile` | PASS (0) | `Done in 4.6s using pnpm v10.18.0`; `ical.js 2.2.1` linked; expected `Ignored build scripts: esbuild, workerd` warning |
| `pnpm lint` | PASS (0) | `eslint .` no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` (apps/api, apps/web, packages/agent, coach-engine, fitness, planner, shared, storage) |
| `env -u NODE_ENV pnpm test` | PASS (0) | **172 files / 3013 tests** (30.71 s) |
| `NODE_ENV=development pnpm test` | PASS (0) | **172 / 3013** (30.66 s) |
| `NODE_ENV=test pnpm test` | PASS (0) | **172 / 3013** (29.86 s) |
| `NODE_ENV=production pnpm test` | PASS (0) | **172 / 3013** (30.44 s); no `SettingsPage` flake |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | 389 modules; JS `index-f9G16p6f.js` **956.81 kB** (gzip 283.49), CSS **12.01 kB** (gzip 3.36); PWA precache **8 entries / 1300.66 KiB** (record only); built in 2.51 s |
| `pnpm test:e2e` | PASS (0) | Phase 1 placeholder; no tests run |
| `pnpm --filter @coach/api exec wrangler deploy --dry-run` | PASS (0) | wrangler 4.173.1; upload 63.35 KiB / gzip 16.08 KiB; binding `env.DB (coach-app-db) D1 Database`; `--dry-run: exiting now.` |
| `node --test --test-concurrency=1 <family files>` | **1 FAIL** at clone `9c0762d`, then **PASS** after DR-127 | first pass: all families PASS / zero `not ok` except **phase-05 145/148, 3 failed** (`D-10-R-01`); after the authorized DR-127 re-pin: **phase-05 148/148, exit 0** (details §2, §5) |
| `pnpm exec vitest run --config tests/phase-0N/vitest.config.ts` (N=02…10) | PASS | all nine isolated runners exit 0; details §2 |
| `pnpm exec vitest run --config tests/phase-10/vitest.config.ts f01-ics-builder` | PASS (0) | **10 files / 49 tests** |
| `pnpm exec vitest run --config tests/phase-10/vitest.config.ts f02-ics-download-ui` | PASS (0) | **5 files / 42 tests** |
| Isolated phase-05 failure rerun (`node --test` on the 3 files, no concurrency) | **FAIL (1)** → **PASS (0)** after DR-127 | before: **114 tests, 111 pass, 3 fail** (same 3, deterministic); after the exact/additive re-pin: **114 / 114, exit 0** |

### Post-DR-127 verification (working tree, 2026-12-24)

Run after applying DR-127 C (the three sorted `storageImporters` arrays 17 → 20 in
`tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
`tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
`tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs`, one-line Phase 10 F02 comment each):

| Command | Result | Evidence |
|---|---|---|
| `node --test --test-concurrency=1 tests/phase-05/**/*.test.mjs` | **PASS (0)** | **148 tests, 148 pass, 0 fail, 0 skipped, 0 todo**, 37 suites |
| `pnpm exec prettier --check <the 3 files>` | **PASS (0)** | `All matched files use Prettier code style!` |
| `git status --porcelain` | 3 test files modified (plus the pre-existing PM report/state edits) | no production, config, dependency or other test file touched |

## 2. Per-Suite Totals

### Node guards — **1449 / 1449 assertions after DR-127 (was 1446 / 1449, 3 failed in phase-05), zero `not ok` anywhere**

| Suite | Files | Totals | Exit |
|---|---|---|---|
| `tests/f01` | 3 | 79 / 79 | 0 |
| `tests/f02` | 4 | 38 / 38 | 0 |
| `tests/f03` | 6 | 83 / 83 | 0 |
| `tests/f04` | 7 | 129 / 129 | 0 |
| `tests/f05` | 10 | 92 / 92 | 0 |
| `tests/f06` | 6 | 56 / 56 | 0 |
| `tests/f07` | 6 | 56 / 56 | 0 |
| **f01–f07 subtotal** | **42** | **533 / 533** | 0 |
| `tests/phase-02` | 15 | 271 / 271 | 0 |
| `tests/phase-03` | 18 | 207 / 207 | 0 |
| `tests/phase-05` | 5 | **148 / 148** (was 145/148; `D-10-R-01` fixed) | **0** |
| `tests/phase-06` | 11 | 57 / 57 | 0 |
| `tests/phase-07` | 5 | 62 / 62 | 0 |
| `tests/phase-08` | 4 | 60 / 60 | 0 |
| **phase-02–08 subtotal** | **58** | **805 / 805** (was 802/805) | **0** |
| `tests/phase-09` | 7 | 65 / 65 | 0 |
| `tests/phase-10/f01-ics-builder` | 3 | 23 / 23 | 0 |
| `tests/phase-10/f02-ics-download-ui` | 3 | 23 / 23 | 0 |
| **Total** | **113** | **1449 / 1449** after DR-127 (was 1446 / 1449) | **0** |

(`tests/phase-04` has no `*.test.mjs` node guards; its 48 Vitest files are below.)

### Isolated Vitest runners

| Runner | Files | Tests | Result |
|---|---|---|---|
| phase-02 | 47 | 2372 | PASS (0) — `f10-merge-property` did not time out |
| phase-03 | 44 | 742 | PASS (0) |
| phase-04 | 48 | **1102** | PASS (0) — baseline 1100; +2 additive tests in the Phase 10 re-pinned phase-04 suites |
| phase-05 | 29 | 553 | PASS (0) |
| phase-06 | 27 | 142 | PASS (0) |
| phase-07 | 31 | 184 | PASS (0) |
| phase-08 | 35 | 164 | PASS (0) |
| phase-09 | 29 | 190 | PASS (0) |
| phase-10 | 15 | **91** | PASS (0) — F01 10 files / 49; F02 5 files / 42 |

### Phase 10 claim

- Phase 10 Vitest: **15 files / 91 / 91** (F01 **49/49** across 10 files; F02 **42/42** across 5 files), exit 0
- Phase 10 `node --test`: **46 / 46**, zero `not ok` (F01 23 across 3 files / 13 suites; F02 23 across 3 files / 8 suites)
- Root matrix: **172 files / 3013 tests** green under `NODE_ENV` unset, `development`, `test` and `production`
- No load timeout occurred in this clone; no rerun was needed except confirming the deterministic phase-05 failure isolated

## 3. Phase 10 Acceptance Verification

| Area / AC | Result | Evidence |
|---|---|---|
| **RFC 5545 parse with `ical.js`** `AC-F01-1/2` | **PASS** | F01 Vitest 49/49; `f01-parse-structure` asserts one `VCALENDAR`, one `VTIMEZONE`, `eventCount` `VEVENT`s equal to total sessions in plan order, `eventCount === uids.length`; `packages/planner/src/ics.test.ts` green in root run |
| **Event counts and times match the plan** `AC-F01-4` | **PASS** | `f01-times`: `DTSTART` = `session.date` + `defaultSessionTimes[slot]` wall time with `TZID`; `DTEND` = contract duration (slowest non-null pace, 420 s/km fallback, 60 s…28 800 s clamp; strength 3600 s); multi-week/multi-slot fixtures |
| **`VTIMEZONE` for the user's zone** `AC-F01-5` | **PASS** | `f01-vtimezone`: exactly one `VTIMEZONE` `TZID:<timeZone>` before events; fixed zone (`Asia/Jakarta`, `UTC`) → one `STANDARD`; DST zone (`Europe/Berlin`/`America/New_York`) → `STANDARD` + `DAYLIGHT`; offsets correct for every event date |
| **Stable UIDs** `AC-F01-3` | **PASS** | `f01-uid-stability`: `UID` = `<session.id>@coach-app.local`; re-export survival matrix (title/distance change, session added, session removed, week dropped) keeps surviving UIDs byte-identical and gives new sessions new UIDs |
| **`VALARM` long runs only** `AC-F01-6` | **PASS** | `f01-valarm`: exactly two alarms on every `slot === 'long'` (`TRIGGER:-PT12H`, `TRIGGER:-PT1H`, `ACTION:DISPLAY` + `DESCRIPTION`), zero on every other session |
| **`DESCRIPTION` structure + paces** `AC-F01-7` | **PASS** | `f01-description`: week/phase/distance line, `label: m:ss/km` per target; strength template letter + exercise names |
| **Framing, escaping, hostile text** `AC-F01-8` | **PASS** | `f01-framing`: CRLF everywhere, ≤ 75 octets folding with space continuation, escaping, hostile/oversized text stays data and is truncated |
| **Fail-closed validation** `AC-F01-9` | **PASS** | `f01-fail-closed`: every invalid input throws `RangeError` naming the argument, never a `TypeError` or silent clamp |
| **Purity, 19 files, 10 runtime names** `AC-F01-10` | **PASS** | `tests/f01` **79/79**; phase-04 runner **48 files / 1102** green (17 → 19 files, 9 → 10 names incl. `buildPlanIcs`); no clock/randomness/network in `ics.ts` |
| **No runtime dependency; `ical.js` root dev only** `AC-F01-11` | **PASS** | `ical.js` appears as a dependency only in root `package.json` `devDependencies` (`^2.2.1`, resolved 2.2.1) and the lockfile root importer; no `apps/*` or `packages/*` manifest references it; no production file imports it; `tests/f01` 79/79 |
| **Default times from `UserSettings.defaultSessionTimes`** `AC-F02-3` | **PASS** | `f02-export` / `f02-button` / `f02-pages`: stored `timezone` + `defaultSessionTimes` used; absent settings → `services.timeZone` and 05:30 / 05:00 / 18:00; `apps/web/src/calendar/planIcsExport.ts` |
| **Download UI on `/plan` and `/settings`** `AC-F02-1/2/4` | **PASS** | F02 Vitest **42/42**; one `IcsDownloadButton`; `/plan` mounts it only in ready-with-plan view (`apps/web/src/routes/PlanPage.tsx:149`); `/settings` Calendar `<h2>` section between Export and Import (`apps/web/src/routes/SettingsPage.tsx:411–412`); click → `text/calendar;charset=utf-8` Blob == `buildPlanIcs(...)`, filename `running-coach-plan.ics`, `role="status"` saved text; no plan → disabled + hint |
| **Failure modes** `AC-F02-5` | **PASS** | `f02-button` / `f02-download`: read failure, builder `RangeError`, missing `URL.createObjectURL` → translated error text, no raw error, no file, no crash, no console output |
| **No network / Google permission** `AC-F02-6` | **PASS** | No `fetch`/XHR/WebSocket/sendBeacon/EventSource in `apps/web/src/calendar/**` or `packages/planner/src/ics.ts`; the only fetch site in `apps/web/src` is `apps/web/src/api/health.ts:35` (`/api/health`); no Google/OAuth/calendar-API token or scope in `apps/web/src` or `packages/planner/src` |
| **No new route/nav; page contracts** `AC-F02-7` | **PASS** | `tests/f03` 83/83; phase-03 742/742; phase-09 190/190 (`f01-ui-primitives` exact group list 17 incl. `'calendar'`); `/plan` keeps DR-118 idle `<p>` shape and one `h1`; `/settings` keeps all existing headings/controls |
| **375 px / 44 px / a11y / dark-light** `AC-F02-8` | **PASS** | Button `min-h-11 w-full sm:w-auto`, `type="button"`, `aria-describedby`, `aria-busy`, `dark:` classes, text `role="status"` status, `f02-a11y-offline` acceptance green |
| **Offline (local data only)** `AC-F02-9` | **PASS** | `f02-export` read-only spy adapter: no storage write, no new key, no Dexie migration; generation only from stored plan/settings + `services.now()` / `services.timeZone` |
| **No new `apps/web` dependency / HTML injection** `AC-F02-10` | **PASS** | `apps/web/package.json` unchanged; `apps/web/src/calendar/**` is the only new source directory; 8 additive `calendar.*` translation keys; no `dangerouslySetInnerHTML`/`innerHTML` in new files |
| **Correct local times on Google/Apple import** | **NOT AUTOMATABLE** | Owner manual check pending at the phase gate (DR-123 E); QA pins parsed wall times, `TZID` and offsets only |
| **Fresh clone at HEAD** | **PASS** | clean clone at `9c0762d`; status 0 lines before and after |

## 4. Fresh-Clone Closure List (`B-10-*`)

| Item | Observed at fresh clone | Status |
|---|---|---|
| `B-10-01` F01 commit | `c5f4702` present in clone ancestry; F01 Vitest 49/49, F01 node 23/23, root matrix green | **LANDED / CLOSED** |
| `B-10-02` two out-of-scope pins (DR-125 B) | `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:157` `rootAllow` includes `'ical.js'` (phase-02 node 271/271); `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307–318` planner barrel exact 10 names incl. `buildPlanIcs` (phase-04 runner 48/1102 green, `f01-guard-bite` baseline green) | **CLOSED** |
| `B-10-03` F02 commit | `9c0762d` is clone HEAD; F02 Vitest 42/42, F02 node 23/23; root matrix green | **LANDED / CLOSED** |
| `B-10-04` Phase 10 phase-end pass | Clone clean, full regression run; first pass FAIL on `D-10-R-01` (3 deterministic phase-05 node pins), everything else green; **DR-127 QA-only exact/additive re-pin applied** → phase-05 node family **148/148**, `D-10-R-01` **CLOSED**, verdict **PASS**; PM phase report/gate and owner review not yet written; manual `.ics` import check pending | **OPEN — QA half complete, GREEN (0 defects, 0 production); awaiting PM `phase-report.md` + `phase-gate.md` and owner review** |
| Carried items (`B-09-09` planner `exports` gap, `B-09-13` SettingsPage flake, `B-09-05` Playwright milestone, `B-08-14` README stale) | No change implied or made; `B-09-13` did not recur (root 4× green); no earlier item reopened | **OPEN — non-blocking, unchanged** |

## 5. Defects

| Id | Severity | Spec ref | Repro | Expected vs actual | Status |
|---|---|---|---|---|---|
| **`D-10-R-01`** | **Major at first pass (stale exact test pin; no production defect)** — **CLOSED by DR-127 QA-only exact/additive re-pin** | DR-123 B full Phase 01–10 regression; Phase 05 `AC-F01-15 / REQ-F01-11`, `AC-F02-11 / DR-10`, `AC-F03-10`; Phase 10 F02 added three legitimate `apps/web` files that import `@coach/storage` | `node --test --test-concurrency=1 tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` → **114 tests, 111 pass, 3 fail**, exit 1 (reproduces isolated, no concurrency); full phase-05 family **148 tests, 145 pass, 3 fail** | **Expected** the exact sorted `storageImporters` pins to list the real `@coach/storage` importers. **Actual** each pins **17** files; the tree has **20** — the three new F02 files are absent: `apps/web/src/calendar/IcsDownloadButton.test.tsx`, `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx`. Failed: (1) `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs:825` — suite `AC-F01-15 / REQ-F01-11 — no cross-feature scope` → `wires the storage package into apps/web only through the DR-74 link`; (2) `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs:701` — suite `AC-F02-11 / DR-10 — the persist helper is the only navigator.storage consumer` → `apps/web reaches the storage package only through the DR-74 link`; (3) `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs:594` — suite `AC-F03-10 — no new dependency and no UI wiring` → `apps/web imports no FileExport, and the storage link only where DR-74 pins it`. The three new entries are **test files** (`IcsDownloadButton.test.tsx`, `planIcsExport.test.ts`, `PlanPage.test.tsx`); no production file under `apps/web/src/calendar/**` imports `@coach/storage`, and the phase-05 Vitest runner (553/553), root `pnpm test` (3013/3013) and all other families are green. These three pin files were last re-pinned by Phase 09 F04 and were **not** in Phase 10's re-pin set — a PM enumeration gap of the same class as `D-09-R-01` / `B-10-02`, not a QA overreach. | **CLOSED (DR-127)** — QA-only, exact/additive re-pin **applied to those three files only**: the three F02 test names inserted into each sorted `deepStrictEqual` array (**17 → 20**) with a one-line Phase 10 F02 comment; nothing removed, skipped, lowered or widened (no regex/glob, no `>=`). Isolated rerun of the three files **114 / 114**; phase-05 node family **148 / 148, exit 0**; `prettier --check` on the three files clean. |

### `D-10-R-01` before → after, per assertion

| Assertion (suite → test) | Before | After |
|---|---|---|
| (1) `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs` — `AC-F01-15 / REQ-F01-11 — no cross-feature scope` → `wires the storage package into apps/web only through the DR-74 link` | **FAIL** — pin at line 825 listed **17** sorted files, missing the 3 F02 test files; diff `+3` unexpected entries in the scanned tree (`actual` 20 vs `expected` 17) | **PASS** — pin now at line 826 lists **20** sorted files including `apps/web/src/calendar/IcsDownloadButton.test.tsx`, `apps/web/src/calendar/planIcsExport.test.ts`, `apps/web/src/routes/PlanPage.test.tsx` (assertion unchanged otherwise: exact `deepStrictEqual`) |
| (2) `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs` — `AC-F02-11 / DR-10 — the persist helper is the only navigator.storage consumer` → `apps/web reaches the storage package only through the DR-74 link` | **FAIL** — pin at line 701 listed **17** sorted files, same 3 missing | **PASS** — pin now at line 702 lists **20** sorted files including the same 3 names |
| (3) `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs` — `AC-F03-10 — no new dependency and no UI wiring` → `apps/web imports no FileExport, and the storage link only where DR-74 pins it` | **FAIL** — pin at line 594 listed **17** sorted files, same 3 missing (the F03 `file-export` token ban stayed green throughout) | **PASS** — pin now at line 595 lists **20** sorted files including the same 3 names |

**Scope guard:** each of the three edits is exactly **+4 lines** (one one-line Phase 10 F02 comment +
three array entries); `git diff --stat` shows only those three test files changed by QA — no
production, config, dependency, other test, PM, git, deploy, secret, `.openidea` or taste change.
Phase-05 node family: **before 145 / 148 (exit 1)** → **after 148 / 148 (exit 0)**; isolated three-file
rerun: **before 111 / 114** → **after 114 / 114**; node guards overall: **before 1446 / 1449** →
**after 1449 / 1449**.

**Production defects: 0 confirmed.** All failures were stale exact-set test pins (`D-10-R-01`);
the Phase 10 product behaviour is green in every acceptance and root suite.

## 6. Notes

- **Pin re-pin audit (B-10-04 item 1):** Phase 10 modifies 13 existing `tests/**` files —
  `tests/f01/{lib.mjs,workspace-contract.test.mjs}`, `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`,
  `tests/phase-04/f01-planner-skeleton-and-workspace-links/{f01-barrel,f01-package-and-purity}.test.ts`,
  `f02-pace-tokens-and-expressions/{f02-barrel,f02-scope-boundary}.test.ts`,
  `f03-parse-template/{f03-barrel,f03-purity,f03-scope-boundary}.test.ts`,
  `f04-generate-plan/{f04-barrel,f04-determinism-purity}.test.ts`,
  `f05-builtin-template/f05-scope-seam.test.ts`,
  `f06-diff-and-rebaseline/{f06-barrel,f06-determinism-purity}.test.ts`,
  `f07-readme-phase4-refresh/f07-readme-phase4.test.ts`,
  `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx`.
  Every removed line is a renamed test title/comment or a `9 → 10` / `17 → 19` exact-count
  restatement; no assertion was removed, skipped, lowered or widened; no `tests/f02/**`, privacy,
  no-network or no-AI assertion was touched. The three dirty-worktree guards named in `B-10-04`
  (`f01-package-and-purity`, `f02-scope-boundary`, `f03-scope-boundary`) are green on the committed
  tree (phase-04 48/1102). The audit's one finding is `D-10-R-01`, outside the Phase 10 re-pin set.
- **DR-127 re-pin applied (QA-only, exact/additive, 3 files):** the three sorted `storageImporters`
  `deepStrictEqual` arrays now list **20** files (was 17) — the three added names are the F02 test
  files `apps/web/src/calendar/IcsDownloadButton.test.tsx`, `apps/web/src/calendar/planIcsExport.test.ts`,
  `apps/web/src/routes/PlanPage.test.tsx`; one one-line Phase 10 F02 comment above each assertion;
  `git diff` is exactly **+4 lines** per file. No regex/glob, no `>=`, nothing removed, skipped,
  lowered or widened; no other test, production, config, dependency or PM file touched. The pin
  arrays stay exact and sorted, so any future importer still fails.
- **No flakes/timeouts this run:** phase-02 `f10-merge-property` green (47/47 files, 2372/2372);
  `SettingsPage.test.tsx` green in all four root runs; phase-04 strict virtual-typecheck probe green;
  no test was tuned or rerun-until-green. The only rerun was isolating the deterministic phase-05
  failures (same 3 of 114).
- **Phase-04 Vitest 1102 vs 1100 baseline:** +2 additive tests from the Phase 10 re-pinned phase-04
  suites (exact 19-file / 10-name pins), measured green.
- **Build/precache record only:** 389 modules, JS 956.81 kB, CSS 12.01 kB, precache 8 entries /
  1300.66 KiB (was 1283.41 KiB at Phase 09 F04); no budget claim.
- **Cosmetic observation:** `tests/phase-10/f01-ics-builder/f01-barrel.acceptance.test.ts` labels the
  barrel test `AC-F01-12` while the card's acceptance list is `AC-F01-1…11`; no test fails and no
  assertion is affected.
- **Out of scope:** Playwright / real browser (`B-09-05`), real-device perf, mutation testing, TZ
  matrix, Google/Apple manual import (owner check), deploy, secrets.

## 7. Verdict

**PASS** — full Phase 01–10 regression is **green everywhere, 0 production defects**. The first
fresh-clone pass was FAIL on `D-10-R-01` only (three stale exact `storageImporters` pins, phase-05
145/148); DR-127 authorized the QA-only exact/additive re-pin of those three sorted arrays
(**17 → 20**, one-line Phase 10 F02 comment, +4 lines per file), it is **applied and `D-10-R-01` is
CLOSED**: isolated three-file rerun **114/114**, phase-05 node family **148/148 exit 0** (`node
--test --test-concurrency=1 tests/phase-05/**/*.test.mjs`), node guards overall **1449/1449**
(was 1446/1449), `prettier --check` on the three files clean. No other file touched by the fix.
Supporting results (unchanged from the fresh-clone pass):

- fresh clone clean at `9c0762d` (0 lines before and after); install / lint / typecheck (**8**
  `Done`) / format / build (389 modules, precache 8 / 1300.66 KiB) / e2e / wrangler dry-run exit 0
- root **172 files / 3013 tests** green under `NODE_ENV` unset, `development`, `test` and
  `production`
- Phase 10 Vitest **15 files / 91 / 91** (F01 **49/49**, F02 **42/42**); Phase 10 node guards
  **46/46**; all nine isolated Vitest runners green (phase-02 2372, phase-03 742, phase-04 1102,
  phase-05 553, phase-06 142, phase-07 184, phase-08 164, phase-09 190)
- all node families green: `f01`–`f07` **533/533**, phase-02 **271/271**, phase-03 **207/207**,
  **phase-05 148/148** (was 145/148), phase-06 **57/57**, phase-07 **62/62**, phase-08 **60/60**,
  phase-09 **65/65** — node guards total **1449/1449**, zero `not ok`
- Phase 10 ACs **all automated PASS** (`AC-F01-1…11`, `AC-F02-1…10`); Google/Apple manual import
  remains an owner check; no Google permission/network, `ical.js` is root devDependency only, no
  runtime dependency added
- `B-10-01`, `B-10-02`, `B-10-03` confirmed landed/closed; **`B-10-04` still open** — QA half now
  **GREEN**: DR-127 re-pin applied, `D-10-R-01` **CLOSED**, phase-05 node **148/148**, verdict
  **PASS**. Next: PM `docs/reports/phase-10/phase-report.md` + `phase-gate.md`, state
  `awaiting_owner`, owner review (incl. pending Google/Apple manual `.ics` import check, DR-123 E);
  no milestone tag, no merge, no deploy or secret command
