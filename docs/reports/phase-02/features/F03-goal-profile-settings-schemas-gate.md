# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0** (of max 3) — no defect was raised and the card was not amended
- Evidence checked: dev report (`features/F03-goal-profile-settings-schemas-dev-report.md`),
  QA test report (`features/F03-goal-profile-settings-schemas-test-report.md`, verdict **PASS
  WITH NOTES**, 0 blocker, 0 major, 0 minor), the QA command tables (working tree of branch
  `phase-02-shared-schemas` at `716c708` + uncommitted F03; nine mutation negative controls in
  a throwaway copy outside the repo), and PM read-only spot-checks in the repo:
  `packages/shared/src/domain/{goal,profile,settings}.ts`, `packages/shared/src/index.ts`
  (11 relative re-exports), `tests/f01/workspace-contract.test.mjs` (the recursive exact
  **25**-file `packages/shared/src` pin, `domain/*` listed, file-count floor 19 → 25) and
  `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (the `F03_EXPORTS` block; the
  assertion is still `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS,
  'ULID_LENGTH'].sort())` = **27** symbols)
- Open defects: **none** — 0 blocker, 0 major, 0 minor. Follow-ups: **`B-02-04`** (F03
  uncommitted at gate time → orchestrator commit + QA fresh-clone re-check), **`B-02-05`**
  (later Settings / Phase 21 card may tighten `ai.provider` / `ai.model` and `timezone` —
  QA notes 1-2)
- Next: **F04 — `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, the single
  `strengthTemplateSchema`)** (`docs/reports/phase-02/features/F04-activity-and-strength-schemas.md`)

## Gate Basis

Per `docs/workflow/WORKFLOW.md` §2d, a QA verdict of `PASS WITH NOTES` with no blocker/major
is accepted. QA reports **PASS WITH NOTES**, **0 blocker / 0 major / 0 minor** (defects table:
"No blocker, major or minor defect found. All 9 ACs pass; 9/9 mutation controls killed"), and
every one of `AC-F03-1` … `AC-F03-9` is evidenced by an automated test or a reproduced
command. Dev and QA numbers agree on every figure (`pnpm test` **33 files / 607 tests** ×4
`NODE_ENV`, `packages/shared` **13 files / 406 tests**, `pnpm typecheck` **8** `Done`,
`pnpm build` byte-identical to the pinned baseline, `tests/f01` **75/75**, QA F03 suites
**401** Vitest + **20** `node --test` = **421**, `tests/phase-02` total **919** Vitest across
15 files + **64** `node --test` guards). No acceptance criterion, threshold, tolerance,
guardrail or test was weakened: the only test changes are two QA-owned DR-10/DR-14/DR-24 guard
extensions that each made the pin **stricter**, and the developer edited no file outside the
card's Allowed Files (it stopped and reported the two red point-in-time pins instead of
touching `tests/**` — DR-10 rule 1 / DR-14 item 5, dev Known Gaps 1-2).

