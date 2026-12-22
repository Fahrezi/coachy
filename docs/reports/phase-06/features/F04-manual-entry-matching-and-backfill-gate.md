# F04 Gate — Manual entry, planned-session matching (done/partial/missed) and backfill

- Result: **ACCEPT**
- Rework loop: **0/3** (the phase's one budgeted rework stays spent and closed on F02 — DR-78/DR-79;
  F04 consumed none; not blocked)
- Evidence checked: card `F04-manual-entry-matching-and-backfill.md` (AC-F04-1 … AC-F04-12), dev report,
  test report (verdict **PASS WITH NOTES**), QA-reproduced commands, QA-owned fix diffs
  (`QA-06-F04-1` … `QA-06-F04-3`), guard re-pin diffs (dev `pages.test.tsx`, dev `source-scan.test.ts`,
  QA `f03-plan-page.acceptance.test.tsx`)
- Open defects: **none** — 0 blocker / 0 major / 0 minor. Notes **N-1 … N-7** ruled in §2; `N-3` and
  `N-4` are **phase-end obligations**, not F04 defects
- Next: **all four Phase 06 features accepted** → phase end: one guard re-pin pass (`N-3`/`N-4` +
  `B-06-03`), bundle baseline re-pin, **one** full regression + **one** fresh clone, PM closeout
  (`phase-report.md` + `phase-gate.md`)

## 1. Evidence (accepted as sufficient)

- **AC-F04-1 … AC-F04-12 all PASS**, each with a reproduced command and an output excerpt naming the
  assertion (manual draft → `distanceM 10 500`, `movingTimeS 2 730`, zone-correct
  `startTime 2026-12-05T07:05:00.000Z`, note 200 accepted / 201 **refused not truncated**; one stored
  record `source 'manual'`, `fileSha256 null`, `laps []`, `localDate` from the injected Jakarta zone,
  resolved `plannedSessionId`; 2020 backfill accepted, +6 min refused; duplicate within ±5 %/±5 min
  refused with **zero writes**; 7 000 `done` / 6 999 `partial` / 3 000 `partial` / 2 999 `missed` on a
  10 000 m plan; `17:30Z` → `2026-12-23` Jakarta vs `2026-12-22` UTC with the matching session; past
  `missed`, today/future `pending`, strength always `pending`; derived-on-read flip `missed → done` with
  **only `activities` written** over the real F01 store; linked-wins + no double count; ×3 deep-equal
  determinism with inputs unmutated and `weekNo`/`date`/`id` order; status words render as text with
  zero `on*` attributes; no `fetch`/Web Storage/`console.` in any F04 module).
- **Suites**: F04 QA suite **40/40** (×3), F04 guards **15/15** with zero `not ok` (×2), whole Phase 06
  runner **27 files / 142 tests** (×3), new route test **4/4** (×3), `pnpm exec vitest run --project
  apps/web` **33 files / 456 tests**, `tests/f01` **78/78**, `tests/f02` **38/38**, `tests/f07` **56/56**.
