# F09 Gate

- Result: **ACCEPT**
- Rework loop: **0** of max 3 (no rework needed)
- Evidence checked: dev report (`features/F09-review-schemas-dev-report.md`), QA test report
  (`features/F09-review-schemas-test-report.md`, verdict **PASS WITH NOTES**, **0 blocker / 0 major
  / 1 minor `D-01-F09-1`**, **14/14 ACs PASS**), the QA command matrix, the three guard-adaptation
  diffs (PM read the three files), mutation controls, and the root gauntlet
- Open defects: **`D-01-F09-1` (minor, pre-existing F02 guard, not F09 code) — fix AUTHORIZED now,
  QA-only, to be applied in the next QA pass and CLOSED before the F10 gate → backlog `B-02-17`**;
  no blocker, no major, nothing open in F09 code
- Next: **F10 — `packages/storage`: `StorageAdapter` + `mergeRecords`** (card
  `features/F10-storage-adapter-and-merge.md`, already written). **`B-02-16`** (the F09 commit + QA
  fresh-clone re-check) is now **AUTHORIZED** and must close before the Phase 02 gate

## Decision — ACCEPT

1. **Every acceptance criterion passes with automated evidence.** All 14 ACs PASS with QA's own
   fixtures and oracle (`f09-fixtures.ts` re-derives the §2.2 pain table, so a wrong schema cannot
   move both sides together). New F09 evidence: **296/296** Vitest (4 files: 175 + 98 + 6 + 17) ×3 and
   **20/20** `node --test` guards ×3, whole Phase 02 QA Vitest **2291/2291** (43 files; was 1995), 6
   seeded properties at 10,000 cases each.
2. **The two safety-critical rules are pinned and cannot drift.** `painLevel ===
   derivePainLevel(pain)` and the `niggle`/`pain`-needs-entries rule are delegated to F08 (**not**
   re-implemented — the QA source scan proves no second definition) and are killed by mutants
   **M1/M2/M5/M6**; the skipped-session conditional (DR-19) by **M3**; the strength effort rules by
   **M4/M7**. **9 non-equivalent guard/schema mutants / 9 killed**, including three new guard
   mutants (G1/G2/G3) that prove the DR-32 adaptation did **not** weaken the F04 scan.
3. **Scope is exactly the card.** Only `packages/shared/src/review/schemas.ts` (351 lines, six strict
   §5 records), `review/schemas.test.ts` (97 colocated tests) and one barrel line
   (`export * from './review/schemas';`, runtime surface 97 → **103**). No dependency, lockfile,
   config, root script, `tests/**`, spec or PM-owned file touched by the developer.
4. **Purity and privacy hold.** No I/O, network, storage API, `console.`, clock, randomness,
   `crypto`, `node:` import, `any` or TS suppression in the module; no Dexie/IndexedDB anywhere in
   `packages/shared/src`; notes go through `safeTextSchema(200)` (200 accepted / 201 / 500 rejected,
   C0+C1 stripped except `\n`/`\t`, HTML stored byte-identical as plain text).
5. **Root gauntlet green** at the gate: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0,
   `pnpm typecheck` **8** `Done`, `pnpm test` **46 files / 1090 tests** in all four `NODE_ENV`
   values (45/993 → +1 file / +97 tests), `pnpm format:check` 0, `pnpm build` = pinned baseline
   (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, PWA artifacts, precache
   7 entries / 347.71 KiB).

The single defect is a **pre-existing F02 QA guard**, not F09 code, so it cannot send F09 back:
F09's own acceptance evidence is complete and no F09 assertion is red.

## Guard adaptations confirmed in writing (DR-10 / DR-31 D / DR-32)

PM read all three files. Measured red before, green after, scoping-only, no assertion deleted,
skipped, focused or loosened; `git diff --stat -- tests/` = 3 files, `+67 / −9`, plus the new F09
suite (untracked). Test counts unchanged in all three files' own suites.

