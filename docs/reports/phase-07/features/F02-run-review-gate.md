# F02 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used; the phase's single budgeted rework is unspent)
- Evidence checked: `features/F02-run-review.md` (REQ-F02-1…10, AC-F02-1…12, DR-89 C / DR-90 C
  amendments), `features/F02-run-review-dev-report.md`, `features/F02-run-review-test-report.md`,
  QA verdict **PASS** with commands and output excerpts.
- Open defects: **none** (0 blocker / 0 major / 0 minor). Both failures the developer handed over were
  QA-owned test/fixture defects and are fixed; production matched the card contract throughout.
- Next: **F03** (7C strength session logging). Commit of F02 **AUTHORIZED** → `B-07-08`.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F02-1 … AC-F02-12 all PASS** (quick layer: five felt-strength faces + ten RPE descriptors, both
  empty at start, ≤ 6-tap path with the count pinned; Save schema-gated; pain block blocks Save until one
  complete entry, `painLevel` derived; challenges cap 4 with the fifth refused and announced; note 200/201
  and `<script>` verbatim as text; draft autosave/restore/delete, one row per `targetKey`; skipped session
  stores reason only with `feltStrength`/`rpe` `null`; edit keeps `id`/`createdAt`, advances `updatedAt`,
  recomputes `lateByHours`; linking fields + injected clock; 44 px / 375 px / keyboard / no colour-only,
  labels single-source; `?review=` unknown/foreign/strength/closed-window render the honest error and no
  form, route and nav byte-identical).
- QA-owned repairs (2, both confirmed against the production contract): AC-F02-5 challenged state now
  compared to shared `ChallengeId` ids (production stores ids; `runReviewSchema`/`challengeIdSchema`);
  `f01-fixtures.ts` `createFakeReviewStore.saveDraft` now upserts by `id`/`targetKey` like
  `StorageAdapter.write` (`put()`, DR-86), row-count assertion unchanged. Strictly equal or stricter — no
  assertion deleted, narrowed or skipped; no retry-to-green; no threshold or timeout lowered.
- Suites: F02 Vitest **48/48 ×2** (cap 50/50), F02 `node --test` guards **12/12 ×2** (1 file, cap 15),
  affected F01 suite **49/49**, combined guards **28/28**, DR-89 A guard **21/21** (unedited — F02 added
  no zod importer), phase-07 runner **48/48**, guards **12/12**.
- Root commands: `pnpm install --frozen-lockfile` 0 · `pnpm lint` **0** · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **103 files / 2532 tests** under `NODE_ENV` unset **and** `production` · `pnpm format:check`
  0 · `pnpm build` 0 (precache 8 entries / 937.39 KiB; the DR-77-style bundle re-pin stays a phase-end
  item).
- Nothing weakened: no AC, threshold, tolerance or guardrail changed; no `packages/**` change, no new
  dependency, no new route/nav, no `PlanPage.tsx` edit, `console.` still 0 in `apps/web/src`.

## Rulings (no AC violated, no rework)

| Item | Ruling |
|---|---|
| **Felt-strength accessible name = the shared label only** (dev Assumption 1; numeric prefix removed so `exactName` controls match `REVIEW_TRANSLATION_EN`) | **ACCEPT** — REQ-F02-1 names labels from the shared translation; DR-19/DR-87 forbid a second copy. Dev-only colocated expectations realigned; QA assertions unchanged. |
| **Closed-window route guard** (dev Assumption 2: `/reviews?review=<id>` opens an unreviewed session only while `derivePendingReviews` still lists it; a live existing review stays editable) | **ACCEPT** — consistent with DR-87's 7-day window and REQ-F02-7/REQ-F02-10; no pending row is silently hidden. |
| **`B-07-07` — `HomePage.tsx:78` still calls `getBrowserReviewServices()` in the render body.** The developer skipped the `HomePage` touch, relying on DR-90 C's "the `ReviewsPage` composition root may satisfy it alone" (`ReviewsPage` now resolves services in an effect) | **ACCEPT AS-IS, follow-up stays open and is re-bound to F04** — the lazy singleton, Dexie's deferred `open()` and the honest unavailable line mean no AC fails and behaviour is unchanged; the impurity is a real (non-blocking) item and F04 opens `HomePage.tsx` for the follow-up card, so F04 carries the move into the provider/effect. `B-07-07` stays open, owner **F04**. |
| **QA note N-1** (shared F01 fixture `createFakeReviewStore.saveDraft` upsert fix) | **ACCEPT** — QA-owned asset; makes the double match DR-86/`put()`; F01 suite 49/49 and guards 28/28 stay green. |
| **QA note N-2** (`tests/f04/source-guards.test.mjs` not edited; DR-89 A pin 21/21) | **ACCEPT** — F02 adds no zod importer; no re-pin was due. |
| **QA note N-3** (no stale pins; DR-88 phase-end re-pin pass still owed) | **ACCEPT** — the one re-pin pass, the one full Phase 01–07 regression and the one fresh clone remain due at the phase end and are **not** claimed here. |
| **QA note from dev Known Gaps** (RPE/felt descriptor column and `ScaleRow` accessible-name spacing) | **ACCEPT** — dev-owned colocated expectations aligned to the shared label; no QA assertion changed. |

## Commit authorization (`B-07-08`)

F02 is **uncommitted at gate time** — all F02 evidence is working-tree evidence. Allowed on this ACCEPT:
orchestrator commits `phase-07: run review flow on /reviews [F02]` with **explicit paths only — never
`git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and any
`apps/web/.vite/` out: `apps/web/src/reviews/run/{runForm.ts,runForm.test.ts,RunReviewScreen.tsx,RunReviewScreen.test.tsx,RunReviewDetails.tsx,RunReviewDetails.test.tsx}`,
`apps/web/src/reviews/components/{ChipGroup,ScaleRow,PainBlock,NoteField}{,.test}.tsx`,
`apps/web/src/reviews/translation.ts` (additive keys only), `apps/web/src/routes/{ReviewsPage.tsx,pages.test.tsx}`,
`tests/phase-07/f02-run-review/**` (incl. `f02-fixtures.ts`), `tests/phase-07/f01-review-data-seam/f01-fixtures.ts`
(QA upsert fix), the F02 reports (card, dev report, test report, this gate) and the PM doc updates. No package/config/lockfile change belongs to this commit.

## Scope held

No `packages/**` change, no new dependency, no new route or nav entry (DR-84), no `PlanPage.tsx` edit,
`tests/f01`/`f05`/`f07` untouched, `console.` 0 in `apps/web/src`. F03 starts from the F03 card
(`features/F03-strength-logging.md`, DR-89 C amendment included).
