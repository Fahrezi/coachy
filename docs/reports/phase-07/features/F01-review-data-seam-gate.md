# F01 Gate

- Result: **ACCEPT**
- Rework loop: **0** (none used; the phase's single budgeted rework is unspent)
- Evidence checked: `features/F01-review-data-seam.md` (REQ-F01-1…8, AC-F01-1…8, DR-89 amendment),
  `features/F01-review-data-seam-dev-report.md`, `features/F01-review-data-seam-test-report.md`,
  QA verdict **PASS** with commands and output excerpts.
- Open defects: **none** (0 blocker / 0 major / 0 minor). QA's 7 notes ruled below.
- Next: **F02** (7B run review flow). Commit of F01 **AUTHORIZED** → `B-07-04`.

## Evidence summary (from the QA report, not re-run by PM)

- AC-F01-1 … AC-F01-8 **all PASS** (fake store/provider seam; 11 methods → one adapter call each on the
  right collection with rejection identity; draft round-trip, `targetKey` grammar, 13 malformed envelopes +
  10 junk rows refused, 200-char/control-char sanitation; `zonedInstantFromLocalDate` Jakarta/UTC/Kathmandu/
  DST/leap-day/invalid → `RangeError`; pending matrix incl. the exact 12 h boundary, 7-day window ±1 ms,
  tombstone/ad-hoc/ordering; card title + badge count + `late` word + `?review=`/`?strength=` links, empty
  line, 44 px, no color-only; labels only from `REVIEW_UI_EN`/`REVIEW_TRANSLATION_EN`; `<script>` title as
  text, `console.` count **0** in `apps/web/src`, no HTML sink, no network).
- DR-89 executed as authorized: `tests/f04/source-guards.test.mjs` zod importer set **3 → 4** exact paths
  (`deepStrictEqual` kept, other assertions byte-identical, red→green re-measured 20/21 → 21/21); QA-owned
  `pnpm lint` red fixed with the control-character coverage preserved as a code-point predicate;
  `pnpm format:check` **0**. `tests/f01`/`f05`/`f07` **not edited** and green by themselves.
- Root commands: `pnpm install --frozen-lockfile` 0 · `pnpm lint` **0** · `pnpm typecheck` **8** `Done` ·
  `pnpm test` **96 files / 2453 tests** under `NODE_ENV` unset **and** `production` · `pnpm format:check` 0 ·
  `pnpm build` 0 (precache 8 entries / 910.01 KiB). Feature + directly affected suites:
  `vitest --project apps/web src/reviews src/routes` **10 files / 151 tests**, phase-07 runner
  **49/49 ×2** (cap 50), `node --test` guards **16/16 ×2** (2 files, cap 15),
  `tests/f03/routes` + `tests/f04/*` + `tests/f06/component` **165/165**, `tests/f04/home-page` 27/27,
  phase-06 pins 23/23.
- Nothing weakened: no AC, threshold, tolerance or guardrail changed; no test deleted, skipped, narrowed or
  retried to green; DR-88's phase-end items (one guard re-pin pass, one full regression, one fresh clone)
  are **still owed** and are not claimed here.

## Note rulings (no AC violated, no rework)

| Note | Ruling |
|---|---|
| **N-1** DR-87 wording vs. resolution: at `anchor + 12 h + 1 ms` the card says `late` while `computeLateByHours` stores `12` | **ACCEPT AS-IS** (mismatch window < 18 ms, only at the stored 2-dp resolution; `isLate` is exact per REQ-F01-5 and AC-F01-5, the value comes from the shared read-only helper which DR-83 forbids editing) → **`B-07-05`**. Revisit only if the owner wants the label derived from the stored number. |
| **N-2** two-pass `Intl` on a DST switch at local midnight (`America/Santiago` `2026-09-06` → window opens 1 h early) | **ACCEPT AS-IS** — inherent to the card-mandated algorithm, no test zone affected, DR-87's noon anchor is the recorded default (B-07-01) → **`B-07-06`**, owner **Phase 9/10** when real session times replace the noon anchor. |
| **N-3** `HomePage` calls `getBrowserReviewServices()` in the render body (`HomePage.tsx:78`) | **ACCEPT, with a bound follow-up** — the singleton is lazy and Dexie defers a missing IndexedDB to the first async `open()`, so the honest "unavailable" line covers the path and no AC fails; the page impurely creates a DB wrapper during render, so **F02 owns moving it into the provider/effect** when `/reviews` shares the composition root → **`B-07-07`**. |
| **N-4** `f01-dom.tsx` resolves the provider/hook by shape | ACCEPT AS-IS (fails loud on a rename, never a silent pass; QA-owned asset, no production coupling). |
| **N-5** working tree also carries modified `.commandcode/taste/taste.md` + untracked `.openidea/` | ACCEPT — neither is F01; carried into the commit instruction (`B-07-04`, explicit paths only). |
| **N-6** `time-log.md` not appended by QA | ACCEPT — PM-owned; logged by PM this gate (no duration invented). |
| **N-7** no stale pins left by F01 | ACCEPT — the one authorized re-pin is applied; the phase-end re-pin pass (DR-88) still runs after F04. |

## Commit authorization (`B-07-04`)

F01 is **uncommitted at gate time** — all F01 evidence is working-tree evidence. Allowed on this ACCEPT:
orchestrator commits `phase-07: review data seam, drafts, pending derivation, Home card [F01]` with
**explicit paths only — never `git add -A`**, keeping `.commandcode/taste/taste.md` (modified) and
`.openidea/` (untracked) out: `apps/web/src/reviews/{store,draft,pending,services,translation,
HomeReviewCards}.ts(x)` + colocated tests, `apps/web/src/routes/{HomePage.tsx,HomePage.test.tsx}`,
`apps/web/src/source-scan.test.ts`, `tests/f04/source-guards.test.mjs` (DR-89 A),
`tests/phase-07/f01-review-data-seam/**`, `tests/fixtures/phase-07/**`, the F01 reports (card, dev report,
test report, this gate) and the PM doc updates. The F01 fresh-clone re-check rides on the **one** phase-end
clone (DR-88), together with the Phase 7 regression.

## Scope held

No `packages/**` change, no new route or nav entry (DR-84), no new dependency, no `PlanPage.tsx` edit, no
`tests/f01`/`f05`/`f07` edit, `console.` still 0 in `apps/web/src`. F02 starts from the F02 card
(`features/F02-run-review.md`, DR-89 C amendment included).
