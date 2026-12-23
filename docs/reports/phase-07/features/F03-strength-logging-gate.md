# F03 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used; the phase's single budgeted rework is unspent)
- Evidence checked: `features/F03-strength-logging.md` (REQ-F03-1…10, AC-F03-1…11, DR-89 C amendment),
  `features/F03-strength-logging-dev-report.md`, `features/F03-strength-logging-test-report.md`, QA
  verdict **PASS WITH NOTES** with commands and output excerpts, `plan.md`, `state.md`, `status.md`,
  `backlog.md`, DR-83…DR-91.
- Open defects: **0 blocker / 0 major / 1 minor `D-07-F03-1`** (stale `/reviews` intro copy; no AC fails)
  → **fixed in F04, bound** (`B-07-10`, ruling A below); **1 note `N-2`** (weak F02 route pin) →
  `B-07-11`, owner **F04**.
- Next: **F04** (7C after-session review, next-morning follow-up, previous values + progress chart)
  plus the two bound F04 items: **`D-07-F03-1`** (this gate) and **`B-07-07`** (`HomePage` composition
  root, DR-91 B). Commit of F03 **AUTHORIZED** → `B-07-12`.

## Evidence summary (from the QA report, not re-run by PM)

- **AC-F03-1 … AC-F03-11 all PASS** (templates A/B/C from Appendix D with frozen spec and slug ids;
  template resolution + A/B/C picker storing the chosen `template`; prefill from the last live review's
  last completed set else template reps with an empty weight; set confirm/edit with an empty weight
  blocking confirm, add/remove renumbering `setNo`, 20-set ceiling; skip with each of the five reasons
  setting `skipped`+`skipReason` and clearing sets, un-skip restoring, reason-less skip refused by the
  shared schema; `repsInReserve` 0-4 / `extraSetsPossible` 0-3 exact, disabled with a visible reason
  until a `done` set; joint discomfort optional/null, area from `BODY_AREAS`, severity 0-10; draft
  upsert/restore/delete, edit keeps `id`/`createdAt` and advances `updatedAt`; interaction count
  **27 ≤ 40** pinned in the test name; 44 px / 375 px / keyboard / no colour-only / copy from
  `REVIEW_UI_EN`+`REVIEW_TRANSLATION_EN`; `?strength=` renders the session, pending list links strength
  rows to `/reviews?strength=`, foreign/unknown ids show the honest error and no form, route tree/nav
  byte-identical).
- QA owned **one** change only: the DR-88 pre-authorized additive pin in
  `tests/phase-07/f02-run-review/f02-source-pins.test.mjs` (+ `'strength'` in the exact top-level
  listing, `assert.deepEqual` kept, no other F02 pin touched; F02 guards `11/12 → 12/12` ×2). No
  QA-owned assertion edited, weakened or skipped; no production, config, lockfile or dev-owned file
  edited by QA.
- Suites: F03 Vitest **49/49 ×2** (11 files; cap 50/50), F03 `node --test` guards **16/16 ×2** (1 file,
  cap 15); affected: F01 suite **49/49**, F01+F02 runner **97/97** (13 files), `vitest --project apps/web
  src/reviews src/routes` **21 files / 278 tests**, DR-89 A guard **21/21 unedited** (`sessionForm.ts`
  imports only `@coach/shared` + `../draft` — no new zod importer), F02 guards **12/12 ×2** after the
  pin, `tests/f03/routes` 22/22, phase-06 F03/F04 guards 27/27, `tests/f06/component` 21/21.
- Root commands: `pnpm install --frozen-lockfile` 0 · `pnpm lint` **0** · `pnpm typecheck` **8** `Done`
  · `pnpm test` **107 files / 2580 tests** under `NODE_ENV` unset **and** `production` ·
  `pnpm format:check` 0 · `pnpm build` 0 (precache 8 entries / 956.11 KiB — bundle baseline moves again,
  folded into `B-07-09` for the single phase-end re-pin pass).
- Nothing weakened: no AC, threshold, tolerance or guardrail changed; no `packages/**` change, no new
  dependency, no new route/nav (DR-84), no `PlanPage.tsx` edit, `console.` 0 in `apps/web/src`,
  `tests/f01`/`f05`/`f07` untouched. The dev-reported stale QA pin (Known Gap 1) is **closed** by the
  single authorized additive re-pin above.

## Rulings (no AC violated, no rework)

