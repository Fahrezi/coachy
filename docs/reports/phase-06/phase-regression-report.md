# Phase 06 Regression Report — Activity import (manual + FIT/GPX/TCX + backfill, no Strava)

## Scope

The one permitted QA guard re-pin pass (execution rules §3, `DR-76` items 2-3, `DR-74` §A/§D) plus a
full Phase 01-06 regression at committed HEAD `91ad39b`, measured twice: in the working tree (re-pin
applied) and in **one fresh clone** outside the repository (pristine HEAD, then the same QA-only
diff applied on a second pass so the re-pin delta is isolated). Covers the Phase 06
acceptance-to-test map (`plan.md`), AC-F01-1…10 / AC-F02-1…11 / AC-F03-1…12 / AC-F04-1…12, `DR-74`…`DR-81`,
both durable regression layers (root Vitest projects + the `tests/f0*` / `tests/phase-0*` `node --test`
guards), the isolated Phase 02/03/04/05/06 Vitest runners, the bundle baseline re-pin (`N-3`/`N-4`) and
the `B-06-*` closure list.

Out of scope by decision, not omission: Strava in any form (roadmap Phase 15), real-browser e2e /
Playwright (Phase 9 — `B-06-11`), the display-precision, FIT-cadence, truncation-classification and
seeded-sweep observations (`B-06-05`/`07`/`10`/`14`), any production, config, script or PM document, and
any `git` write command.

## Environment

- clean clone: **yes** — `git clone --no-hardlinks <repo> $COMMANDCODE_SCRATCHPAD/clone-p06`, outside the
  repository (no worktree, no shared state); `git status --porcelain` **0 lines** before the first command
- branch/commit: `phase-06-activity-import` @ `91ad39bb12dd1b59976b1dba147e2200aa1dcd6f` (subject
  `phase-06: manual entry, matching and backfill [F04]`); the clone is a detached-less clone at that HEAD
- Phase 06 commits: `f9db360` F01, `d34a271` F02, `2d829d1` F03, `91ad39b` F04. Range
  `08e5861..91ad39b`: **125 files, +26 895 / −29**
- Node `v22.19.0`, pnpm `10.18.0`, macOS arm64
- re-pin files are **uncommitted** (QA may not commit): the clone therefore shows HEAD *without* them and
  the working tree shows them *applied*; §3 records both states
- commit-scope check (Phase 06 range): `git diff --stat 08e5861..91ad39b -- apps/api packages/shared
  packages/planner packages/fitness packages/coach-engine packages/agent db templates scripts` → **empty**;
  `packages/storage` → `package.json | 3 +++` (the `exports` key only)
- no network-dependent command beyond `pnpm install --frozen-lockfile` (store-backed); no deploy, no
  secret command, no `git` write
- QA data: synthetic only (fixed clocks, injected zones, committed deterministic fixtures). The only files
  this pass wrote inside the repository are the 12 QA guard files and **this report**

## 1. Guard Re-Pin Pass (the one pass; exact, additive, nothing loosened)

Measured red first at pristine HEAD in the clone, then re-pinned. Every change is a QA test asset
(`tests/**` only); no production, config, script or PM file was touched
(`git status --short` → 12 × `M tests/…`).