| Criterion | Result | Evidence (QA report) |
|---|---|---|
| AC-F03-1 minimal `Goal` parses; `bGoalTimeS` absent or positive int | PASS | card vector `{distance_m:42195, time_s:14400, raceDate:'2027-06-20'}` + envelope parses and deep-equals its input; `bGoalTimeS` absent (`'bGoalTimeS' in data === false`) and `1/14400/15000/604800` accepted; fractional `distance_m` (`21097.5`) and a non-null `deletedAt` accepted; leap-day `2024-02-29`; `bGoalTimeS` `null/0/-1/1.5/604801/'15000'/true` rejected on path `bGoalTimeS` |
| AC-F03-2 `Goal` rejections | PASS | `distance_m` `0/-1/-0.5/200000.01/200001/NaN/+Infinity/'42195'/null` → `distance_m` (bounds 1 and 200000 accepted); `time_s` `0/-1/-3600/1.5/604801/NaN/'14400'/null` → `time_s` (bounds 1 and 604800 accepted); `raceDate` `'2027-06-31'`, `'2027-02-30'`, `'2027-02-29'`, `'2027-13-20'`, `'2027-6-20'`, `'2027-06-20T00:00:00Z'`, `'…+07:00'`, `'20270620'`, `'2027-06-20 '`, `''` → `raceDate`; non-ULID `id` (7 vectors incl. lowercase, 25/27 chars, first char `8`, `I`); `schemaVersion` `2/0/'1'/null`, offset `createdAt`, date-only `updatedAt`, `deletedAt` `'yesterday'/0/false`; each of the five envelope keys removed → own path; extra keys `vdot`/`extra`/`b_goal_time_s`/`race_date` → `unrecognized_keys`; own `__proto__` from `JSON.parse` rejected, `({}).polluted === undefined`; non-object inputs fail without throwing |
| AC-F03-3 Appendix A profile parses; empty `results`; HR/age optional | PASS | Appendix A values (`21097.5 / 8542 / '2026-08-23' / true`, `longestRecentRunKm 12`, `avgWeeklyKm4w 20`, `runsPerWeek 2`, `runDays ['sat','sun']`, `strengthDays ['mon','wed','thu']`, `experienceMonths 7`, `injuryHistory 'none'`) parse unchanged; `results: []` accepted; `restingHr`/`maxHr`/`age` absent; bounds `25/60/5` and `120/250/120` accepted; all three injury values; all 7 weekdays on both lists; 50 results accepted |
| AC-F03-4 `FitnessProfile` rejections | PASS | duplicate weekdays rejected in `runDays` and `strengthDays` on the array's own path; 8-entry lists rejected; non-weekday entries at `runDays.0`; unknown `injuryHistory`; `runsPerWeek` `8/-1/2.5/NaN/'2'/null`; `avgWeeklyKm4w -1/500.1`; `longestRecentRunKm -0.1/200.1`; `experienceMonths -1/1200.1`; `restingHr 24/121/300/60.5/null`; `maxHr 59/251/300/180.5`; `age 4/2/121/30.5/null` — all on their own path; 51 results → `results`; extra keys on the profile (`vdot`, `targetTime_s`) and on a result (`results.0.raceName`, `results.0.id`) rejected at `''` / `results.0`; broken/missing envelope; own `__proto__` rejected; each of the 8 body fields removed → own path |
| AC-F03-5 `RunResult` accept/reject | PASS | Appendix A result parses; `allOut: false` accepted and preserved; `distance_m` and `time_s` bound/type/`NaN`/`Infinity` rejections on their own paths; bounds accepted; `date` local-offset/UTC/impossible/malformed/numeric → `date`; `allOut` missing/non-boolean → `allOut`; unknown keys `note`, `raceName` **and every envelope field** rejected (no envelope on `RunResult`); own `__proto__` rejected |
| AC-F03-6 `UserSettings` vector + rejections | PASS | `{ timezone:'Asia/Jakarta', units:'metric', defaultSessionTimes:{quality:'05:30',long:'05:00',strength:'18:00'}, ai:{enabled:false, monthlyCallBudget:20} }` + envelope parses unchanged; `metric`/`imperial` only; `timezone` `''`/65 chars/non-string → `timezone`, bounds 1 and 64 accepted; `defaultSessionTimes.<field>` `'5:30'`, `'05:3'`, `'24:00'`, `'23:60'`, `'0530'`, `'05:30 '`, `''`, `530` → own nested path, `00:00`/`23:59` accepted; `monthlyCallBudget` `1001/2000/-1/20.5/NaN/'20'/null` → `ai.monthlyCallBudget` (0/20/1000 accepted) and it is **required** (no zod default); `enabled` non-boolean/missing → `ai.enabled`; `provider`/`model` 101 chars → own path; `ai` `null`/scalar/array/missing rejected; extra key at root (`theme`, `llm`), in `defaultSessionTimes` (`easy`), in `ai` (`temperature`) rejected; envelope rejections; own `__proto__`; non-object inputs fail without throwing |
| AC-F03-7 no secret field; `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20` | PASS | runtime: budget `=== 20`; exactly **one** `DEFAULT_*` export and no `*TIMEZONE*` export; exact key sets pinned at all three nesting levels with no key matching `api[-_]?key\|key\|token\|secret\|password\|passwd\|credential\|auth`; source scan (comments stripped): no credential word/identifier/literal, no `console.`/`fetch(`/`XMLHttpRequest`/`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`/fs/`process`/`navigator`, **no `.default(` call in any of the three modules**, `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` literal present, no default timezone constant |
| AC-F03-8 readable errors | PASS | `results.0.distance_m` and `results.1.date` reported as those exact paths; `injuryHistory`, `runDays`, `strengthDays`, `defaultSessionTimes.quality`, `ai.monthlyCallBudget`, `timezone`, `units`, `distance_m`, `time_s`, `raceDate`, `id` each on their own path with a non-empty trimmed message; multi-field failures report **every** failing path; unknown keys pinned as parent path + key in `issue.keys` + key in `issue.message` (probe output recorded) |
| AC-F03-9 barrel exports; root commands | PASS | all 6 runtime symbols reachable and `===` the module bindings, 12 F01 exports still reachable, `DEFAULT_AI_MONTHLY_CALL_BUDGET === 20` through the barrel, parse/reject behaviour identical through the barrel, every record schema shares the exact F01 `recordBaseShape` field schemas (`toBe`), per-module export sets pinned (`goal` 1, `profile` 3, `settings` 2); barrel exact surface **27** symbols; `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`), `pnpm test` **33 files / 607 tests** ×4 `NODE_ENV`, `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline |

PM spot-checks in the repo (read-only): `packages/shared/src/index.ts` is 11 pure relative
re-exports (`date/*`, `domain/*`, `primitives`, `records`, `text`, `units/*`, `ulid`);
`domain/goal.ts` and `domain/settings.ts` are `z.strictObject` at every level, spread
`recordBaseShape`, import only `zod` + relative F01 modules, and carry no `.default()`, no
credential word and no I/O; `domain/settings.ts` exports exactly `userSettingsSchema`,
`UserSettings` and `DEFAULT_AI_MONTHLY_CALL_BUDGET = 20` (the two nested block schemas stay
module-private, as the card's Interface Contract implies).

QA's nine mutation negative controls (throwaway copy outside the repo, repo untouched) all
killed: `MAX_DISTANCE_M` 200000 → 400000 (2 failed); drop the duplicate-weekday `.refine`
(9); drop `.int()` on `goal.time_s` (3); drop the 50-result `.max()` (1); add
`apiKey: z.string().optional()` to `UserSettings` (1 runtime + 2 source-scan); `aiSettingsSchema`
`strictObject` → `object` (3 + 1 scan); `DEFAULT_AI_MONTHLY_CALL_BUDGET` 20 → 30 (2 + 1 scan);
drop `timezone` `.min(1)` (2); make `bGoalTimeS` required (13). Baseline restored → 401/401.

## QA Guard Adaptations Confirmed in Writing (DR-10 / DR-14 items 2-3 / DR-24 — scoping-only)

Both edits are QA-owned, inside the terms PM fixed in **DR-14** item 3 and **DR-24 A** ("adding
files under `packages/shared/src` or barrel exports invalidates those two pins — QA extends
them again with the same 'exact set, made stricter' pattern"), and both are pre-authorized in
the F03 card's "QA-owned only" section. PM confirms them as **scoping-only, no weakening** —
recorded as **DR-25**:

1. `tests/f01/workspace-contract.test.mjs` — the `packages/shared` `src` pin is a recursive,
   **exact** set again, now **25** files (`domain` added as a top-level entry; the six
   `domain/{goal,profile,settings}{,.test}.ts` listed); the "no cross-package / node builtin
   import" floor follows the set (19 → 25). Any extra, renamed or missing file still fails.
2. `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — a `F03_EXPORTS` block (the 6
   runtime symbols of REQ-F03-8) joins the exact runtime-surface comparison; the assertion
   remains `toEqual([...CONTRACTED_EXPORTS, ...F02_EXPORTS, ...F03_EXPORTS, 'ULID_LENGTH'].sort())`
   = 27 symbols, so any export outside the list still fails. The four F03 types are erased at
   runtime, like `Weekday` in F01.

Net: `tests/f01` **75/75** (×3, unchanged count) and `tests/phase-02/f01` 33/33; the full
`tests/phase-02` Vitest suite **919/919** ×3 (was 517 pass / 1 fail before QA completed the
two extensions — see dev Known Gaps 1-2). No assertion was deleted, skipped, focused or
loosened, and QA verified both pins **red** against the pre-adaptation file versions in a
throwaway copy outside the repo. **No rework loop.**

## PM Rulings on the Six QA Notes (no code change, no rework)

1. **`ai.provider` / `ai.model` accept `''` and control characters** (Note 1, dev Known Gap 4)
   — **accept as-is; backlog `B-02-05`.** REQ-F03-4 asks for `string ≤ 100` with no minimum
   and the card's coverage note says these three schemas have no free-text field, so the
   current behaviour is the literal contract. QA correctly did **not** pin the empty string as
   a permanent guarantee. The tightening (`safeTextSchema`-style stripping + a minimum length)
   belongs to the card that actually renders/transmits the value — a Settings UI card or the
   Phase 21 AI-provider card — with its own contract and acceptance criteria.
2. **`timezone` is a bounded string only** (Note 2, dev Assumption 5) — **accept as-is;
   backlog `B-02-05`.** The card and DR-18 put IANA validity on `toLocalDate` (F02 throws
   `RangeError`), so schema-level string bounds are the contract. The Phase 9 onboarding card
   must trim/validate before storing; recorded so that card cannot claim surprise.
3. **Explicit `undefined` for optional fields** (Note 3) — **accept as-is, no backlog.** This
   is the DR-17 rule ("optional per spec → `.optional()`") and zod's standard behaviour;
   `JSON.stringify` drops such keys, so no storage or sync consequence. A Phase 5 storage card
   that wants `undefined`-free objects must say so in its own contract.
4. **`-0`** (Note 4) — **accept as-is, no backlog.** `-0` is rejected where 0 is out of range
   and accepted where `>= 0`; JSON normalises it to `0` on round-trip. No action.
5. **Unknown-key issue shape (parent path + `issue.keys` + `issue.message`)** (Note 5, dev
   Assumption 1) — **accept as-is; recorded as a convention in DR-25 B.** This is zod 4.6.7's
   standard `unrecognized_keys` behaviour and matches the F01 precedent. QA's pin (parent path
   **and** key in `keys` **and** key in `message`) is stricter than a path string, so it is
   the pattern later Phase 2 QA suites should reuse: **do not** assert an unknown key's own
   path in a strict-object test; assert the parent path plus the key name. The developer's
   first-draft assertion was corrected **upward** to this stronger form (test-harness note in
   the dev report) — no assertion was lowered.
6. **Types erased at runtime** (Note 6) — **accept as-is, no backlog.** `Goal`, `RunResult`,
   `FitnessProfile`, `UserSettings` are `z.infer` aliases; the parsed-data shape is pinned at
   runtime, the `export type X = z.infer<…>` declarations are pinned by the source scan, and
   `pnpm typecheck` (**8** `Done`) covers assignability. The exhaustive per-module export-set
   pins (`goal` 1, `profile` 3, `settings` 2) mean no helper leaked into the public surface.

## Records

- **`B-02-04` — OPEN (new):** F03 is **uncommitted at gate time** (QA environment: branch
  `phase-02-shared-schemas` at `716c708` + uncommitted F03 working tree), so all F03 evidence
  is working-tree evidence (same class as `B-01-02`/`B-01-11`/`B-01-12`/`B-01-16`/`B-01-17`/
  `B-02-02`/`B-02-03`). **Commit is AUTHORIZED** (`phase-02: goal, fitness profile and user
  settings schemas [F03]`, explicit paths only — never `git add -A`, so `apps/web/.vite/` and
  `.openidea/` cannot be swept in). Then QA re-runs from a fresh `git clone` at that commit:
  expect `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8**
  `Done`), `pnpm test` **33 files / 607 tests** with `NODE_ENV` unset, `development`, `test`,
  `production`, `pnpm format:check` 0, `pnpm build` 0 (`dist/index.html` 0.57 kB, CSS 7.22 kB,
  JS 348.14 kB │ gzip 108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB),
  `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` 120/120,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56 (510), and the Phase 02 suites
  **919** Vitest (f01 206 + f02 312 + f03 401) + **64** `node --test`. **Must close before the
  Phase 02 gate.** If F01/F02 are still uncommitted (`B-02-02`/`B-02-03`), one commit may cover
  several of them as long as it uses explicit paths only and the fresh-clone re-check verifies
  the combined numbers.
- **`B-02-05` — OPEN (new, non-blocking):** the two "later card may tighten" items from QA
  notes 1-2 — `ai.provider` / `ai.model` accept the empty string and pass control characters
  through, and `UserSettings.timezone` is a bounded string with no IANA validation. Both are
  the literal F03/DR-18 contract. The Settings UI card (Phase 9) and the AI-provider card
  (Phase 21) must decide the tightening in their own cards. No Phase 2 action.
- **`B-02-02` / `B-02-03`** — unchanged, still required before the Phase 02 gate unless the
  orchestrator has already committed F01/F02.
- **`B-01-01` / `B-02-01`** — closed at the F01 gate, not reopened. Standing gate checks passed
  again here: **8** `Done` lines; four-environment `pnpm test`.
- **DR-25** (new, in `docs/reports/decisions.md`) — F03 QA guard extensions confirmed in
  writing (the two items above), the strict-object unknown-key assertion convention, and the
  ruling that `provider`/`model`/`timezone` tightening is deferred to the cards that render or
  transmit those values.
- **Card amendment (PM-owned, no scope change):** the F04 card's "QA-owned only" line did not
  name the two guards F04 will invalidate (`packages/shared/src` will go 25 → **29** files and
  the barrel **27** → **34** symbols). Named now, with the expected numbers, so F04 QA does not
  have to rediscover them (`D-01-F06-1` class prevention).

## Regression State After This Gate

- `tests/f01` **75/75** (×3), `tests/phase-02` Vitest **919/919** across 15 files (×3
  identical: 3.08s / 3.30s / 2.58s; f01 206 + f02 312 + f03 401), `tests/phase-02` `node --test`
  guards **64/64** (f01-source-scan 10, f01-vite-ignore-config 14, f01-workspace-manifest 9,
  f02-source-scan 8, f02-timezone-sweep 3, f03-source-scan 20).
- Root: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck` 0 (**8** `Done`),
  `pnpm test` **33 files / 607 tests** in all four `NODE_ENV` environments (was 30/530 at the
  F02 gate; +3 colocated files, +77 tests), `packages/shared` **13 files / 406 tests**,
  `pnpm format:check` 0, `pnpm build` 0 matching the pinned baseline.
- Phase 01 suites `tests/f02`…`tests/f07` are **not** run at this feature gate — the phase-end
  regression per `WORKFLOW.md` §3 covers them (same scope as at the F01/F02 gates; F03 touches
  no app, config, API or `tests/f02`…`tests/f07` file). No file outside
  `packages/shared/src/**`, `tests/f01/workspace-contract.test.mjs`, `tests/phase-02/**` and
  the reports was touched by F03.
- `apps/api`, `apps/web`, root `package.json`, root `vitest.config.ts`, `pnpm-lock.yaml`,
  `scripts/**`, `db/**` untouched — no network, no UI, no storage, no dependency, no secret in
  this feature. Purity holds under the QA source scan (no clock, no unseeded randomness, no
  I/O, no `console.`, no host-timezone read); `units/barrel.test.ts` was **not** edited (card
  barrel note honoured — F03's barrel assertions live in the QA suite).

No escalation: no behavior-changing spec contradiction arose in F03. The owner-awareness items
in `plan.md` §"Owner Decisions Needed" (DR-18 defaults incl. the required
`AgentOutput.schemaVersion`, DR-20, DR-22) are unchanged and non-blocking.
