# F03 Test Report

## Scope

F03 — 7C strength session logging (templates A/B/C, sets, skip, per-exercise answers, draft/late/edit)
(`docs/reports/phase-07/features/F03-strength-logging.md`, REQ-F03-1..10, AC-F03-1..11, DR-83..91).
QA verification round on branch `phase-07-reviews` after the F03 developer report
(`features/F03-strength-logging-dev-report.md`). QA edited only QA-owned tests and this report:
one DR-88 pre-authorized additive pin in `tests/phase-07/f02-run-review/f02-source-pins.test.mjs`
(+ `strength`) and this report. **No production, config, lockfile, PM or dev-owned file was edited**;
no git/deploy/secrets command was run; no `.openidea/`/taste edit.

## Environment

- clean clone: **no** (execution rules §QA Caps: no per-feature clone; one phase-end clone, DR-88)
- branch: `phase-07-reviews` (working tree; no git write by QA)
- Node v22.19.0, pnpm 10.18.0; `pnpm install --frozen-lockfile` → `Lockfile is up to date, resolution step is skipped` / `Already up to date`
- Determinism: injected clock, injected zone, fake `ReviewStore`/adapter, synthetic fixtures only, no
  network, no IndexedDB, no wall clock, no unseeded randomness
- **no mutation testing** (execution rules §QA Caps)

## QA-Owned Changes

1. **Formatting:** `pnpm exec prettier --check "tests/phase-07/f03-strength-logging/**" tests/phase-07/f02-run-review/f02-source-pins.test.mjs` → `All matched files use Prettier code style!` (exit 0). No QA file needed reformatting; no assertion changed.
2. **Pre-authorized pin (DR-88 / DR-89 A class):** F03 legitimately adds `apps/web/src/reviews/strength/`, so the F02 exact top-level listing gains one entry. Comparison stays `assert.deepEqual`; no other F02 pin touched.

```diff
--- a/tests/phase-07/f02-run-review/f02-source-pins.test.mjs
+++ b/tests/phase-07/f02-run-review/f02-source-pins.test.mjs
@@ -180,6 +180,7 @@
         'run',
         'services.tsx',
         'store.ts',
+        'strength',
         'translation.ts',
       ],
```

Before: F02 guards `# tests 12 / # pass 11 / # fail 1` (only the top-level listing).
After: F02 guards `# tests 12 / # pass 12 / # fail 0` (×2).

