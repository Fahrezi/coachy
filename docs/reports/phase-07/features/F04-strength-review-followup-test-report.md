# F04 Test Report — 7C after-session strength review, follow-up, history + chart

QA verification for branch `phase-07-reviews`. Sources read: F04 card, F04 dev report,
`tests/phase-07/f04-strength-review-followup/**`, DR-83..92. Only QA-owned tests and this report were
changed; no production, config, PM doc, git, deploy, secret, `.openidea/` or taste edit was made.

## Verdict

**PASS WITH NOTES** — **0 production defects**, **1 QA-owned test-harness defect fixed** without weakening
any assertion. AC-F04-1..9 evidence is green. Open notes: `B-07-07` skipped for PM; a pre-existing
`tests/f03/source-guards.test.mjs` failure outside the pre-authorized pin list; build precache growth.

## QA defect fixed

- `tests/phase-07/f04-strength-review-followup/f04-dom.tsx` — `completeFirstSet` called `expect` without
  importing it (Vitest globals are off in the phase-07 runner), failing 3 `f04-save` tests with
  `ReferenceError: expect is not defined`. Fixed by adding `import { expect } from 'vitest';`; no assertion,
  threshold, timeout or test case was changed. After the fix F04 is 38/38.

## Pre-authorized pins applied

1. **`tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` — module list (exact additive,
   `deepEqual` kept).**
   - Before: `['ExerciseCard.tsx','StrengthSessionScreen.tsx','sessionForm.ts','templates.ts']` (4)
   - After: `['ExerciseCard.tsx','ExerciseChart.tsx','ExerciseHistory.tsx','FollowUpCard.tsx',`
     `'SessionReviewFields.tsx','StrengthSessionScreen.tsx','followUp.ts','sessionForm.ts','templates.ts']` (9)
   - Test title updated to name the F03 + F04 modules. No other assertion in the file changed.
2. **`tests/f03/routes.test.mjs:165-176` — `/reviews` arm only.**
   - Before: the REQ-F03-7 loop asserted `/later phase/i` for every route, including `/reviews`.
   - After: `/`, `/plan`, `/settings` keep the byte-identical placeholder-copy assertions; `/reviews` now
     asserts copy beyond the title, the exact `reviewsPage.intro` line
     (`Your run reviews stay on this device. Nothing is uploaded.`), no `later phase` and no stale
     `strength reviews arrive` sentence; the `/nope` arm is unchanged. Test title updated to cover both
     arms.
3. **`tests/f04/source-guards.test.mjs` — no edit needed.** `followUp.ts` imports
   `nextDayFollowUpSchema` from `@coach/shared`, not `zod`; the web zod importer set remains exactly
   `apps/web/src/api/health.ts`, `apps/web/src/import/parse/schema.ts`,
   `apps/web/src/import/types.ts`, `apps/web/src/reviews/draft.ts` (4). Guard is 21/21 ×2 unedited.

## Commands and evidence

| Command | Result | Evidence |
|---|---|---|
| `npx vitest run --config tests/phase-07/vitest.config.ts f04-strength-review-followup` | PASS ×2 | 7 files / 38 tests passed (×2) |
| `node --test --test-concurrency=1 tests/phase-07/f04-strength-review-followup/*.test.mjs` | PASS ×2 | 18 tests / 18 pass / 0 fail (×2) |
| `node --test --test-concurrency=1 tests/phase-07/f03-strength-logging/*.test.mjs` | PASS ×2 | 16 tests / 16 pass / 0 fail (×2) |
| `node --test tests/f03/routes.test.mjs` | PASS ×2 | 22 tests / 22 pass / 0 fail (×2) |
| `node --test tests/f04/source-guards.test.mjs` | PASS ×2 | 21 tests / 21 pass / 0 fail (×2) |
| `npx vitest run --config tests/phase-07/vitest.config.ts` | PASS | 31 files / 184 tests (F01+F02 97, F03 49, F04 38) |
| `node --test --test-concurrency=1 tests/phase-07/f01..f04 node guards` | PASS | 62 tests / 62 pass / 0 fail |
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date` / `Already up to date` |
| `pnpm lint` | PASS | exit 0, no output |
| `pnpm typecheck` | PASS | 8 `Done` (all workspace projects) |
| `env -u NODE_ENV pnpm test` | PASS | 112 files / 2607 tests |
| `NODE_ENV=production pnpm test` | PASS | 112 files / 2607 tests |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `precache 8 entries (973.39 KiB)` / `Done` |

No mutation testing was run.

## Notes / PM items

- **`B-07-07` skipped for PM.** DR-91 B names F04 as owner of `HomePage.tsx:78` browser services in the
  render body, but the F04 card’s Allowed Files do **not** include `apps/web/src/routes/HomePage.tsx`
  (or `HomePage.test.tsx`). F04 correctly left it untouched; a card amendment/PM ruling is needed.
- **Pre-existing affected guard failure, not F04:** `tests/f03/source-guards.test.mjs:370`
  (`F04 scoping: zod and the /api/health endpoint are confined to apps/web/src/api/**`) fails on
  `apps/web/src/reviews/draft.ts`, added by F01 (`c8beae6`); the guard was last touched in phase 06. It is
  not caused by F04 and is **not** in this task’s pre-authorized pin list, so it was left untouched; PM
  ruling needed. (Affected guard run: 219 tests / 218 pass / that 1 fail; all other affected guards green.)
- **Build precache** grew from 956.11 KiB to 973.39 KiB with the new UI; stays a phase-end re-pin /
  backlog item (`B-07-09` class), not a command failure.

## Scope check

QA changes only:

- `tests/phase-07/f04-strength-review-followup/f04-dom.tsx` (import fix)
- `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` (pre-authorized pin)
- `tests/f03/routes.test.mjs` (pre-authorized `/reviews` arm)
- `docs/reports/phase-07/features/F04-strength-review-followup-test-report.md` (this report)

No production, config, dependency, lockfile, PM doc, git, deploy, secret, `.openidea/` or taste change.