| # | File | Before → after (exact) | Result |
|---|---|---|---|
| 1 | `tests/f03/package-contract.test.mjs` | `ALLOWED_RUNTIME`/`REQUIRED_RUNTIME` += `@coach/shared`, `@coach/storage`, `fit-file-parser`, `fast-xml-parser` (all four now **required**); the blanket "no `workspace:`/`link:`/`file:`" rule became the exact set `['@coach/shared=workspace:*', '@coach/storage=workspace:*']` with `link:`/`file:` still banned for every entry and `workspace:` banned for every other name | **11/13 → 13/13** |
| 2 | `tests/f03/source-guards.test.mjs` | blanket `from '@coach/*'` ban → exact specifier allowlist `{@coach/shared, @coach/storage}` + bite control (`deepEqual` of the distinct import set); zod "only `src/api/**`" → exact importer set `[api/health.ts, import/parse/schema.ts, import/types.ts]` with "the health client must keep importing zod" retained | **21/23 → 23/23** |
| 3 | `tests/f04/source-guards.test.mjs` | same zod exact-importer set; `@coach/*` blanket ban → exact allowlist (this is the guard that covers `import/match.ts`'s `import type … from '@coach/shared'`) | **19/21 → 21/21** |
| 4 | `tests/f05/dependency-contract.test.mjs` | `ALLOWED_RUNTIME` += the same four names (additive only; `vite-plugin-pwa` stays dev-only) | **7/8 → 8/8** |
| 5 | `tests/f06/source-guards.test.mjs` | runtime `deepEqual` `['react','react-dom','react-router-dom','zod']` → the exact 8-name set incl. the four `DR-74` names ("F06 must not add a runtime dependency beyond the DR-74 set") | **18/19 → 19/19** |
| 6 | `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` | `appAllow.web` += the same four names (**`B-06-03`**, the recorded phase-02 stale pin) | **34/35 → 35/35** |
| 7 | `tests/phase-02/f10-…/f10-source-scan.test.mjs` | `packages/storage` key set += `exports` + positive `deepEqual(manifest.exports, {'.': './src/index.ts'})` | **35/36 → 36/36** |
| 8 | `tests/phase-05/f01-…/f01-source-scan.test.mjs` | storage key set += `exports` (+ value); "wires nothing from `packages/storage` into apps/web" → `dexie` still banned in all of `apps/web/src`, `@coach/storage` importers pinned exactly to 3 files, adapter naming confined to `storage/localDb*` | **34/36 → 36/36** |
| 9 | `tests/phase-05/f02-…/f02-source-scan.test.mjs` | `dexie` ban kept, `@coach/storage` importers pinned exactly; `web/src/storage` file list `2 → 4` exact; apps/web runtime set `4 → 8` exact; `@coach/*` in deps `[] →` exactly the two links, with `workspace:*` specifiers pinned and `link:`/`file:` banned | **69/73 → 73/73** |
| 10 | `tests/phase-05/f03-…/f03-source-scan.test.mjs` | `@coach/storage` blanket ban → exact 3-file importer set; the `file-export`/`exportAll`/`importAll`/`canonicalExportJson`/`checksumOf` bans kept byte-identical | **38/39 → 39/39** |
| 11 | `tests/phase-06/f01-…/f01-source-scan.test.mjs` | AC-F01-10 detector split in two: the **digest** surface stays exclusive to `import/duplicates.ts`, the wider `globalThis.crypto` surface is pinned to exactly `[import/ImportPanel.tsx, import/duplicates.ts]` with a positive `getRandomValues` pin, "the panel must not hash anything itself" and a new bite control that `getRandomValues` is *not* the digest surface | **10/11 → 11/11** |
| 12 | `tests/phase-06/f03-import-ui/f03-source-pins.test.mjs` | `<ImportPanel\s*\/?>` → exact named import `{ ImportPanel, selectPlan } from '../import/ImportPanel'` **plus** the textual mount `<ImportPanel onSaved={…} />` (F04 gives the panel its re-read callback) | **11/12 → 12/12** |

Diff size: `git diff --stat -- tests` → **12 files, +348 / −48**. Nothing was deleted, skipped, focused,
`todo`-ed or expected-fail; no assertion was removed, no tolerance or threshold changed; every re-pinned
set is an exact/positive pin, and bite controls were kept or added.

### 1.1 The recorded debt list was **incomplete**

`N-3`/`N-4` (F03/F04 gates) enumerated 6 stale families / 9 assertions. Pristine HEAD actually has
**12 files / 19 red assertions**. Discovered in this pass (not previously recorded anywhere):

`tests/phase-02/f10-…/f10-source-scan` (1), `tests/phase-05/f01-…/f01-source-scan` (2),
`tests/phase-05/f02-…/f02-source-scan` (4), `tests/phase-05/f03-…/f03-source-scan` (1),
`tests/phase-06/f01-…/f01-source-scan` (1), `tests/phase-06/f03-import-ui/f03-source-pins` (1)
= **6 files / 10 assertions** → defects `D-06-R-01` and `D-06-R-02`. All are the same two offender
classes the gates already recorded (`DR-74` dependencies/links/`exports`; F04's `/plan` page shape); they
were simply not enumerated, so the binding rule "every `node --test` claim green with zero `not ok`
before the Phase 06 gate" (`DR-76` item 5, `B-01-06` precedent) was not satisfiable at HEAD.

## 2. Commands Run

### 2.1 Working tree (re-pin applied), branch `phase-06-activity-import`

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Lockfile is up to date, resolution step is skipped` … `Done in 487ms` |
| `pnpm lint` | PASS (0) | `eslint .` — no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` (`packages/{agent,coach-engine,fitness,planner,shared,storage}`, `apps/api`, `apps/web`) |
| `env -u NODE_ENV pnpm test` | PASS (0) | `Test Files 90 passed (90)` / `Tests 2352 passed (2352)` |
| `NODE_ENV=production pnpm test` | PASS (0) | `90 / 2352` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | worker `362.21 kB`, css `8.41 kB` │ gzip 2.60, main `551.86 kB` │ gzip 174.29, `precache 8 entries (901.53 KiB)` |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts` | PASS | **27 files / 142 tests** (expected 142) |
| `node --test --test-concurrency=1 tests/f0[1-7]/*.test.mjs` (per dir) | PASS | 78 / 38 / 76 / 122 / 89 / 56 / 56 = **515**, zero `not ok` |
| `node --test --test-concurrency=1 tests/phase-0{2,3,5,6}/f*/*.test.mjs` (per dir) | PASS | 269 / 207 / 148 / 57 = **681**, zero `not ok` |
| phase-02/03/04/05/06 runners (isolated) | PASS | 47/2372, 44/742, **48/1100**, 29/553, 27/142 |

### 2.2 Fresh clone @ HEAD `91ad39b` (pristine — no re-pins)

| Command | Result | Evidence excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS (0) | `Done in 4.4s using pnpm v10.18.0` |
| `pnpm lint` | PASS (0) | no findings |
| `pnpm typecheck` | PASS (0) | **8** `Done` |
| `env -u NODE_ENV pnpm test` | PASS (0) | `90 / 2352` |
| `NODE_ENV=production pnpm test` | PASS (0) | `90 / 2352` |
| `pnpm format:check` | PASS (0) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS (0) | **identical** to §2.1, same content hashes (`parse.worker-BP9TrwTQ.js`, `index-CmnpzTuw.js`, `index-B0O6iQo_.css`) |
| `tests/f0[1-7]` guards | **4 RED assertions** | f01 78/78, f02 38/38, **f03 72/76**, **f04 120/122**, **f05 88/89**, **f06 55/56**, f07 56/56 |
| `tests/phase-02…06` guards | **15 RED assertions** | **p2 f01 34/35**, **p2 f10 35/36**, phase-03 207/207, **p5 f01 34/36**, **p5 f02 69/73**, **p5 f03 38/39**, **p6 f01 10/11**, p6 f02 19/19, **p6 f03 11/12**, p6 f04 15/15 |
| phase-02/03/05/06 runners | PASS | 47/2372, 44/742, 29/553, 27/142 |
| phase-04 runner | **RED 1 test** | `48 files, 1 failed \| 1099 passed (1100)` — `FAIL f01-planner-skeleton-and-workspace-links/f01-guard-bite.test.ts > baselines are green in the unmutated copy` → `apps/web/package.json: @coach/shared is outside the allowlist` (i.e. the `B-06-03` pin, `D-06-R-03`) |

**Total red at pristine HEAD: 19 `not ok` guard assertions in 12 files + 1 Phase-04 Vitest baseline test.**

### 2.3 Fresh clone + the QA re-pin diff applied (12 test files; labelled, test-only)

| Command | Result | Evidence excerpt |
|---|---|---|
| `tests/f0[1-7]` guards | PASS | 78 / 38 / 76 / 122 / 89 / 56 / 56 = **515**, zero `not ok` |
| `tests/phase-0{2,3,5,6}` guards | PASS | 269 / 207 / 148 / 57 = **681**, zero `not ok` |
| phase-02…06 runners (isolated) | PASS | 2372 / 742 / **1100** / 553 / **142** — the Phase 04 baseline red is closed by the `B-06-03` re-pin |
| `pnpm test` × 4 `NODE_ENV` | PASS ×4 | `90 / 2352` under `unset`, `development`, `test`, `production` |
| `pnpm lint` / `pnpm typecheck` / `pnpm format:check` | PASS | 0 / **8** `Done` / 0 |
| `pnpm build` | PASS (0) | identical sizes and hashes to §2.1/§2.2 |
| `pnpm test:e2e` | PASS (0) | Phase 9 placeholder line, no tests run |

## 3. Per-Suite Totals (working tree = post-re-pin)

| Layer | Expected | Actual | Status |
|---|---|---|---|
| Root Vitest projects (`pnpm test`) | 90 files / 2352 | 90 / 2352 ×4 `NODE_ENV` (clone), ×2 (working tree) | PASS |
| `tests/f01` guards | 78 | 78 | PASS, zero `not ok` |
| `tests/f02` guards | 38 | 38 | PASS |
| `tests/f03` guards | 76 | 76 | PASS |
| `tests/f04` guards | 122 | 122 | PASS |
| `tests/f05` guards | 89 | 89 | PASS |
| `tests/f06` guards | 56 | 56 | PASS |
| `tests/f07` guards | 56 | 56 | PASS |
| Phase 02 `node --test` | 269 | 269 | PASS |
| Phase 03 `node --test` | 207 | 207 | PASS |
| Phase 05 `node --test` | 148 | 148 | PASS |
| Phase 06 `node --test` (QA guards) | 57 | 57 | PASS |
| Phase 02 runner (isolated) | 47 / 2372 | 47 / 2372 | PASS |
| Phase 03 runner (isolated) | 44 / 742 | 44 / 742 | PASS |
| Phase 04 runner (isolated) | 48 / 1100 | 48 / 1100 (3 isolated runs; 1 load-flake — `D-06-R-04`) | PASS with note |
| Phase 05 runner (isolated) | 29 / 553 | 29 / 553 | PASS |
| Phase 06 runner (isolated) | 27 / 142 | 27 / 142 (working tree + clone + clone+re-pin) | PASS |
| `packages/*` + `apps/*` projects | — | covered by the root `pnpm test` matrix | PASS |

Guard total across all families: **515 + 681 = 1196 `node --test` assertions, zero `not ok`.**

## 4. Phase 6 Acceptance Criteria

| # | Criterion (source) | Test / command | Result | Evidence |
|---|---|---|---|---|
| 1 | Manual form captures date/time, distance, duration, avg HR, RPE 1–10, pain flag, notes (v2 Phase 7) | `f04-manual-entry`, `f04-manual-save` | PASS | draft `distanceM 10500`, `movingTimeS 2730`, zone-correct `startTime 2026-12-05T07:05:00.000Z`; note 200 accepted / 201 **refused, not truncated**; one stored record `source 'manual'`, `fileSha256 null`, `laps []` |
| 2 | `.fit`/`.gpx`/`.tcx` accepted, max 10 MB, parsed in a Worker | `f02-fit/gpx/tcx`, `f03-worker-client`, `f03-worker-adapter`, `f03-import-panel`; `pnpm build` | PASS | all three formats parse; `10 MiB + 1` refused with `parseFile` calls **0**, exactly `10 MiB` → one call of `10485760` bytes; worker posted once, replied once, terminated; emitted `dist/assets/parse.worker-BP9TrwTQ.js` **362.21 kB** |
| 3 | Each valid fixture within **1 %** of expected distance and time | `f02-fit/gpx/tcx` AC-F02-1 | PASS | "distance and moving time are within 1 % of the expected values" per format (band never widened) |
| 4 | Corrupt file shows a clear error | `f02-corrupt-and-errors`, `f03-import-panel` | PASS | truncated FIT, wrong/missing trailing CRC, malformed GPX+TCX, `<!DOCTYPE`/`<!ENTITY` case-insensitive refusal, `no-records`; only `ImportError` escapes, message ≤ 200 chars, never echoes the file name/content; panel stays usable with `Start over` |
| 5 | Extracted start time, distance, moving time, avg/max HR, cadence, elevation, laps or 1 km splits | `f02-*` AC-F02-2/8 + bounds | PASS | per-format field assertions; device laps win, 1 km auto-splits incl. final partial, `500`/`501` lap boundary, `laps []` + `splitSource 'none'` when impossible; bounds 0/500 000/500 001 m, HR 250/300, elev 10 000/10 001 |
| 6 | Preview is editable, then saved | `f03-preview-form`, `f03-import-panel` | PASS | edited preview → saved record deep-equal (`{25 fields}`); `localDate` re-derived from the edited start time; stored distance equals the displayed km (≤ 5 m pin, `B-06-10`) |
| 7 | Duplicate detection by SHA-256 plus (start time, distance) similarity | `f01-duplicates`, `f01-activity-store`, `f03-import-panel` | PASS | `sha256Hex` matches `node:crypto` (incl. a 1 MiB vector); same file twice → one activity; padded re-export (different digest) refused by ±300 s / 5 %; zero writes on refusal |
| 8 | Match to the planned session on the same local date; `>= 70 %` done, `30–70 %` partial | `f04-match-thresholds`, `f04-plan-page` | PASS | 7 000/10 000 `done`, 6 999 `partial`, 3 000 `partial`, 2 999 `missed`; `17:30Z` → `2026-12-23` Jakarta vs `2026-12-22` UTC with the matching session; same-day activities sum; explicit link wins, no double count |
| 9 | Past planned runs with no activity marked `missed` on app open | `f04-match-thresholds` AC-F04-7, `f04-plan-page` | PASS | past `missed`, today/future `pending`, strength always `pending`; derived on read — **only** `activities` written, no status persisted |
| 10 | Backfill: activities dated before the app existed allowed and matched afterwards | `f04-match-backfill`, `f01-activity-record` | PASS | 2020 date accepted; `missed → done` flip on the next read with no migration step; +6 min future start refused |
| 11 | No Strava, no network, no new server surface | source scans + `git diff 08e5861..91ad39b` | PASS | **no** `strava` in any Phase 06 source (only the pre-existing Phase 2 enum in `packages/shared/src/domain/activity.ts:50`); `source: 'strava'`/`stravaId` rejected by the draft schema; one `fetch(` site in the whole web app (`apps/api` health client); zero external-origin URLs; `apps/api`, `packages/{shared,planner,fitness,coach-engine,agent}`, `db`, `templates`, `scripts` **unchanged** (0 lines) |
| 12 | 375 px usable, offline (no fixed width, 44 px targets) | `f03` viewport/tap-target pins, `f04` form pins | PASS | every control labelled and ≥ 44 px in idle/busy/error/saved; fluid classes, no fixed width > 320 px, no overflow masking; precache carries index + JS + CSS, no `/api/` URL |
| 13 | Untrusted file/text handling (XSS, control chars, truncation) | `f02-*` AC-F02-7, `f01-activity-record`, `f04-match-summary` | PASS | script payload in metadata stays data and never reaches a message; NUL/C0/C1 stripped by the shared schema, markup kept as text with zero injected nodes; no `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`new Function` in any Phase 06 module |
| 14 | Privacy: no health data logged or sent | `grep -rn 'console\.' apps/web/src` (excl. tests) → **0 hits**; network scan → 1 same-origin health `fetch` | PASS | no logger, no request body, no telemetry; storage writes only to `activities` (laps stay embedded, `laps` collection never written) |

## 5. Bundle baseline re-pin (`N-3`/`N-4`, `DR-76` item 5)

Measured **once** at this regression (working tree, pristine clone and clone+re-pin are byte-identical,
same content hashes):

| Asset | Phase 06 baseline |
|---|---|
| `dist/assets/parse.worker-*.js` | **362.21 kB** |
| `dist/assets/index-*.css` | **8.41 kB** │ gzip 2.60 kB |
| `dist/assets/index-*.js` (main) | **551.86 kB** │ gzip 174.29 kB (Vite >500 kB advisory) |
| precache | **8 entries / 901.53 KiB** |

No test pins a byte count (verified: `grep -rn "362\|551.86\|901.53\|KiB" tests/**` → only the F05 icon
≤ 512 KiB bound), so the re-pin is a recorded baseline, not a test edit. The size-review candidate stays
with `B-01-10`/`B-06-12`; nothing was waived.

## 6. Fresh-Clone Closure List (`B-06-*`)

| Item | Status before | Status at this regression | Evidence |
|---|---|---|---|
| `B-06-01`, `B-06-02` (QA-owned fixture/guard fixes, F01) | CLOSED | **CLOSED — re-verified** | `tests/f01` **78/78**; `tests/phase-06/f01` guards 11/11 incl. the widened WebCrypto detector |
| `B-06-03` stale phase-02 F01 manifest pin | open (binding before the gate) | **CLOSED** | `tests/phase-02/f01-…/f01-workspace-manifest.test.mjs` **35/35** (was 34/35); the knock-on Phase 04 red (`D-06-R-03`) also closed → phase-04 runner **1100/1100** |
| `B-06-04` (F01 commit) | commit AUTHORIZED, clone half open | **CLOSED** | commit `f9db360` present at HEAD; clone at `91ad39b` clean and fully green |
| `B-06-08` (F02 commit) | commit AUTHORIZED | **CLOSED** | commit `d34a271`; clone regression above |
| `B-06-09` (F03 commit) | commit AUTHORIZED | **CLOSED** | commit `2d829d1`; clone regression above |
| `B-06-13` (F04 commit) | commit AUTHORIZED | **CLOSED** | commit `91ad39b`; clone regression above |
| `B-06-12` (copy + bundle observation) | open, phase-end re-pin owed | **CLOSED for Phase 06** | §5 baseline recorded and reproduced identically in three builds |
| `B-06-05` FIT cadence `null` | open, future card | **OPEN — unchanged** | ratified contract, no Phase 6 action |
| `B-06-07` very-short truncation → `unsupported-format` | open, future card | **OPEN — unchanged** | fail-closed, no numbers imported (`f02-corrupt-and-errors` green) |
| `B-06-10` preview ≤ 5 m round-trip | open, later display card | **OPEN — unchanged** | pin still asserted (`record.distanceM === round(shownKm × 1000)`, drift ≤ 5 m) |
| `B-06-11` route composition root + note render | open, **Phase 9** owner | **OPEN — unchanged** | no real-browser e2e in Phase 6 (placeholder, exit 0) |
| `B-06-14` Vitest cap 40/40, no seeded sweep | open, later QA-infra card | **OPEN — unchanged** | cap held; AC-F04-10's ×3 determinism/immutability block is the recorded evidence |
| **new** `B-06-15` (proposed) | — | **OPEN — blocks the gate** | the QA re-pin diff is **uncommitted** (12 test files, §1). Orchestrator must commit it with **explicit paths only, never `git add -A`**, before the Phase 06 gate; no `apps/web/.vite/`, `.openidea/`, `.commandcode/taste/taste.md`, `docs/reports/phase-06/time-log.md` in that commit |
| **new** `B-06-16` (proposed) | — | **OPEN — non-blocking** | QA-infra: the Phase 04 runner keeps the 5 s default (`D-06-R-04`, recurrence of `D-05-R-02`/`B-05-03`); a QA-only `testTimeout` headroom raise is the recorded fix |

## 7. Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-06-R-01 | minor | `DR-76` items 2-3/5, `DR-74` §A/§D | pristine clone @ `91ad39b`: `node --test tests/phase-0{2,5,6}/f*/*.test.mjs` | Expected zero `not ok` in every guard claim. Actual **9 red assertions in 5 files not on the `N-3`/`N-4` list**: `phase-02/f10` 1 (`packages/storage` `exports` key set), `phase-05/f01` 2 (same + "wires nothing from packages/storage" vs the `DR-74` link), `phase-05/f02` 4 (apps/web `@coach/storage` import, `src/storage` file list, apps/web dependency/workspace set), `phase-05/f03` 1, `phase-06/f03` 1 (`<ImportPanel />` regex vs F04's `<ImportPanel onSaved={…} />`). Same offender classes the gates already recorded; the enumeration was incomplete. **Closed in this pass** by exact pins (§1 rows 7-10, 12) — all green |
| D-06-R-02 | minor | `B-06-02` class (QA guard precision); AC-F01-10 | pristine clone: `node --test tests/phase-06/f01-activity-write-path/*.test.mjs` | Expected AC-F01-10 "crypto.subtle has exactly one call site" green. Actual `not ok 7`: the detector also matched `globalThis.crypto.getRandomValues` in `apps/web/src/import/ImportPanel.tsx` (a **non-digest** surface introduced by F03), so the guard has been red since F03. **Closed in this pass** by splitting the digest and `globalThis.crypto` surfaces, both pinned exactly, with new bite controls (stricter than before) → 11/11 |
| D-06-R-03 | minor | `B-06-03`; `DR-76` item 5 | pristine clone: `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` | Expected 48 files / 1100. Actual **1 failed / 1099 passed**: `f01-guard-bite.test.ts > baselines are green in the unmutated copy` fails because the copied baseline includes the stale `tests/phase-02/f01-…/f01-workspace-manifest` pin (`apps/web/package.json: @coach/shared is outside the allowlist`). Second, previously unrecorded consequence of `B-06-03`. **Closed**: clone + the `B-06-03` re-pin → 48/1100 green |
| D-06-R-04 | minor | `D-05-R-02`/`B-05-03` class; `DR-76` item 5 | working tree: `pnpm exec vitest run --config tests/phase-04/vitest.config.ts` while a full guard sweep runs concurrently (4 runs total) | Expected a deterministic 1100. Actual **1 red in 4 runs**: `FAIL f01-package-and-purity.test.ts > typechecks a virtual planner module importing both workspace packages (strict)` → `Error: Test timed out in 5000ms`; the 3 isolated runs are `1100/1100`. Load-sensitive QA test asset with the 5 s default, **not** Phase 6 product code and not reproducible in the serial regression. **Not fixed** (a Phase 04 runner/asset change is outside this pass's authorization) → `B-06-16` |

No blocker and no major defect. No defect was found against Phase 06 production code
(`apps/web/src/import/**`, `apps/web/src/storage/localDb.ts`, `apps/web/src/routes/PlanPage.tsx`,
`packages/storage/package.json`): every acceptance criterion in §4 is **PASS** on independent evidence,
and the only reds at pristine HEAD are QA-owned guard pins (`D-06-R-01…03`, all closed here) plus one
pre-existing load flake (`D-06-R-04`).

## 8. Verdict

**PASS WITH NOTES** — 0 blocker / 0 major / **4 minor** (all QA test assets; three closed in this pass,
one pre-existing load flake reported as measured), **all 14 Phase 6 acceptance criteria PASS**, and every
durable layer green at the re-pinned working tree and at clone+re-pin: root `90 files / 2352 tests` ×4
`NODE_ENV`, typecheck **8** `Done`, lint/format/build 0, **1196 `node --test` assertions with zero
`not ok`**, phase runners `2372 / 742 / 1100 / 553 / 142`.

Notes for the gate:

1. **The QA re-pin diff is uncommitted** (12 `tests/**` files, +348/−48) — `B-06-15` blocks the Phase 06
   gate; commit with explicit paths only.
2. At **committed HEAD `91ad39b` alone** the guard layer is red (19 assertions / 12 files + 1 Phase 04
   test): this is the recorded `N-3`/`N-4` debt plus the 10 assertions the enumeration missed
   (`D-06-R-01/02`), **not** a product regression — §2.2 vs §2.3 isolates the delta.
3. `B-06-03`, `B-06-04`, `B-06-08`, `B-06-09`, `B-06-13`, `B-06-12` are **CLOSED** by this single clone;
   `B-06-05`/`07`/`10`/`11`/`14` stay open as recorded observations.
4. `D-06-R-04`/`B-06-16` keeps the Phase 04 runner's 5 s default on the QA-infra list; it is why this
   regression ran isolated and serial.
5. No acceptance criterion, tolerance, threshold or guardrail was changed or lowered; no `OWNER_APPROVED.md`,
   no merge, no tag, no deploy, no secret command, no production/config/PM document, and no
   `.openidea/`/taste file was touched.
