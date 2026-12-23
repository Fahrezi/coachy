# F04 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used; the phase's single budgeted rework is unspent)
- Evidence checked: `features/F04-strength-review-followup.md` (REQ-F04-1…8, AC-F04-1…9, DR-89 C + DR-92
  amendments), `features/F04-strength-review-followup-dev-report.md`,
  `features/F04-strength-review-followup-test-report.md` (QA **PASS WITH NOTES** with commands and output
  excerpts), `plan.md`, `state.md`, `status.md`, `backlog.md`, DR-83…DR-92.
- Open defects: **0 blocker / 0 major / 0 minor**; **0 production defects**, 1 QA-owned harness defect fixed
  (missing `expect` import in `f04-dom.tsx`), no assertion weakened.
- Next: **phase end** — DR-88's three owed items in the one pass: **one guard re-pin pass**, **one full
  Phase 01–07 regression**, **one fresh clone** (F01–F04 clone re-checks ride on it); then the PM phase-end
  report + owner gate. Commit of F04 **AUTHORIZED** → `B-07-13`.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F04-1 … AC-F04-9 all PASS** (after-session block ranges + challenge cap 4 + pain label/entries +
  note 200/sanitized; save composes a schema-valid `StrengthReview` with derivation, `lateByHours`, injected
  `reviewedAt`, draft deleted; follow-up matrix 0 h / next local day / 71 h 59 m / 72 h / existing / tombstoned;
  follow-up card save + zero-write dismiss + renders nothing; last two attempts per exercise + "no history
  yet"; chart 0/1/3 sessions ascending with weight **and** reps named in text plus `<title>`/`<desc>`;
  labels from the translation files, no colour-only, 44 px / 375 px / keyboard; no `console.`, no network,
  reads only through the F01 store; **AC-F04-9** `/reviews` carries no `later phase` claim, one `h1`,
  `reviewsPage.intro`, the pending list, and `pages.test.tsx:215` now asserts real `href`s).
- Suites: F04 Vitest **38/38 ×2** (7 files, cap 50/50), F04 `node --test` guards **18/18 ×2**; phase-07
  runner **31 files / 184 tests** (F01+F02 97, F03 49, F04 38); F03 guards **16/16 ×2**; `tests/f03/routes`
  **22/22 ×2**; DR-89 A guard (zod importer set) **21/21 ×2 unedited** (`followUp.ts` imports only
  `@coach/shared`); phase-07 guard total **62/62**.
- Root: `pnpm install --frozen-lockfile` 0 · `pnpm lint` **0** · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **112 files / 2607 tests** under `NODE_ENV` unset **and** `production` · `pnpm format:check`
  **0** · `pnpm build` 0 (precache 8 / **973.39 KiB** → `B-07-09`).
- QA owned **three** edits only: the `f04-dom.tsx` import fix, the DR-88 pre-authorized additive pin in
  `tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` (module list 4 → 9, `deepEqual` kept), and
  the `/reviews` arm only of `tests/f03/routes.test.mjs:165-176` (before → after reported; `/plan`,
  `/settings`, not-found and the nav pins byte-identical). No production, config, lockfile or dev-owned edit;
  no assertion deleted, narrowed or skipped.
- Bound items **discharged**: **`B-07-10`** (`D-07-F03-1`, DR-92 A) — `reviewsPage.strengthPending` and its
  `<p>` removed, the single named DR-89 C exception, no replacement key invented, `/reviews` now asserts
  `reviewsPage.intro`; **`B-07-11`** — `pages.test.tsx` tightened to a positive `href` assertion for
  `/reviews?review=<id>` **and** `/reviews?strength=<id>`, `/` still asserts `HomePage.tsx:108`'s own honest
  overview line.
- Dev recorded defaults 1-7 (follow-up window from `reviewedAt`: local next midnight inclusive → +72 h
  exclusive; deterministic ULID id; oldest due only, Dismiss writes nothing, read failure renders nothing;
  history last two attempts and the existing "4 or more" / "3 or more" chrome strings; chart max weight/max
  reps per session with distinct marker shapes + text labels + `<title>`/`<desc>`; untouched after-session
  block keeps the F03 staged path, touched-but-invalid surfaces the schema error and writes nothing; all
  option labels from `REVIEW_TRANSLATION_EN`) **accepted as recorded** — nothing moved, nothing weakened, no
  `packages/**` change, no new dependency, no new route/nav (DR-84).

## Rulings

