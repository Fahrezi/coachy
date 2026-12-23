# F01 Test Report

## Scope

F01 — coach-engine foundation, adjustment pipeline, guardrails
(`docs/reports/phase-08/features/F01-engine-foundation-adjustment-pipeline.md`,
REQ-F01-1..12, AC-F01-1..11, DR-95..99). QA verified the delivered tree on branch
`phase-08-engine` and wrote only QA-owned tests under `tests/phase-08/f01-engine-foundation/**`,
`tests/phase-08/vitest.config.ts`, the pre-authorized pin updates, and this report.
**No production, root config, PM or dev-owned file was edited by QA**; `pnpm install`,
`git` writes, deploys and secrets were not used, and `.openidea/` / `.commandcode/taste/`
were untouched.

## Environment

- Node 22.19.0, pnpm 10.18.0, fixed injected `now` (`2026-12-07T08:00:00.000Z`), synthetic
  fixtures only; no network, no clock, no unseeded randomness.
- `pnpm install --frozen-lockfile` → `Lockfile is up to date, resolution step is skipped` /
  `Already up to date`.
- Caps: **50/50 Vitest acceptance tests** (5 files), **1/15 `node --test` guard files**
  (11 tests), **no mutation testing**, no timezone matrix, no fresh clone (phase-end items).

## QA-added acceptance tests (`tests/phase-08/f01-engine-foundation/**`)

| File | Tests | Coverage |
|---|---:|---|
| `f01-pipeline.acceptance.test.ts` | 10 | propose normalization/fail-closed/no truncation/non-mutation; validate determinism; all 12 types apply + undo; `AdjustmentValidationError` name + violations; past freeze + week recompute; exact field-ordered diff; detached undo |
| `f01-guardrails.acceptance.test.ts` | 18 | `weekly_limit` + 7-day boundary + red exception; `volume_increase` 0.11 km floor + template override; `intensity_after_pain` (red, pain alert, 7-day boundary, faster pace); `race_date_moved`; `past_session` / `target_outside_window` at now and +14; `pace_too_fast`; strength peak/taper, 10-day pre-race, progression limit, plate rounding, sets 1–4, reduce 5–10% / −1 set |
| `f01-adjustment-types.acceptance.test.ts` | 14 | `reduce_volume` 5–30; `adjust_pace` slower-only 5/20 + default 2-week span; `swap_quality_for_easy`/reject non-quality; `swap_days`/past reject; `add_rest_day`/no-empty-week; `repeat_week` deterministic 26-char ULIDs; `extend_recovery` 0.7 + template factor; strength prescriptions empty diff; `strength_move_earlier` date/day/diff/past reject |
| `f01-determinism-dates.acceptance.test.ts` | 5 | invalid `now` / week / session / goal date `RangeError` naming argument + value; written-offset local date (no host TZ); repeated-call deep equality and non-mutation across all 12 types |
| `f01-config-contract.acceptance.test.ts` | 3 | recursive `ENGINE_CONFIG` deep freeze; `review` identity + derived aliases; all DR-97 thresholds/defaults and expected RPE |
| `f01-source-pins.test.mjs` (`node --test`) | 11 | manifest + lockfile importer exact links; relative barrel / 6 runtime exports / type-only complete; PACKAGE_NAME retired; shared enum exact 12 (+ four unchanged), no new symbol/file (51 shared files); production purity (no node/zod/external, clock, randomness, I/O, DOM, network, logging, `any`) and REVIEW_CONFIG reuse |

`f01-fixtures.ts` holds the shared synthetic plan/context/drafts (not a test file).

## Pre-authorized pins applied (DR-96 / DR-98 / DR-99 B)

All are exact/stricter, no assertion deleted/lowered/skipped.