1. **`tests/f01/workspace-contract.test.mjs` — exact recursive `packages/shared/src` pin 49 → 51.**
   Two lines added to the exact set (`review/schemas.ts`, `review/schemas.test.ts`), title line and
   comment updated, floor `>= 49` → `>= 51` with its message. The measured set is exactly the F08 set
   `+2 / −0` (nothing removed or added by QA). Red before (`tests/f01` 74/75, diff exactly those two
   files) → **75/75** after; that file's own count unchanged (55).
2. **`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` — exact runtime surface 97 → 103.**
   A new `F09_EXPORTS` block holding exactly the six REQ-F09-9 schema values, spliced into the
   existing `toEqual([...].sort())`; the comparison stays an **exact set** (an extra export still
   fails). The six `*` types are absent from the runtime surface, as required. Red before (f01 suite
   205/206 on `AC-F01-10`) → **206/206** after.
3. **`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs` — DR-32 A/B form,
   exactly as authorized:** `/\blapSchema\b/` and `/\bLapSchema\b/` stay **package-wide and
   byte-identical** (same `deepStrictEqual(..., [])`, same message); only `/\bstrengthReview/i` and
   `/\bRunReview\b/` are filtered to the two F04 modules while keeping the `deepStrictEqual(..., [])`
   shape and the pattern list; and the DR-32 rule 3 positive ownership pin is added **inside the same
   `it`** in definition form
   (`/export\s+(?:const|type)\s+(?:strengthReviewSchema|StrengthReview|runReviewSchema|RunReview)\b/`
   → `['review/schemas.ts']`). Counts kept: `tests/f04` **121/121**, Phase 02 guard run 186 → **206**
   (+20 new F09 guards). Guard mutants G1 (second `runReviewSchema` in `domain/strength.ts`), G2
   (`strengthReviewDraft` in `domain/activity.ts`) and G3 (second `lapSchema` in
   `review/schemas.ts`) are each killed — the adaptation is stricter than before, not looser.
   **No `tests/f04/dependency-contract.test.mjs` action** (`B-02-06` closed at the F05 gate).

## Defect triage — `D-01-F09-1` (minor): fix now, QA-only, not F09's rework

**What it is.** `tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs:41` uses
`it.each(MODULES)('%s exists', …)`. `node:test` has no `it.each`, so the `describe` body throws
`TypeError: it.each is not a function` at definition time: the four `AC-F02-10` module-existence
assertions (`units/pace.ts`, `units/duration.ts`, `date/local-date.ts`, `date/week.ts`) have **never
run** since the F02 commit `716c708`, and the two `it`s that follow in that `describe` are never
registered either. `node:test` does not count a suite-definition error in `# fail`, so the run still
printed `206 / 206` and exited 0. Pre-existing, unrelated to F09, **not** F09 code.

**PM ruling: fixed now, not backlogged** (precedent: `B-01-06` fixed in the F04 card, `B-02-06`
authorized at the F04 gate and closed at F05). Reasons: (a) it is a **guard that silently does not
guard**, so the "all guards green" claim every phase gate depends on is weaker than recorded for
F02…F08 — the honest statement is "186 counted + 1 suite-definition error + 4 never-registered
assertions", and the F02→F08 gate records inherit that caveat; (b) the fix **strengthens** coverage
and cannot mask anything, so rule 2 (never weaken) points at fixing; (c) it is one QA-owned file and
a one-line class, so a rework loop on F09 (which has no F09 defect) would be the wrong instrument and
would stall F10.