No QA test defect was found in `tests/phase-07/f03-strength-logging/**`; no QA assertion was edited,
weakened or skipped.

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F03-1 | `f03-templates.acceptance.test.ts` (4) + `f03-source-pins.test.mjs` | PASS | Templates A/B/C counts (A 5, B 6, C 5), Appendix D sets/reps, unique slug ids accepted by `strengthExerciseReviewSchema`, frozen library, `plannedWeightKg: null` |
| AC-F03-2 | `f03-screen.acceptance.test.tsx` (2) | PASS | `strengthTemplate: 'A'` resolves template A; missing template shows visible A/B/C picker and stores the chosen value |
| AC-F03-3 | `f03-prefill.acceptance.test.ts` (4) + `f03-screen.acceptance.test.tsx` | PASS | Last live review's last completed set prefills reps/weight; tombstoned/foreign ids ignored; template reps with empty weight shown with planned values |
| AC-F03-4 | `f03-sets.acceptance.test.ts` (5) + `f03-screen.acceptance.test.tsx` (2) | PASS | `toggleSetDone`/`addSet`/`removeSet` pure and non-mutating; empty/non-numeric weight blocks confirm; edited values persist; add/remove renumber `setNo`; 20-set ceiling |
| AC-F03-5 | `f03-skip.acceptance.test.ts` (4) + `f03-save-schema.acceptance.test.ts` + `f03-screen.acceptance.test.tsx` | PASS | All five reasons stored with `skipped` + `skipReason`; skipped save clears sets/effort; un-skip restores values; schema refuses reason-less skip |
| AC-F03-6 | `f03-effort.acceptance.test.ts` (4) + `f03-sets.acceptance.test.ts` + `f03-screen.acceptance.test.tsx` (2) + `f03-save-schema.acceptance.test.ts` | PASS | Exact bounds `repsInReserve` 0-4 and `extraSetsPossible` 0-3, enum sets, disabled with visible reason until a `done` set, enabled after one |
| AC-F03-7 | `f03-effort.acceptance.test.ts` + `f03-screen.acceptance.test.tsx` + `f03-save-schema.acceptance.test.ts` | PASS | Joint discomfort optional/null when untouched; area from `BODY_AREAS`, severity 0-10; unknown area/severity 11/extra key refused |
| AC-F03-8 | `f03-draft-edit.acceptance.test.tsx` (5) + `f03-save-schema.acceptance.test.ts` (6) | PASS | One schema-valid draft per `strength:<id>` target; autosave/restore after unmount; save deletes draft or stages honestly; saved review reopens with `id`/`createdAt` kept and `updatedAt` advanced; store rejection keeps draft |
| AC-F03-9 | `f03-interaction-count.acceptance.test.tsx` (1) | PASS | Pinned plan 9 weights + 9 confirms + 6 effort + 1 Save + 2 to reach = 27 interactions ≤ 40; confirms every set and stages the log |
| AC-F03-10 | `f03-a11y-layout.acceptance.test.tsx` (5) + `f03-source-pins.test.mjs` (16) | PASS | 44 px classes, fluid 375 px (no fixed width > 320 px), labellable/focusable controls, `aria-pressed` state, no colour-only, copy from `REVIEW_UI_EN`/`REVIEW_TRANSLATION_EN`, script payload rendered as text |
| AC-F03-11 | `f03-route.acceptance.test.tsx` (3) + `f03-source-pins.test.mjs` + `tests/f03/routes.test.mjs` | PASS | `?strength=<id>` renders strength session; pending list links strength rows to `/reviews?strength=`; foreign/unknown id shows honest error and no form; route tree/nav byte-identical |

Suites: **49/49** F03 Vitest acceptance tests (cap 50/50), 11 files, run **2×**; **1** `node --test`
guard file (cap 15), 16 guard tests, run **2×**.

## Extra Checks

- **Security/XSS:** `f03-a11y-layout` renders `<script>` payload in the session title as text with no
  script/img element and no console/network output; `f03-source-pins` holds no `console.`, `fetch(`, HTML
  sink, `eval`, `any`, clock/randomness/storage in F03 modules.
- **Offline / 375 px:** asserted structurally in jsdom per DR-85; real-browser e2e stays Phase 9
  (`B-06-11`).
- **Privacy:** source pins confirm no logging, no network, no browser storage; no request/health data
  logged.
- **Failure modes:** store rejection keeps the draft and shows one translated line; unreadable store
  covered in colocated screen tests; malformed draft fails closed per F01.
- **Caps/rules:** 49/50 Vitest tests; 1/15 guard files; no `skip`/`todo`/`only`; no mutation; no new
  dependency; no package/config/lockfile change.
- **Feature/affected tests:**
  - F03 Vitest acceptance suite (`pnpm exec vitest run --config tests/phase-07/vitest.config.ts f03-strength-logging`) **×2** → `11 files / 49 tests passed` each
  - `node --test --test-concurrency=1 tests/phase-07/f03-strength-logging/*.test.mjs` **×2** → `# tests 16 / # pass 16 / # fail 0` each
  - `node --test --test-concurrency=1 tests/phase-07/f02-run-review/*.test.mjs` **×2 after pin** → `# tests 12 / # pass 12 / # fail 0` each
  - `node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs` → `# tests 16 / # pass 16 / # fail 0`
  - `node --test --test-concurrency=1 tests/f04/source-guards.test.mjs` (DR-89 A) → `# tests 21 / # pass 21 / # fail 0`
  - `pnpm exec vitest run --config tests/phase-07/vitest.config.ts f01-review-data-seam f02-run-review` → `13 files / 97 tests passed`
  - `pnpm exec vitest run --project apps/web src/reviews src/routes` → `21 files / 278 tests passed`
  - Route-related guards: `tests/f03/routes.test.mjs` 22/22; phase-06 F03/F04 guards 27/27; `tests/f06/component.test.mjs` 21/21