| File | Before → After |
|---|---|
| `tests/f01/workspace-contract.test.mjs` | Placeholder loop covered `['coach-engine','agent']` → only `['agent']`; added `packages/coach-engine — positive pinning (Phase 08 F01)` block (manifest exact two workspace links + `exports` + no dev/peer/optional, exact tsconfig, relative barrel/no default/no import/no `PACKAGE_NAME`/type-only types, `index.test.ts`, exact 11-file flat `src` set, exact per-file import allowlist); added local `PACKAGE_DEPENDENCY_ALLOWLIST` with `coach-engine: ['@coach/shared','@coach/fitness']` used by the three existing dependency/lockfile checks. **`tests/f01/lib.mjs` byte-identical** (not pre-authorized; local map instead). Guard 58 → 59 tests (5 placeholder tests retired, 6 positive tests added), 59/59. |
| `tests/f04/dependency-contract.test.mjs` | `PACKAGE_IMPORTER_DEPS` gains `'packages/coach-engine': ['@coach/shared','@coach/fitness']`; added dedicated exact lockfile arm (only `dependencies`, exactly the two names, `specifier: workspace:*`, `version: link:../fitness` / `link:../shared`, no dev/optional). All other arms byte-identical; 9/9. |
| `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` | `DEPENDENCY_FREE_PACKAGES` `['agent','coach-engine','fitness']` → `['agent','fitness']`; added `COACH_ENGINE_DEPS`; manifest allowlist adds coach-engine; added positive manifest arm (two workspace links, exports, no dev/peer/optional) and lockfile importer arm (two `link:` entries, no dev); agent/fitness arms byte-identical. 11 → 13 tests, 13/13. |
| `tests/phase-02/f06-.../f06-fixtures.ts` | `ADJUSTMENT_TYPES` four → twelve in schema order (old four first); `REVIEW_ADJUSTMENT_TYPES` (7 now-valid ids) renamed/replaced by `UNKNOWN_ADJUSTMENT_TYPES` (7 genuinely unknown ids: `unknown_type`, `strength_pause`, `adjust_pace_slower`, `keep`, `recovery`, `not_an_adjustment`, `unknown_adjustment`). `SPEC_SNAPSHOT` and all bounds unchanged. |
| `tests/phase-02/f06-.../advice-adjustment.acceptance.test.ts` | Enum arm accepts all 12; “rejects Review types” arm now rejects the 7 unknown ids (same length/assertions); titles updated four → twelve. |
| `tests/phase-02/f06-.../agent-output.acceptance.test.ts` | Unknown-id loops use `UNKNOWN_ADJUSTMENT_TYPES`; accepted-type arm four → twelve via `ADJUSTMENT_TYPES`; `strength_hold` must-fail vector → `unknown_type`; rejection-path `extend_recovery` → `unknown_type`. No other assertion changed. |
| `tests/phase-02/f06-.../agent-snapshot.acceptance.test.ts` | Allowlist rejection `strength_hold` → `unknown_type`; rejected list `swap_quality_for_easy/extend_recovery/strength_reduce` → `unknown_type/strength_pause/adjust_pace_slower` (+ `REPEAT_WEEK` kept); bad proposal `strength_hold` → `unknown_type`. `agentSchema.limits.max(4)` untouched. |
| `tests/phase-02/f06-.../barrel.acceptance.test.ts` | `adjustmentTypeSchema.safeParse('strength_hold')` false → `'unknown_type'` false. |
| `tests/phase-02/f06-.../f06-property.test.ts` **(DR-99 B + two additional now-valid pick lines)** | `adjustment.type`: `['strength_hold','extend_recovery','swap_quality_for_easy']` → `['unknown_type','strength_pause','adjust_pace_slower']`; `engine.proposedAdjustments.0.type`: `['strength_reduce','extend_recovery']` → `['unknown_type','unknown_adjustment']`; `limits.allowedAdjustmentTypes`: `['strength_hold','swap_quality_for_easy']` → `['unknown_type','strength_pause']`; `proposal.type`: `['strength_add_set','recovery','REPEAT_WEEK']` → `['unknown_adjustment','recovery','REPEAT_WEEK']`. Seed/case counts, families, bounds, `issueAt` paths and determinism byte-identical. The two extra lines were unavoidable: both also named now-valid ids and would fail the seeded sweep after the DR-99 B named lines were fixed. |
| `tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` | `REAL_PACKAGE_DIRS` + `coach-engine`; `PLACEHOLDER_PACKAGE_DIRS` `['coach-engine','agent']` → `['agent']`; real-line regex + coach-engine; summary requires `packages/coach-engine` + rule engine + adjustment pipeline; coach-engine layout line must name rule engine/frozen config/pipeline/guardrails and not placeholder; negative-control mutation anchors updated to current README wording and a coach-engine placeholder bite-control added; baseline fixture untouched. 19/19. |
| `tests/phase-04/f07-readme-phase4-refresh/f07-readme-phase4.test.ts` | Derived inventory hard pin `['agent','coach-engine']` → `['agent']`, summary placeholder count 2 → 1, summary asserts coach-engine real (`packages/coach-engine` … rule-engine); synthetic third-placeholder arm unchanged; 15/15. |

