# F02 Test Report

## Scope

F02 — 7B run review flow on `/reviews` (quick + details + pain + skipped + draft/edit)
(`docs/reports/phase-07/features/F02-run-review.md`, REQ-F02-1..10, AC-F02-1..12, DR-83..90).
QA verification round on branch `phase-07-reviews` after the F02 developer report
(`features/F02-run-review-dev-report.md`). QA edited only
`tests/phase-07/f02-run-review/**` and `tests/phase-07/f01-review-data-seam/f01-fixtures.ts`; **no
production, config, PM or dev-owned file was edited**, and no git/deploy/secrets command was run.

## Environment

- clean clone: **no** (execution rules §QA Caps: no per-feature clone; one phase-end clone, DR-88)
- branch: `phase-07-reviews` (working tree; no git write by QA)
- pnpm 10.18.0, Node 22.19.0, `pnpm install --frozen-lockfile` → `Lockfile is up to date` / `Already up to date`
- Determinism: injected clock (`2026-12-07T06:00:00.000Z`), injected zone (`Asia/Jakarta`), fake
  `ReviewStore` / adapter, synthetic fixtures only, no network, no IndexedDB, no wall clock, no
  unseeded randomness.
- **no mutation testing** (execution rules §QA Caps).

## QA-owned repairs (2 defects from the dev report — both QA-owned, production contract confirmed)

| Item | Production contract check | Before | After |
|---|---|---|---|
| `f02-details-layer.acceptance.test.tsx` AC-F02-5 (challenge state) | `RunReviewFormState.challenges` is `readonly ChallengeId[]`; `runReviewSchema` validates `challengeIdSchema` ids; the F01 draft schema stores ids. Production cannot store labels. | `probe.latest().challenges` compared to translated labels (`CHALLENGE_LABELS.slice(0,4)`), 2 assertions failed (`expected ['legs_heavy', …] to deeply equal ['Legs felt heavy', …]`) | Compares the exact shared ids: `CHALLENGE_IDS.slice(0, 4)` for the 4 stored and the 5th refusal, `toContain(CHALLENGE_IDS[4])` after the swap. Chips are still found/picked by their translated labels; all 16 offered labels, the 5th-refusal, the text announcement and the remove→swap flow are unchanged. |
| `f01-fixtures.ts` `createFakeReviewStore.saveDraft` REQ-F02-6 row count | Real `StorageAdapter.write` upserts by id (`packages/storage/src/local-adapter.ts:254-261`, `put()`); `buildRunDraft` derives one stable id per `targetKey`; DR-86 keeps one draft row per `targetKey`. | `saveDraft` appended every write → 2 rows after two changes; "draft survives a failed save" expected 1 got 2 | Upserts: replaces the existing row matching `id` OR `targetKey`, appends only when neither exists. The row-count assertion (`toHaveLength(1)`) is unchanged and now passes for the real contract; `savedDrafts` still records every call in order (>= 3 writes, 1 id, 1 targetKey pass unchanged). |

Both repairs are exact and stricter/equal — no assertion removed, no `skip`/`todo`/`only`, no
retry-to-green, no widened allowlist, no lowered threshold or timeout. QA also updated the
`f02-fixtures.ts` recording comment to match the fixed fake store.

## Acceptance Evidence

| Criterion | Test | Result | Evidence |
|---|---|---|---|
| AC-F02-1 | `f02-quick-layer.acceptance.test.tsx` | PASS | quick path interaction count pinned in the test name; one rating + one RPE + Save completes it |
| AC-F02-2 | `f02-quick-layer.acceptance.test.tsx` | PASS | both rating fields start empty; Save disabled on empty/partial, enabled only when both set |
| AC-F02-3 | `f02-details-layer.acceptance.test.tsx` (2) | PASS | "Pain" with no complete entry keeps Save disabled and writes nothing; completing area+side+severity+effect enables Save and derives `painLevel` |
| AC-F02-4 | `f02-run-form.acceptance.test.ts` | PASS | `derivePainLevel` table: severity 3 ache→`niggle`, severity 4→`pain`, severity 2 sharp→`pain`, effect `slowed`→`pain` |
| AC-F02-5 | `f02-details-layer.acceptance.test.tsx` | PASS | challenges cap at 4; 5th refused and announced in text; 4 shared `ChallengeId` ids stored; removal frees a slot |
| AC-F02-6 | `f02-details-layer.acceptance.test.tsx` | PASS | 200 chars accepted; 201st refused/truncated per `safeTextSchema`; `<script>` note stored verbatim and rendered as text with no script/img/svg/iframe |
| AC-F02-7 | `f02-draft-edit.acceptance.test.tsx` (3) | PASS | schema-valid draft per `run:<id>` target; restored after full unmount/remount; one draft row/id per target across >= 3 writes; save deletes the draft row; failed save keeps the draft |
| AC-F02-8 | `f02-skipped-session.acceptance.test.tsx` | PASS | skipped saves reason only; `feltStrength`/`rpe` null; quick fields hidden; schema-valid |
| AC-F02-9 | `f02-draft-edit.acceptance.test.tsx` + `f02-run-form.acceptance.test.ts` | PASS | edit opens prefilled, keeps `id`/`createdAt`, advances `updatedAt` from injected clock, recomputes `lateByHours` |
| AC-F02-10 | `f02-run-form.acceptance.test.ts` | PASS | `plannedSessionId`, matched `activityId` or `null`, local `sessionDate`, `reviewedAt` from injected clock |
| AC-F02-11 | `f02-a11y-layout.acceptance.test.tsx` + `f02-source-pins.test.mjs` | PASS | 375 px / 44 px / keyboard / no colour-only / labels from the translation files; chrome single-source and no duplicated enum labels |
| AC-F02-12 | `f02-review-route.acceptance.test.tsx` + `f02-source-pins.test.mjs` | PASS | unknown/foreign/strength/closed-window `?review=` renders honest error and no form; live review edits; route/nav byte-identical (no new route/nav entry) |