| Item | Ruling |
|---|---|
| **`B-07-07` — `HomePage.tsx:78` calls `getBrowserReviewServices()` in the render body** (F01 QA N-3; bound to F02 at DR-90 B, re-bound to F04 at DR-91 B; skipped again — the F04 card's Allowed Files never listed `apps/web/src/routes/HomePage.tsx`). | **ACCEPT AS-IS; owner moves to the backlog → Phase 9** (`B-07-07`, still open). **Not authorized for the phase-end pass.** No AC fails, no user-visible defect: the singleton is lazy, Dexie defers `open()`, and `HomeReviewCards`' honest unavailable line still covers a missing IndexedDB; `ReviewsPage` resolves its services in an effect. This is the **third** time the item missed: the fault is the PM card, not the code (a bound item must name its file in Allowed Files or it is not bound). The phase-end pass is pins + regression + clone, and a production edit there would need its own QA round; **Phase 9** (`B-07-02` / `B-06-11`) already reopens `HomePage` for real-browser and Trends work and does the move (provider/effect or memoised) there with a fresh card that names the file. If impure render-time construction ever becomes an observable defect, the item stops being backlog. |
| **Pre-existing `tests/f03/source-guards.test.mjs:370` failure** ("zod and the /api/health endpoint are confined to `apps/web/src/api/**`"): its `zodAllowlist` is still the Phase 06 three-path set, while F01 added `apps/web/src/reviews/draft.ts` (authorized only in `tests/f04/source-guards.test.mjs`, DR-89 A.1/A.4). Guard last touched in Phase 06; affected guard run 219 / 218 pass / 1 fail. | **QA is correct to leave it** — it is not a production defect, no F04 code is involved, and it is outside the pre-authorization. **Owner: the single phase-end re-pin pass** (`B-07-14`), which already owns DR-88's re-pin budget: **exact additive path** (`draft.ts` appended to `zodAllowlist`), the `deepStrictEqual` exact-set comparison and the existing three paths kept byte-identical, before → after diff reported; no other pin in that file moves. **PM-owned omission** (DR-89 named only the `tests/f04` guard) — recorded, not hidden. The guard must be **green before the Phase 07 gate**; a full run with a `not ok` line is not a gate-passing state (the DR-81 precedent). |
| **Build precache growth** 956.11 → **973.39 KiB** (the F04 UI) | **ACCEPT** — folded into `B-07-09`; DR-88's single phase-end re-pin pass re-pins the baseline after F04. |
| **`B-07-13` — F04 commit** | **AUTHORIZED** (below). |

## Commit authorization (`B-07-13`)

F03 landed as `2ed6803`; **F04 is uncommitted at gate time** (all F04 evidence is working-tree evidence).
On this ACCEPT the orchestrator commits `phase-07: strength review, follow-up, history and chart [F04]`
with **explicit paths only — never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified),
`.openidea/` (untracked) and any `apps/web/.vite/` out:

`apps/web/src/reviews/strength/{SessionReviewFields.tsx,SessionReviewFields.test.tsx,followUp.ts,followUp.test.ts,FollowUpCard.tsx,FollowUpCard.test.tsx,ExerciseChart.tsx,ExerciseChart.test.tsx,ExerciseHistory.tsx,ExerciseHistory.test.tsx,StrengthSessionScreen.tsx,sessionForm.ts}`,
`apps/web/src/reviews/HomeReviewCards.tsx`, `apps/web/src/reviews/HomeReviewCards.test.tsx`,
`apps/web/src/reviews/translation.ts` (the one authorized key removal + additive groups),
`apps/web/src/routes/ReviewsPage.tsx`, `apps/web/src/routes/pages.test.tsx`,
`tests/phase-07/f04-strength-review-followup/**`,
`tests/phase-07/f03-strength-logging/f03-source-pins.test.mjs` (QA additive pin),
`tests/f03/routes.test.mjs` (QA `/reviews` arm only), the F04 reports
(`F04-strength-review-followup{,-dev-report,-test-report,-gate}.md`) and the PM doc updates
(`docs/reports/decisions.md`, `status.md`, `backlog.md`, `docs/reports/phase-07/{state,time-log}.md`,
`memory-bank/{activeContext,progress}.md`). No package/config/lockfile change belongs to this commit.

## Phase-end items still owed (not claimed here)

DR-88's one guard re-pin pass (now including `B-07-14`'s stale `tests/f03/source-guards.test.mjs` path
and `B-07-09`'s bundle baseline), one full Phase 01–07 regression, one fresh clone. Nothing closes the
phase, writes `OWNER_APPROVED.md`, merges or tags anything.

## Scope held

No `packages/**` change, no new dependency (the chart is hand-written inline SVG), no new route or nav
entry (DR-84), no `HomePage.tsx` edit, `tests/f01`/`f05`/`f07` untouched, `console.` 0 in `apps/web/src`,
no `any`, no HTML sink, no network, no browser storage in the F04 modules, no mutation testing.