`README.md` itself (dev-owned) was not edited by QA.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 | manifest pins + `pnpm install --frozen-lockfile` + `pnpm typecheck` | PASS | `f01-source-pins.test.mjs` manifest/importer exact; frozen install “Lockfile is up to date”; typecheck 8 `Done` (api, agent, fitness, shared, storage, web, coach-engine, planner) |
| AC-F01-2 | `f01-source-pins.test.mjs` + barrel tests | PASS | barrel sole relative re-exports, 6 runtime names exact, no default/import/`PACKAGE_NAME`; production import allowlist exact (`@coach/shared`/`@coach/fitness`/relative only); no node/zod/external, Date/new Date/Math.random/crypto/fetch/storage/DOM/console/process/`any` |
| AC-F01-3 | `f01-config-contract.acceptance.test.ts` + source pin | PASS | recursive deep freeze; `ENGINE_CONFIG.review === REVIEW_CONFIG` and plate/sets/reduce aliases by identity; all DR-97 defaults + expected RPE verified; config source reuses `REVIEW_CONFIG` |
| AC-F01-4 | `f01-source-pins.test.mjs` + phase-02 f06 suite | PASS | shared enum exact 12 in order (first four unchanged); `adjustment.ts` exports only the 5 existing symbols; shared src count 51; phase-02 f06 132/132 including seeded property |
| AC-F01-5 | `f01-pipeline.acceptance.test.ts` propose tests | PASS | source normalized engine; ok `{ok:true,violations:[]}`; missing ruleId → `missing_rule_id`; malformed/extra key/unknown type → `invalid_adjustment`; nested/201-char/21-key params → `invalid_params`; 401-char reason → `invalid_reason` with length 401 preserved; input/context byte-identical; control chars stripped |
| AC-F01-6 | `f01-guardrails.acceptance.test.ts` | PASS | every guardrail rejects with its stable code and accepts compliant boundaries: `weekly_limit` (7 d exact allowed, 1 ms inside rejected, red exempt); `volume_increase` (22.1 ✓ / 22.2 ✗; template 5% 21.1 ✓ / 21.2 ✗); `intensity_after_pain` (red, pain 12-06, 12-05; older 11-29 ignores; red faster pace); `race_date_moved`; `past_session` at 12-07; `target_outside_window` at 12-22/whole week; `pace_too_fast`; `strength_in_peak_or_taper`; `strength_too_close_to_race` (10 d ✓ / 9 d ✗); `strength_progression_weekly_limit`; `plate_rounding`; sets 1–4 (5/0 reject); reduce 5/10% ✓, 4/11%, 100→85, −2 sets reject |
| AC-F01-7 | `f01-pipeline.acceptance.test.ts` + determinism suite | PASS | all 12 types apply: input plan byte-identical, `previous` deep-equal, new plan/version/updatedAt/id preserved, undo deep-equal + detached; past sessions equal, strength untouched, week 1 recomputed 18.3 km; diff exact `kind` then `targets` order; invalid apply throws `AdjustmentValidationError` with `past_session`, input untouched |
| AC-F01-8 | `f01-adjustment-types.acceptance.test.ts` | PASS | all 12 action semantics verified (reduce 5–30, pace 5–20 slower-only + default 2-week span, swap_quality keeps slot/rewrites kind+targets, swap_days dates+weekdays, add_rest_day remove+recompute/no empty week, repeat_week deterministic 26-char ULIDs/copy dates, extend_recovery 0.7 + 0.5 template, strength empty diff + params carry, move_earlier date/day/diff/past reject); peak/taper and pain rejections in guardrails |
| AC-F01-9 | `f01-determinism-dates.acceptance.test.ts` + `f01-source-pins.test.mjs` | PASS | 6 invalid now forms + invalid week/session/goal dates throw `RangeError` naming argument + value; `2026-12-07T23:00:00-05:00` treats 12-07 as local (12-08 mutable); `2026-12-08T01:00:00+05:00` treats 12-08 local (12-08 past); repeated propose/validate/apply deep-equal, context/plan byte-identical; source scan no clock/randomness |
| AC-F01-10 | README pins `phase-02/f11` + `phase-04/f07` | PASS | 19/19 and 15/15; derived placeholder inventory `['agent']`, summary states 1 placeholder and coach-engine real, layout line real, negative controls bite |
| AC-F01-11 | all pins + lint/format/typecheck | PASS | pre-authorized pin files above all green; no other guard touched; `pnpm lint` exit 0; `pnpm format:check` “All matched files use Prettier code style!”, typecheck 8 Done |