| Item | Ruling |
|---|---|
| **`D-07-F03-1` (minor) — stale `/reviews` intro copy.** `REVIEW_UI_EN.reviewsPage.strengthPending` ("Strength reviews arrive in a later phase.", `apps/web/src/reviews/translation.ts:188`) is rendered unconditionally at `apps/web/src/routes/ReviewsPage.tsx:52` while strength rows now link to `/reviews?strength=<id>` and the session screen is reachable and used. Pinned by `apps/web/src/routes/pages.test.tsx:214` (+ that file's shared `/later phase/` paragraph arm) and indirectly kept green at `tests/f03/routes.test.mjs:165-176`. | **FIX AT F04, BOUND — not backlogged to wait, not deferred to the phase-end pass alone** → `B-07-10`, ruling A. No AC fails (F03's ACs pin behaviour, not the intro line), so F03 is ACCEPT and the rework loop stays 0; but a shipped screen must not claim the feature it just shipped is unshipped, and F04 already owns `ReviewsPage.tsx`, `translation.ts` and the Home follow-up card. |
| **QA N-1** (stale copy + affected pins not changed per card/DR-89 C) | **ACCEPT the note, DEFER the edit to F04** — F03 correctly neither removed nor reworded the key under DR-89 C; the removal/re-word is authorised for F04 only (ruling A). |
| **QA N-2** — weak F02 route pin: `pages.test.tsx:215` asserts `not.toContain('strength=<id>')` on `textContent` while the strength link lives in `href`, so it passes although the link exists | **ACCEPT; owner F04** — F04 edits exactly that block for `D-07-F03-1`, so it **tightens** the arm to assert the real `href` (`/reviews?strength=<id>`) instead of the vacuous `textContent` check, reporting before → after. If F04 does not land it, the single phase-end re-pin pass owns it. → `B-07-11`. |
| **QA N-3** — save split: F03 stages a new strength session (writes nothing, keeps the draft, says "Session log kept on this device.") because the shared `strengthReviewSchema` requires the F04 after-session block; editing an existing saved review writes and deletes the draft | **ACCEPT** — card §Risks/REQ-F03-7 as written; no after-session field invented, schema untouched (DR-83), F04 owns the new-record write (REQ-F04-2). |
| **QA N-4** — DR-89 A guard not edited (21/21) | **ACCEPT** — F03 added no second zod importer; no re-pin was due. |
| **QA N-5** — real browser (44 px / 375 px / tap timing) stays Phase 9 | **ACCEPT** — DR-85; `B-07-02` / `B-06-11`. |
| **Dev Known Gap 4** — set controls repeat per exercise (`Confirm set 1` exists once per exercise card); exercise name is the card `h3` | **ACCEPT AS-IS** — not a colour-only or keyboard defect and no AC fails; a future `aria-labelledby` binding to the heading is optional, recorded in `B-07-11`'s note scope only if F04 touches the shared control. |
| **Dev recorded defaults** (Appendix D lower bounds of a range, template C 3×10 loading-phase base; prefill order and `weightKg: 0` = empty input; unanswered `null` → `0`/`plannedReps` with `done:false`; out-of-range numbers passed through to the shared schema, never clamped; `addSet` copies the last confirmed set and refuses at 20; effort omitted while no set is done; skip-reason chrome labels not shared enum strings; draft restore order review → draft → prefill) | **ACCEPT as recorded** — no threshold, schema or AC moved; every default is fail-closed and schema-bounded. |

## Ruling A — `D-07-F03-1`: scope authorised to F04 (bound, `B-07-10`)

Binding on the F04 card, dev and QA (card Allowed Files + Amendment Log amended, DR-92):

1. **Production (F04 dev).** Remove the `reviewsPage.strengthPending` `<p>` from `ReviewsPage.tsx:52` and
   remove the key from `apps/web/src/reviews/translation.ts` — the **single, named exception** to
   DR-89 C's "no existing key removed", limited to `reviewsPage.strengthPending` and that one `<p>`. If a
   replacement intro line is wanted it is **accurate** for a user who can log and review strength
   sessions now, added as a **new additive key** in the same file (no second chrome file, no
   `REVIEW_TRANSLATION_EN` label duplicated, `formatReviewUi` for any interpolation). Unchanged: the one
   `h1` ("Reviews"), `reviewsPage.intro`, `pendingHeading`, `unknownReview`, the pending list, the
   `?review=`/`?strength=` routing, the route tree and the nav array.
