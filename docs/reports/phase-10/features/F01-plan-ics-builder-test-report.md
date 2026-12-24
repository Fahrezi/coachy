# F01 Plan ICS Builder — Test Report

- **Branch:** `phase-10-ics`
- **Feature:** F01 — RFC 5545 `.ics` builder (`buildPlanIcs`) in `packages/planner`
- **Scope:** QA-owned `tests/**` and this report only. No production, config, manifest, lockfile or PM doc edited; no assertion lowered, skipped or widened; no mutation testing, git write or deploy.
- **Verdict:** **PASS — 0 production defects.** F01 acceptance is green (49/49 ×2), F01 node guards are green (79/79 ×2 and 23/23 ×2), and the root command matrix is green. **2 out-of-scope guard pins remain red** and are reported below as unauthorized for this card (PM pre-authorization needed at the phase-end cross-phase pass).

## QA test/fixture bugs fixed (QA-owned, no tolerance weakened)

- `tests/phase-10/f01-ics-builder/f01-fixtures.ts`: `sid()` prefix was 23 chars, producing 27-char ids that failed the 26-char ULID pin; corrected to a 26-char ULID. `weekLineFor()` now expects the session's `plannedDistanceM` in km (the card sources only the phase from `plan.weeks`); `targetLines()` expects one line per target incl. `label: no target pace` for null pace (dev-reported assumption, `formatPace` needs a number).
- `f01-times.acceptance.test.ts`: `durationSecondsOf` subtracted epoch-ms and compared to seconds; divided by 1 000.
- `f01-parse-structure.acceptance.test.ts`: PRODID expectation was missing the leading `-//`; corrected to `-//Running Coach//Plan Export 1.0//EN`.
- `f01-description.acceptance.test.ts` / `f01-framing.acceptance.test.ts`: expected DESCRIPTION week-line distances updated to session distances (8.0 / 14.0 / 0.0 / 10.0 / 5.0 km) and the null-pace assertion tightened to `none: no target pace` with no fabricated numeric pace.
- `f01-deps-pins.test.mjs`: lockfile importer parser only matched multi-line blocks; now also handles pnpm's inline empty blocks (`packages/agent: {}`, `packages/fitness: {}`).

## Pre-authorized pin re-pins applied (exact / additive)

- `tests/f01/lib.mjs`: `DR06_ROOT_DEV` gains `'ical.js'` (2.x, root test-only) — DR-121 D / DR-123 C.
- `tests/f01/workspace-contract.test.mjs`: planner `src` exact set 17 → 19 (`ics.ts`, `ics.test.ts`).
- `tests/phase-04/f01-planner-skeleton-and-workspace-links/`:
  - `f01-package-and-purity.test.ts`: `SRC_FILES` 17 → 19, `PRODUCTION_MODULES` 8 → 9, `COLOCATED_TEST_FILES` 9 → 10; root `package.json` removed from the clean-vs-HEAD path list (F01-allowed devDependency file, pinned by `tests/f01` + `f01-deps-pins`).
  - `f01-barrel.test.ts`: exact runtime surface 9 → 10 (`buildPlanIcs`).
- DR-55 blanket: `f02/f03/f04/f06` barrel pins 9 → 10; `f02/f03/f04/f06` `src` sets 17 → 19; `f03-purity`, `f04-determinism-purity`, `f06-determinism-purity` production/colocated splits updated; `f02/f03-scope-boundary` allowlists add only the F01 allowed files (`ics.ts`, `ics.test.ts`, `package.json`, `pnpm-lock.yaml`); `f05-scope-seam` file count 17 → 19.
- `tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs`: not touched — it does not enumerate root devDependencies; 7/7 pass unchanged.

## Unauthorized pin breaks (reported, not edited)

1. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs:146` — its local `rootAllow` array lacks `ical.js`, so `package.json: ical.js is outside the allowlist` fails (1 test). This also makes the pre-authorized `tests/phase-04/f01.../f01-guard-bite.test.ts` baseline fail (`phase02.status` 1, expected 0). `tests/phase-02/**` is explicitly **not pre-authorized** (F01 card Allowed Files; DR-123 C), so QA did not edit it.
2. `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts:307` — exact planner barrel array still pins 9 names; F01 adds `buildPlanIcs` (10). `f07` is outside the DR-123 C `f02…f06` blanket, so QA did not edit it.

## Production defects

- **None.** `packages/planner/src/ics.ts` matches the F01 card and DR-120…123 on container/events, UID stability, DTSTAMP/SEQUENCE, times/durations, alarms, VTIMEZONE, framing/escaping, fail-closed `RangeError`s, purity and barrel surface (49/49 acceptance tests, incl. ical.js parsing).
- Owner-overridable contract readings accepted as implemented and recorded in the dev report: DESCRIPTION line 1 distance is the session's `plannedDistanceM` (one decimal; strength `0.0 km`), and a null-pace target renders as `<label>: no target pace`.

## Evidence

| Command | Result |
|---|---|
| `pnpm vitest run --config tests/phase-10/vitest.config.ts` (run 1, run 2) | **10 files, 49/49 tests pass** each run (exit 0) |
| `node --test tests/f01/*.test.mjs` (run 1, run 2) | **79/79 tests pass** each run, 0 fail (exit 0) |
| `node --test --test-concurrency=1 tests/phase-10/f01-ics-builder/*.test.mjs` (run 1, run 2) | **23/23 tests pass** each run, 0 fail (exit 0) |
| `pnpm vitest run --config tests/phase-04/vitest.config.ts` | 48 files, **1100 passed, 2 failed** — both failures are the unauthorized pins above |
| `node --test --test-concurrency=1 tests/phase-09/f01-app-foundation/f01-workspace-deps-pins.test.mjs` | 7/7 pass |
| `node --test tests/f04/dependency-contract.test.mjs tests/phase-06/f01-activity-write-path/f01-manifest-and-lockfile.test.mjs` | 16/16 pass |
| `pnpm install --frozen-lockfile` | `Lockfile is up to date … Already up to date` (exit 0) |
| `pnpm lint` | exit 0, no errors |
| `pnpm typecheck` | **8 projects `Done`** (agent, api, fitness, shared, storage, coach-engine, planner, web) (exit 0) |
| `env -u NODE_ENV pnpm test` | **169 files, 3000/3000 tests pass** (exit 0) |
| `NODE_ENV=production pnpm test` | **169 files, 3000/3000 tests pass** (exit 0) |
| `pnpm format:check` | `All matched files use Prettier code style!` (exit 0) |
| `pnpm build` | `apps/web` built; `index-DCvnZQ-g.js` 939.16 kB, CSS 11.98 kB, PWA precache 8 entries, `dist/sw.js` (exit 0) |

## Notes

- No new backlog item; the two red guard pins above are the only follow-up and need PM pre-authorization (they are outside this card's QA-owned list).
- No Playwright, no cross-timezone matrix, no fresh clone (DR-123 A); F01 caps respected: 49 Vitest tests ≤ 50, 3 node guard files ≤ 15.