Suites: **48/48** F02 Vitest acceptance tests (cap 50/50), 1 `node --test` guard file (cap 15),
5 guard suites / 12 guard tests.

## Extra Checks

- **Production vs QA:** both remaining failures were QA-owned test/fixture defects; the production
  contract was verified against the shared schema/state (`ChallengeId[]`, `challengeIdSchema`,
  `runReviewSchema`), `buildRunDraft` stable id per `targetKey`, and `StorageAdapter.write` upsert.
  No production change was needed or made.
- **Feature/affected tests:**
  - `npx vitest run --config tests/phase-07/vitest.config.ts f02-run-review` **2×** → `7 files / 48 tests passed` each
  - `node --test --test-concurrency=1 tests/phase-07/f02-run-review/*.test.mjs` **2×** → `# tests 12 / # pass 12 / # fail 0` each
  - `npx vitest run --config tests/phase-07/vitest.config.ts f01-review-data-seam` (affected fixture consumer) → `6 files / 49 tests passed`
  - `node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs tests/phase-07/f02-run-review/*.test.mjs` → `# tests 28 / # pass 28 / # fail 0`
  - `node --test --test-concurrency=1 tests/f04/source-guards.test.mjs` (DR-89 A pin) → `# tests 21 / # pass 21 / # fail 0`
- **Security/XSS/privacy:** script/img/svg payloads in notes and titles render as text with no
  HTML sink; tripwires report 0 app console calls and 0 network calls; store failures show one
  honest line without echoing the storage error; no logging, no network in F02 modules.
- **Failure modes:** store rejection on save leaves the form usable, writes no review, keeps the
  draft row (now 1 row); malformed draft rows fail closed in F01; closed-window/unknown route ids
  render the honest error and no form.
- **Caps/rules:** 48/50 Vitest tests; 1/15 guard files; no mutation; no `skip`/`todo`/`only`;
  no package/config/lockfile change; DR-83/DR-84/DR-86/DR-87/DR-88/DR-89/DR-90 respected.
- **Not run by design:** fresh clone, full gauntlet, phase-02/04/05 runners (phase-end items,
  DR-88).

## Root Commands

| Command | Result | Excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 497ms` |
| `pnpm lint` | PASS | exit 0, clean |
| `pnpm typecheck` | PASS | 8 `Done`: `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 103 passed (103)` / `Tests 2532 passed (2532)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 103 passed (103)` / `Tests 2532 passed (2532)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: ✓ built in 2.13s` / `Done`; precache 8 entries (937.39 KiB) |

Formatting: `pnpm exec prettier --write` run on `tests/phase-07/f02-run-review/**` and the changed
`tests/phase-07/f01-review-data-seam/f01-fixtures.ts`; all files clean/unchanged.

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No blocker, major or minor defect found in F02.** Both dev-reported failures were QA-owned and are fixed; production matches the card contract. |

## Notes

1. **N-1:** the QA fix to `createFakeReviewStore.saveDraft` is in the shared F01 fixture; F01's
   own suite (49/49) and guards (28/28 with F02) stay green, and its real-store tests use
   `createFakeAdapter`, so the change only makes the double match DR-86/`put()`.
2. **N-2:** QA did not edit `tests/f04/source-guards.test.mjs` — F02 added no zod importer, and the
   DR-89 A pin remains green at 21/21.
3. **N-3:** no stale pins left by F02; the single phase-end re-pin pass (DR-88) still belongs to
   the phase end.

## Verdict

**PASS**

- 0 open defects (0 blocker / 0 major / 0 minor); 2 QA-owned failures fixed.
- F02 suite 48/48 **2×**, F02 guards 12/12 **2×**, affected F01 suite 49/49, combined guards
  28/28, DR-89 A guard 21/21; all root commands green including both NODE_ENV test runs and build.
- F02 rework loop stays 0; gate decision belongs to PM.
