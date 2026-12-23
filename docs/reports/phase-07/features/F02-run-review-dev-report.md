# F02 Developer Report

## Task

F02 — 7B run review flow on `/reviews` (quick + details + pain + skipped + draft/edit)
(`docs/reports/phase-07/features/F02-run-review.md`: REQ-F02-1..10, AC-F02-1..12, DR-83..90).
Resumed on branch `phase-07-reviews` after the previous run errored post-writing code; initial
F02 QA suite had 48 tests / 7 failures.

## Files Changed

Resume fixes (this run):

- `apps/web/src/reviews/run/RunReviewScreen.tsx` — felt-strength buttons now expose the shared
  label (`REVIEW_TRANSLATION_EN.feltStrength`) as their visible/accessible name (no numeric
  prefix), satisfying exact-label controls in QA; draft restore picks the newest updated row for a
  duplicate `targetKey` (defensive against a legacy/imported store returning more than one row).
- `apps/web/src/reviews/run/RunReviewScreen.test.tsx` — aligned the dev-only `feltName` helper to
  the exact shared label (previously expected `3 OK`).
- `apps/web/src/routes/ReviewsPage.tsx` — `/reviews?review=<id>` now refuses a session whose DR-87
  review window is closed unless a live run review already exists (edit path stays open), rendering
  the honest error and no form; pending-list rows include text separation between date and `late`.
- `apps/web/src/reviews/run/runForm.ts`, `apps/web/src/reviews/components/ScaleRow.tsx` — Prettier
  formatting only.
- `apps/web/src/reviews/components/ScaleRow.test.tsx` — corrected a stale dev expectation from
  `'3OK'` to `'3 OK'` to match the component's intentional accessible-name spacing.
- Report: this file.

Already present from the previous F02 run (allowed F02 files, unchanged in substance here):
`apps/web/src/reviews/run/{runForm.ts,RunReviewDetails.tsx}` and colocated tests,
`apps/web/src/reviews/components/{ChipGroup,ScaleRow,PainBlock,NoteField}.tsx` (+ tests),
`apps/web/src/reviews/translation.ts` (additive `runReview`/`painBlock`/`note`/`reviewsPage`
chrome keys), `apps/web/src/routes/ReviewsPage.tsx` (pending list + run flow mount),
`apps/web/src/routes/pages.test.tsx` (F02 route pins).

Not changed: `tests/**`, `packages/**`, `HomePage.tsx`/`HomePage.test.tsx` (the `ReviewsPage`
composition root alone resolves browser services in an effect, satisfying `B-07-07`/DR-90 C),
`.openidea/`, `taste.md`, route/nav, dependencies, lockfile.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
env -u NODE_ENV pnpm test
NODE_ENV=production pnpm test
pnpm format:check
pnpm build
npx vitest run --config tests/phase-07/vitest.config.ts f02-run-review
node --test --test-concurrency=1 tests/phase-07/f02-run-review/*.test.mjs
```

## Tests Added

None by the developer in `tests/**` (QA-owned). Dev-owned colocated tests updated only where the
felt-strength accessible-name contract changed; F02 QA source pins pass unmodified.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 853ms` |
| `pnpm lint` | PASS | no output (clean) |
| `pnpm typecheck` | PASS | `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` — all `Done` (8) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 103 passed (103)` / `Tests 2532 passed (2532)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 103 passed (103)` / `Tests 2532 passed (2532)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: ✓ built in 7.82s` / `apps/web build: Done` |
| `npx vitest run --config tests/phase-07/vitest.config.ts f02-run-review` | **2 QA failures remain** | `Test Files 2 failed \| 5 passed (7)` / `Tests 2 failed \| 46 passed (48)` |
| `node --test --test-concurrency=1 tests/phase-07/f02-run-review/*.test.mjs` | PASS | `# tests 12` / `# pass 12` / `# fail 0` |

Failure count went 7 → 2. The remaining 2 are QA-owned test/fixture defects, described below.

## Assumptions

1. **Felt-strength accessible name is the shared label only.** REQ-F02-1 names five faces with
   labels from `REVIEW_TRANSLATION_EN`; two QA tests assert the exact label (`exactName`), so the
   numeric prefix was removed. The QA helper `feltStrengthButton` already explicitly allowed the
   exact-label form.
2. **Closed-window route guard.** `/reviews?review=<id>` opens an unreviewed session only while
   `derivePendingReviews` still lists it as pending; a live existing run review stays editable
   regardless of window (REQ-F02-7).
3. **`HomePage` skipped.** The `ReviewsPage` composition root resolves `getBrowserReviewServices()`
   in an effect already; DR-90 C permits satisfying `B-07-07` there alone.
4. **Latest draft row wins.** Where more than one draft row with the same `targetKey` is returned
   (only possible from a malformed/legacy store), restore picks the newest `updatedAt`; normal
   writes keep one stable id per target, which the real `StorageAdapter.write` upserts.

## Known Gaps

1. **QA defect — `f02-details-layer.acceptance.test.tsx` AC-F02-5 (challenge state compared to
   labels).** The test sets `four = CHALLENGE_LABELS.slice(0, 4)` (translated strings such as
   `'Legs felt heavy'`) and asserts `probe.latest().challenges` `toEqual(four)` / `toContain(fifth)`.
   By contract the form/record state holds `ChallengeId` ids (`'legs_heavy'`…): `RunReviewFormState`
   is typed `readonly ChallengeId[]`, `runReviewSchema` and `challengeIdSchema` validate ids, and
   the F01 draft schema stores ids. Production cannot store labels. QA should compare against
   `CHALLENGE_IDS` (or map `CHALLENGE_LABELS` to ids) in both assertions.
2. **QA fixture defect — `f02-draft-edit.acceptance.test.tsx` REQ-F02-6 row count.** The test
   expects `recording.rows.drafts` to have length 1 after two changes. The shared QA double
   `createFakeReviewStore.saveDraft` (`tests/phase-07/f01-review-data-seam/f01-fixtures.ts:671-674`)
   pushes every write instead of upserting by id/`targetKey`; the real `StorageAdapter.write`
   upserts by id (`packages/storage/src/local-adapter.ts:254-261`, `put()`), and the production
   screen reuses one stable draft id per target. The same fixture previously caused the AC-F02-7
   restore failure; production now selects the newest row defensively, so that test passes, but
   the fake store should still be fixed to replace the existing row by id (as the dev fake store
   does) or the row-count assertion should read the single current id.
3. **`tests/**` untouched by rule.** No QA-owned test was edited; the two gaps above are reported
   for QA.

## Safety-Critical Code To Review (QA)

- `ReviewsPage.tsx` — route visibility check: foreign id, strength id, closed-window unreviewed
  session all render the honest error and no form; an existing live run review still opens for
  edit; read failure renders the unavailable line without echoing storage errors.
- `RunReviewScreen.tsx` — no preselected rating, schema-gated save, draft autosave/restore/delete,
  skipped rating nulling, derived `painLevel`, latest-draft selection only among same `targetKey`
  rows.
- `runForm.ts` — `buildRunReview` remains pure and validated by `runReviewSchema`; no clock,
  randomness, I/O or browser storage; `painBlockIssues` total on junk input.
- All F02 modules keep zero `console.`/network/HTML sinks and no `any`; source pins passed.