- **Gauntlet (QA-reproduced)**: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck`
  **8** `Done`, `pnpm test` **90 files / 2352 tests** under `NODE_ENV` unset **and** `production`,
  `pnpm format:check` **0** (was 7 red QA-owned untracked files before QA's whitespace-only fix),
  `pnpm build` 0 (`parse.worker-*.js` 362.21 kB, `index-*.css` 8.41 kB, `index-*.js` 551.86 kB │ gzip
  174.29 kB, precache 8 entries / 901.53 KiB — re-pinned once at the phase end).
- **Dev-report reds explained**: the pre-fix 37/40 came from **QA-owned** assets (a wrong fixture date, an
  unsatisfiable serialization assertion, the F03 page pin) — fixed in-pass, see §3; the dev's
  `pnpm format:check` red was QA-owned untracked files only (scoped check on `apps/web/src` clean).
  Neither is a product defect.
- **Caps (execution rules §2 / DR-76 item 4)**: **40/40** Vitest acceptance tests (cap 40, exactly at the
  cap — `N-5`), 3 guard files / 15 assertions (cap 10 files); no mutation testing, no per-feature clone,
  no per-feature root gauntlet. Caps held.

## 2. Rulings on the QA notes

| Note | Ruling |
|---|---|
| **N-1** `selectPlan` extra export | **RATIFIED as a card clarification (DR-81 A).** The card fixes one `Plan \| null` for matching but not which record wins when several plans exist, so the one definition lives in `ImportPanel.tsx` and is shared by the save link **and** the page's derived read: `selectPlan(plans) = the most recently updatedAt plan, lowest id on an exact tie` (both fields are schema-required). It is deliberately **not** in `match.ts` so that module keeps exactly the card's two functions and four constants, and it adds **no** clock, I/O or storage access. Rejected alternatives: an inline duplicate in `PlanPage` (two rules for one decision) or moving it into `match.ts` (breaks the card's module contract and the purity pins). Card updated post-gate (§Interface Contract). |
| **N-2** "notes rendered as text" has no F04 surface | **ACCEPT AS-IS, property re-affirmed, path carried.** AC-F04-12's substance is proven at the two surfaces that exist (draft keeps the payload verbatim with C0/C1 stripped by the shared schema; every F04 module is free of `innerHTML`/`outerHTML`/`dangerouslySetInnerHTML`) plus the rendered-as-text half on the session title in `MatchSummary`. **Not waived**: the note-render check is appended to `B-06-11`, whose owner is the **Phase 9** activity/detail surface — the first screen that displays a note must render it as text and pin it. |
| **N-3** stale guard pins unchanged (DR-80 N-4) | **DEFERRED TO THE ONE PHASE-END RE-PIN PASS — binding, not an F04 defect.** F04 changed no manifest/lockfile (`git status` confirms) and QA touched none of those files; the reds predate F04. Outstanding: `tests/f03/package-contract` **2**, `tests/f03/source-guards` **2**, `tests/f04/source-guards` **2**, `tests/f05` **1**, `tests/f06` **1** plus `B-06-03`. All must be **green with zero `not ok` before the Phase 06 gate** (`B-01-06` precedent) under DR-76 item 2/3 (exact, additive, before → after reported). `match.ts`'s extra `@coach/shared` **type-only** import is the same offender class the guards already report, so no count moved — the re-pin pass must cover it too. |
| **N-4** bundle baseline due at phase end | **ACCEPTED AS THE PLAN.** DR-76 item 5: one measured re-pin at the phase end, never waived. Measured now: worker chunk **362.21 kB**, main **551.86 kB** (+10.96 kB; Vite >500 kB advisory), CSS **8.41 kB**, precache **8 entries / 901.53 KiB**. The size review stays with `B-01-10`/`B-06-12`; no test pins a byte count. |
| **N-5** Vitest cap reached exactly (40/40) | **CAP HELD — no increase, no seeded sweep in Phase 6.** The card's planned test for AC-F04-10 is the ×3 determinism/immutability block (green, 27 cases), which satisfies AC-F04-10 as written; a large seeded property sweep would need both a cap raise and a new card, and the execution rules (§2, §6) forbid extra sweeps. Recorded as `B-06-14` (candidate QA-infra card, no Phase 6 action). QA's last slot correctly went to the only uncovered AC (AC-F04-8 route-level derived read). |
| **N-6** dev-owned test audit | **ACCEPTED.** `pages.test.tsx` is the card's pre-authorized exact `PlanPage` re-pin (paragraphs 2 → 3, buttons 0 → 1 with the exact label) and the other four pages moved from a button **count** to an exact **label array** (stricter); `source-scan.test.ts` additive (+3 required paths, +5 pin blocks, `−0` existing); `ImportPanel.test.tsx` idle pin 0 → exact `['Enter a run manually']` + 2 new tests. Nothing skipped, focused or loosened; no `tests/**` file touched by the developer. |
| **N-7** `settings.timezone` still unread | **ACCEPT AS-IS.** The page/form use the runtime zone through the injected seam, exactly as at F03; DR-75 item 6 already assigns reading `settings.timezone` to the Settings UI card. No F04 action. |

## 3. QA-owned fixes accepted (`QA-06-F04-1` … `QA-06-F04-3`)

Accepted as **QA test-asset corrections** (`DR-69 E` class): the first run was 37/40 with three reds, all
traceable to QA-authored assets, none to product behaviour — **no rework loop consumed**, nothing lowered.

- **QA-06-F04-1** — `f04-match-backfill` built the uncovered-session fixture at `2026-12-07` with
  `TODAY = 2026-12-06`, i.e. a *future* session expecting `missed`; REQ-F04-6 (and the suite's own
  AC-F04-7 case) give today/future `pending`, which is what `match.ts` returned. Fixture re-pointed to
  `PAST_DATE` plus **two added** assertions (`activityIds []`, `ratio null`). Strictly stronger.
- **QA-06-F04-2** — the AC-F04-12 assertion `outerHTML not.toMatch(/onerror=alert/i)` was
  **unsatisfiable**: HTML serialization escapes only `< > & "`, so an inert text node keeps
  `onerror=alert(1)` contiguous. Replaced by the property that matters (no `on*` attribute on any
  element, `[onerror],[onload],[onclick]` empty, one `li`, payload inside its `span`), every previous
  assertion kept. Strictly stronger.
- **QA-06-F04-3** — the F03 page pin (`2` paragraphs / `0` buttons) was legitimately broken by F04's
  derived summary + reveal control; re-pinned to **3** paragraphs with each text asserted and **1** button
  with the exact label. Not in the card's byte-identical list (DR-76 item 3); the pin is now textual
  rather than numeric and consistent with the dev `pages.test.tsx` re-pin.

## 4. Ratification — `selectPlan` (DR-81 A; card updated post-gate)

```ts
// apps/web/src/import/ImportPanel.tsx  (additive export, ratified)
export function selectPlan(plans: readonly Plan[]): Plan | null;
// most recently updatedAt; exact tie -> lowest id; empty -> null
```

- **Same definition for both call sites**: the save link (`saveActivityDraft` → `resolvePlannedSessionId`)
  and the `PlanPage` derived read — one rule, no divergence.
- **Constraints kept**: no clock, no I/O, no React, no storage access; `match.ts` still exports exactly
  `DONE_RATIO`, `PARTIAL_RATIO`, `SessionStatus`, `SessionMatch`, `matchActivities`,
  `resolvePlannedSessionId`.
- **No AC changed**; nothing asserted lower than the card. REQ-F04-4's "the plan" is now precisely
  defined and QA's single-plan suites remain valid.

## 5. Guard re-pins used (pre-authorized, DR-76 item 2)

- `apps/web/src/routes/pages.test.tsx` (dev, REQ-F04-9): `PlanPage` paragraphs **2 → 3**, idle buttons
  **0 → 1** (exact `Enter a run manually`); Home/Reviews/Settings/NotFound byte-identical and strictified
  to a label array.
- `apps/web/src/source-scan.test.ts` (dev): additive only, 22 → 27 pins; no existing assertion relaxed.
- `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` (QA, `QA-06-F04-3`): the one pin F04
  breaks, textual and stricter.
- `tests/f03/**`, `tests/f06/**`, `tests/f07/**`, `tests/f01`, `tests/f02`, `tests/f04`, `tests/f05`,
  `tests/phase-02…05/**`: **byte-identical** — their reds are the pre-existing `N-3` pins.

## 6. Commit authorization

**F04 commit is AUTHORIZED** (`B-06-13`): `phase-06: manual entry, session matching and backfill [F04]`,
**explicit paths only, never `git add -A`** so `apps/web/.vite/`, `.openidea/` and the pre-existing
`.commandcode/taste/taste.md` modification stay out. In: `apps/web/src/import/{match,ManualEntryForm,
MatchSummary}{,.test}.ts(x)`, `apps/web/src/import/ImportPanel{,.test}.tsx`,
`apps/web/src/routes/{PlanPage,PlanPage.test,pages.test}.tsx`, `apps/web/src/source-scan.test.ts`,
`tests/phase-06/f04-manual-entry-matching/**`, `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`
(QA re-pin), the F04 reports (card, dev report, test report, this gate) and the PM doc updates.
**Out**: `apps/web/package.json`, `pnpm-lock.yaml`, `packages/**`, any root config/script, any other
`tests/**`. No per-feature clone (DR-76 item 5).

## 7. Carried to the phase end (all four features accepted)

1. **One guard re-pin pass** — `N-3` (five enumerated families + `B-06-03` + the `match.ts` type-only
   import), exact/additive/stricter, before → after reported, **green with zero `not ok`**.
2. **Bundle baseline re-pin** (`N-4`, DR-76 item 5): worker 362.21 kB, main 551.86 kB, CSS 8.41 kB,
   precache 8 / 901.53 KiB — recorded once, never waived.
3. **One full Phase 01–06 regression** (build-bearing suites sequential, `--test-concurrency=1`; phase-02
   Vitest runner isolated, `B-02-22`/`B-05-03` class) **and one fresh `git clone`** at the final Phase 06
   commit, closing `B-06-04` (F01), `B-06-08` (F02), `B-06-09` (F03) and `B-06-13` (F04).
4. Then PM closeout: `phase-report.md` + `phase-gate.md`, `status.md`, `memory-bank/**`, and
   `state.md` → `awaiting_owner`. **No `OWNER_APPROVED.md`, no merge, no tag, no deploy.**