- **Not run by design:** fresh clone, full gauntlet, phase-end cross-phase regression (DR-88 phase-end).

## Root Commands

| Command | Result | Excerpt |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 485ms` |
| `pnpm lint` | PASS | exit 0, clean |
| `pnpm typecheck` | PASS | 8 `Done`: `apps/api`, `apps/web`, `packages/agent`, `packages/coach-engine`, `packages/fitness`, `packages/planner`, `packages/shared`, `packages/storage` |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 107 passed (107)` / `Tests 2580 passed (2580)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 107 passed (107)` / `Tests 2580 passed (2580)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `apps/web build: ✓ built in 10.77s` / `precache 8 entries (956.11 KiB)` / `Done` |

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| D-07-F03-1 | minor (note) | F03 card Known Gap 3; DR-89 C; REQ-F03-10 UI coherence | Render `/reviews` (no query) with a pending strength session | Expected no stale claim that strength is unshipped; actual page still renders `REVIEW_UI_EN.reviewsPage.strengthPending` = "Strength reviews arrive in a later phase." while strength rows link to `/reviews?strength=<id>`. Card forbids F03 changing the existing key/pin; needs PM phase-end card line/re-pin. No AC fails. |

## Notes

1. **N-1 — stale `/reviews` copy + affected pins (not changed, per instruction/card):**
   `apps/web/src/reviews/translation.ts:188` (`strengthPending`) is rendered unconditionally at
   `apps/web/src/routes/ReviewsPage.tsx:52`. It is pinned by `apps/web/src/routes/pages.test.tsx:214`
   (and that file's `/later phase/` paragraph assertion) and indirectly keeps
   `tests/f03/routes.test.mjs:165-176` green. Route/nav pins themselves are green and byte-identical;
   removing/replacing the copy requires a PM ruling and phase-end re-pin of the pre-authorized
   `pages.test.tsx`/`tests/f03/routes.test.mjs` arms (DR-88/DR-89 C). No production edit made.
2. **N-2 — weak F02 route pin in `pages.test.tsx`:** the `not.toContain('strength=<id>')` assertion at
   `pages.test.tsx:215` checks `textContent`, while the new strength link lives in `href`, so it passes
   despite the strength link now existing. This is a pre-existing dev-owned pin (DR-88), not an F03 AC
   failure; flag for the phase-end re-pin pass.
3. **Save split (by design):** F03 stages a new strength session (schema requires the F04 after-session
   block) and writes no `StrengthReview` without `previous`; editing an existing saved review writes and
   deletes the draft. Matches card §Risks/REQ-F03-7; F04 owns the new-record write.
4. **DR-89 A guard:** `tests/f04/source-guards.test.mjs` was **not** edited; `sessionForm.ts` is the sole
   strength zod importer and the guard stays 21/21 (exact set unchanged; see dev report).
5. **Real browser (44 px/375 px/tap timing):** jsdom structural assertions per DR-85; Phase 9 `B-06-11`
   owns the real-browser pass.

## Verdict

**PASS WITH NOTES**

- 0 blocker / 0 major / 1 minor copy note (D-07-F03-1, card-documented stale `/reviews` copy needing
  PM phase-end ruling; no AC fails).
- AC-F03-1 … AC-F03-11 all PASS; F03 suite 49/49 **2×**, F03 guards 16/16 **2×**, F02 guards 12/12
  **2×** after the single authorized additive pin, affected suites and all root commands green.
- F03 rework loop stays 0; gate decision belongs to PM.