2. **Pins (F04 dev, inside the same `pages.test.tsx` edit).** `apps/web/src/routes/pages.test.tsx`: the
   `ReviewsPage` table row's `paragraphs` count (2 → 1 if the `<p>` is removed) and the shared
   `/later phase/` paragraph arm, scoped so **`/` still asserts Home's own "Your training overview
   arrives in a later phase." sentence (`HomePage.tsx:108`) and `/plan`/`/settings`/not-found stay
   byte-identical**, while `/reviews` asserts the accurate copy instead (strictly equal or stricter; no
   assertion deleted outright, nothing lowered). Plus `B-07-11`: line 215's vacuous
   `not.toContain('strength=<id>')` on `textContent` becomes a positive `href` assertion
   (`/reviews?strength=<id>` present, `/reviews?review=<id>` present). `pages.test.tsx` is a DR-88
   pre-authorised dev-owned pin.
3. **Pins (F04 QA).** `tests/f03/routes.test.mjs:165-176` — the **`/reviews` arm only** may be re-pinned
   (DR-88 pre-authorisation: "REQ-F03-7 'arrives in a later phase' copy for `/` and `/reviews` only");
   `/plan`, `/settings`, not-found and the pinned `h1` per route stay byte-identical, and the route-path
   and nav-entry pins stay green unedited. Exact and additive/stricter only; **before → after diff** in
   the F04 QA test report.
4. **New F04 acceptance assertion.** `/reviews` renders **no** claim that strength is unshipped (the page
   main text contains no `later phase`), keeps exactly one `h1` and still renders `reviewsPage.intro`
   and the pending list; Home still carries its own honest overview placeholder.
5. **Nothing else moves.** No F03 REQ/AC/threshold changes, no `packages/**` change, no new route/nav,
   no second chrome file. F03's 49/49 suite stays green unedited: no F01/F02/F03 pin references
   `strengthPending` (gate check — `f03-source-pins.test.mjs` pins `reviewsPage.pendingHeading` and the
   Home card copy, not this key, and no key-set pin covers `reviewsPage`), so removing the copy breaks no
   F03 assertion. If any F03 assertion turns out to pin the sentence, F04 QA **stops and reports** — no
   silent edit.
6. If F04 cannot land it, the item reverts to the phase-end re-pin pass with a PM ruling — it does not
   reopen F03.

## Commit authorization (`B-07-12`)

F03 is **uncommitted at gate time** — all F03 evidence is working-tree evidence (F01/F02 commits have
landed: `c8beae6` F01, `c88d96f` F02, closing the commit half of `B-07-04`/`B-07-08`). Allowed on this
ACCEPT: orchestrator commits `phase-07: strength session logging [F03]` with **explicit paths only —
never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified), `.openidea/` (untracked) and
any `apps/web/.vite/` out:

`apps/web/src/reviews/strength/{templates.ts,templates.test.ts,sessionForm.ts,sessionForm.test.ts,StrengthSessionScreen.tsx,StrengthSessionScreen.test.tsx,ExerciseCard.tsx,ExerciseCard.test.tsx}`,
`apps/web/src/reviews/translation.ts` (additive `strengthSession` keys only),
`apps/web/src/routes/ReviewsPage.tsx`, `tests/phase-07/f03-strength-logging/**`,
`tests/phase-07/f02-run-review/f02-source-pins.test.mjs` (QA-only additive `'strength'` entry),
`docs/reports/phase-07/features/F03-strength-logging{,-dev-report,-test-report,-gate}.md`, and the PM
doc updates (`docs/reports/decisions.md`, `status.md`, `backlog.md`, `docs/reports/phase-07/{state,time-log}.md`,
`memory-bank/{activeContext,progress}.md`). No package/config/lockfile change belongs to this commit.

DR-88's phase-end items — one guard re-pin pass, one full Phase 01–07 regression, one fresh clone (F01,
F02 and F03 clone re-checks ride on it) — are **still owed** and not claimed here. Nothing closes the
phase, writes `OWNER_APPROVED.md`, merges or tags anything.

## Scope held

No `packages/**` change, no new dependency, no new route or nav entry (DR-84), no `PlanPage.tsx` edit,
`tests/f01`/`f05`/`f07` untouched, `console.` 0 in `apps/web/src`, no `any`, no HTML sink, no network,
no browser storage in the F03 modules. F04 starts from the amended F04 card
(`features/F04-strength-review-followup.md`: DR-89 C + **DR-92** amendments) with `B-07-07` and
`B-07-10`/`B-07-11` bound to it.