**Authorized fix (QA-owned, next QA pass at the latest; closure before the F10 gate).** Allowed file:
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` **only**. Scope: replace the
`it.each(MODULES)(…)` call with a `for (const relativePath of MODULES)` loop of `it(\`${relativePath}
exists\`, …)` inside the same `describe`, keeping the `assert.ok(existsSync(...))` body and its
message **verbatim**; nothing else in the file or in `tests/**` changes; the Vitest file
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` legitimately keeps `it.each` (Vitest
provides it) and must **not** be edited. QA also sweeps every `node:test` (`*.test.mjs`) file for
`it.each`/`test.each`/`describe.each` and reports the result (F09's own scan is clean). **PM
pre-check: a grep of `tests/**/*.test.mjs` for `.each(` finds exactly this one occurrence
(`f02-source-scan.test.mjs:41`), so the sweep should report one file and one call site.**

**Closure condition (evidence in the F10 test report, recorded at the F10 gate).**
`node --test tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` → exit 0, **zero**
`not ok` lines, with four visible passing subtests for the four modules;
`node --test tests/phase-02/f0*/*.test.mjs` → exit 0, **zero** `not ok` lines, total ≥ 206; the
per-file count reported as measured (PM's count of that file is 10 plain `it(` + 4 `it.each` cases =
**14** after the fix versus **8** that register today, i.e. +6, so QA's "8 → 11" estimate looks low —
report the measured number and do not tune anything to hit a target). **No developer action, no
production change, no assertion lowered, nothing skipped.** Tracked as **`B-02-17`**; must be CLOSED
before the Phase 02 gate. **F09 does not reopen** (rework loop stays 0).

## PM rulings on the QA notes

- **N1 (red-first not possible for F09) — accepted as-is.** The developer had delivered before QA
  wrote the suite, so bite is proven by the 9/9 killed mutants instead; QA recorded that its own 12
  first-run failures were harness bugs fixed in QA's files, not product assertions moved to match
  output. Correct handling.
- **N2 (`painLabel: 'none'` with pain entries is accepted when `painLevel` follows) — accepted
  as-is.** REQ-F09-3/§2.2 state one direction only; the reverse rule is deliberately absent and is
  now pinned as *accepted* so a later tightening is a visible card decision. The Phase 7B form
  derives both fields and must not produce that combination.
- **N3 (`skipReason` without `skipped: true`; `completionReason` with `as_planned`) — accepted
  as-is** (literal single-direction readings of REQ-F09-4/§3.1 and REQ-F09-3/§2.1). A reverse rule
  needs its own card line.
- **N4 (F09 uncommitted) — closed by `B-02-16`**, authorized at this gate (§Fresh-Clone Re-check).
- **N5 (`node:test` masks suite-definition errors) — adopted as a standing rule (DR-33 C).** Every
  `node --test` claim from this gate on must report **zero `not ok` lines** (a `not ok` grep, not
  just the exit code and the summary), and QA checks the summary is not hiding a definition error.
  That is how `D-01-F09-1` was caught; it is now a gate check, not a nicety.
- **N6 (property-test case counts, ~60,000 generated cases, ~2.2 s) — accepted**; consistent with the
  phase convention for engine-grade invariants.
- **N7 (guard adaptations measured red before) — confirmed by PM file review** (above).

## F10 / F11 card re-check (DR-32 D duty)

- **F10** adds `packages/storage/src/{types,adapter,merge,index}.ts` only; it invalidates **no**
  `tests/phase-02` scan (a grep of `tests/phase-02` for `packages/storage` finds only the lockfile
  importer list in `f01-workspace-manifest.test.mjs`, which stays satisfied because REQ-F10-1 keeps
  the package dependency-free) and its QA-owned line already names `tests/f01/**` (the DR-14
  adaptation for `packages/storage`, per the card's Test-Only Requirements).
- **F11** touches `README.md` only; AC-F11-4 requires `tests/f07` **56/56 with no edit to
  `tests/f07/**`**, which is the guard, not an invalidated assertion. No Phase-02 scan involved.
- Neither card needs amendment at this gate.

## Records

- **`D-01-F09-1`** — fix authorized (above) → **`B-02-17`**; not a rework, not a blocker.
- **`B-02-16` — COMPLETED and AUTHORIZED**: orchestrator commit `phase-02: review schemas [F09]`,
  **explicit paths only**, never `git add -A` (so `apps/web/.vite/`, `.openidea/` and the pre-existing
  `.commandcode/taste/taste.md` modification stay out), then QA's fresh-`git clone` re-check.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09` / `B-02-11` / `B-02-13` / `B-02-15`** —
  unchanged, still open, must close before the Phase 02 gate (one commit/clone may cover several).
- **`B-02-05` / `B-02-08` / `B-02-10` / `B-02-12`** — unchanged (non-blocking, owned by later phase
  cards). `B-02-08` still names F09 as a decider: **ruled — F09 keeps plain semantic labels
  (`painLabel`/`painLevel` are F07 enum schemas) and `safeTextSchema(200)` on all three notes;
  `StrengthExerciseReview.exerciseId` stays a plain bounded string (literal REQ-F09-4). No new
  backlog action from F09.**
- **`B-01-01` / `B-02-01` / `B-02-06` / `B-02-14`** — closed, not reopened. Standing gate checks
  applied: **8** `Done` lines; four-environment `pnpm test`; plus the new **zero `not ok`** check.
- **DR-33** (new, in `docs/reports/decisions.md`) — F09 ACCEPT: the three guard adaptations
  confirmed in writing (49 → **51** files, 97 → **103** symbols, the DR-32 F04-scan form with its
  positive ownership pin and unchanged counts), `D-01-F09-1` fix-authorized QA-only one-line class
  (not backlogged, not a rework) with the closure condition, the new `not ok` standing rule, the
  F10/F11 re-check, and `B-02-16` authorized.
- **Card amendment:** none. The F09 card was complete after the DR-32 QA-owned-line amendment
  (`D-01-F06-1` class prevention held — the developer stopped and reported the third red pin).
- **PM doc edits at this gate** (gate, `state.md`, `status.md`, `backlog.md`, `decisions.md` DR-33,
  `memory-bank/**`) are documentation only — no code, config or test touched.

## Fresh-Clone Re-check (`B-02-16`, after the commit)

Expected numbers at the F09 commit, from a fresh `git clone`: clone `git status --short` clean before
and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`;
`pnpm test` **46 files / 1090 tests** with `NODE_ENV` unset, `development`, `test` and `production`;
`pnpm format:check` 0; `pnpm build` = pinned baseline; `pnpm test:e2e` 0 with the one-line Phase 9
notice; `tests/f01` **75/75** (`src` pin **51**), `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
**121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56; QA Phase 02 Vitest
**2291/2291** (f09 **296**); QA Phase 02 `node --test` **206 counted / 206 pass** with the
`AC-F02-10` suite-definition line **expected only if the `D-01-F09-1` fix has not landed in this
commit** — if it landed, expect **zero `not ok`** lines and the higher per-file count; barrel pin
**103**. Commit paths (explicit only): `packages/shared/src/review/schemas{,.test}.ts`,
`packages/shared/src/index.ts`, `tests/f01/workspace-contract.test.mjs`,
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts`,
`tests/phase-02/f04-activity-and-strength-schemas/f04-source-scan.test.mjs`,
`tests/phase-02/f09-review-schemas/**`,
`tests/phase-02/f02-units-and-date-helpers/f02-source-scan.test.mjs` (**only if** the authorized
`D-01-F09-1` fix lands before the commit; otherwise it ships with the F10 commit), the F09 reports
(card, dev report, test report, this gate) and the PM doc updates.

## Regression State At This Gate

- **No red F09/Phase 01/02 suite.** QA Phase 02 Vitest **2291/2291** ×3, F09 **296/296** ×3, F09
  guards **20/20** ×3, `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04`
  **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56, colocated `review`
  **209/209**; root `pnpm test` **46 files / 1090 tests** ×4 `NODE_ENV`, `pnpm typecheck` **8**
  `Done`, `pnpm lint` / `pnpm format:check` 0, `pnpm build` = pinned baseline.
- Guard pins green and extended: `packages/shared/src` **51** files, barrel **103** symbols.
- One documented non-F09 item: `D-01-F09-1` (`B-02-17`) — a masked suite-definition error in the F02
  guard file; fix authorized, closure required before the F10 gate.
- **F09 is ACCEPTED (rework loop 0).** The phase proceeds to **F10**; `B-02-16` (commit + clone
  re-check) is authorized.