## Extra Checks

- **Root commands:** `pnpm install --frozen-lockfile` PASS · `pnpm lint` exit 0 · `pnpm typecheck`
  8 `Done` · `env -u NODE_ENV pnpm test` 116 files / **2649 passed** · `NODE_ENV=production pnpm test`
  116 files / **2649 passed** · `pnpm format:check` PASS · `pnpm build` `apps/web build: Done`
  (precache 8 entries, 973.70 KiB).
- **Feature/affected runs:** F01 Vitest **2× 50/50** (5 files); F01 source pins **2× 11/11**;
  `tests/f01/workspace-contract` 59/59; `tests/f04/dependency-contract` 9/9;
  phase-02 f01 manifest 13/13; phase-02 f06 suite 132/132 (6 files); phase-02 f11 19/19;
  phase-04 f07 15/15; full phase-02 suite 47 files / 2372 passed; coach-engine colocated 5 files /
  43 passed (dev report said 44 — measurably 4+9+14+14+2 = 43).
- **Security/privacy:** reason/params bounded plain data; control characters stripped; no logging,
  storage, network or DOM in production source; no secrets introduced; README pins keep the single
  negated `.env` sentence and localhost-only URLs.
- **Failure modes:** invalid draft/params/reason/ruleId fail closed with codes and no mutation;
  `applyAdjustment` throws `AdjustmentValidationError` with violations; `undoAdjustment` returns a
  detached deep copy; invalid dates throw `RangeError` naming argument + value.
- **Purity/barrel:** exact 6 runtime exports, all `types.ts` contracts type-only, relative barrel
  only; production imports only the two workspace links + relative modules.
- **No mutation testing** (execution rules).

## Defects / Notes

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No blocker, major or minor defect found.** |

Notes (non-blocking, for PM/F04):

1. **DR-99 A observed resolved in the working tree.** `packages/shared/src/domain/agent.test.ts`
   now has only the four stale four-type assertions re-pinned to `unknown_type` (diff at lines
   478–490, 636–650); QA did not edit it. Root `pnpm test` is 2649/2649 in both environments.
2. **DR-99 B scope note.** The property pin needed **four** bad-id pick lists, not two: besides the
   DR-99 B named `engine.proposedAdjustments.0.type` and `limits.allowedAdjustmentTypes`, the
   `adjustment.type` and `proposal.type` pick lists also contained now-valid ids and would fail the
   seeded sweep. Only those value lists changed; seeds/counts/families/bounds/`issueAt` are
   byte-identical (table above).
3. **`tests/f01/lib.mjs` untouched.** It is not in the pre-authorized file list, so
   `workspace-contract.test.mjs` carries a local `PACKAGE_DEPENDENCY_ALLOWLIST` for the one new
   importer while every other package arm stays unchanged.
4. **Dev report count.** Dev report says 44 colocated coach-engine tests; measured 43 (config 4,
   propose 9, validate 14, apply 14, index 2). No test missing against the card.
5. **`repeat_week` pace/intensity exemption (F04 watch).** `collectPostViolations` skips
   `repeat_week` from the pace/pain target comparison because copied sessions get new ULIDs; this
   matches the dev assumption recorded in the dev report (“copies replicate existing plan targets”).
   Flagged for the F04 property suite to confirm the accepted interpretation (“no accepted
   adjustment breaks the guardrails”) for copied targets/intensity under red/pain.

## Verdict

**PASS**

- 0 defects (0 blocker / 0 major / 0 minor); 5 non-blocking notes.
- Evidence commands: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`,
  `env -u NODE_ENV pnpm test`, `NODE_ENV=production pnpm test`, `pnpm format:check`, `pnpm build`,
  `pnpm vitest run --config tests/phase-08/vitest.config.ts` (2×, 50/50),
  `node --test tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` (2×, 11/11),
  `node --test tests/f01/workspace-contract.test.mjs` (59/59),
  `node --test tests/f04/dependency-contract.test.mjs` (9/9),
  `node --test tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs`
  (13/13), `pnpm vitest run --config tests/phase-02/vitest.config.ts` (47 files, 2372/2372),
  `node --test tests/phase-02/f11-readme-phase2-refresh/f11-readme-phase2.test.mjs` (19/19),
  `pnpm vitest run --config tests/phase-04/vitest.config.ts f07-readme-phase4-refresh/...`
  (15/15), `pnpm vitest run --project packages/coach-engine` (5 files, 43/43).
- F01 rework loop stays 0; gate decision belongs to PM.
