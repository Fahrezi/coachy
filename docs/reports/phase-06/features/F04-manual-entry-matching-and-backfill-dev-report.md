# F04 Developer Report

## Task

F04 — Manual entry, planned-session matching (done/partial/missed) and backfill
(`docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill.md`), under the Phase 06 plan
and DR-74/75/76 (plus DR-77…DR-80 for the phase's current state).

## Files Changed

Added (all in the card's Allowed Files):
- `apps/web/src/import/match.ts` (+ `match.test.ts`) — REQ-F04-4/5/6, the pure matcher: `DONE_RATIO 0.7`,
  `PARTIAL_RATIO 0.3`, `SessionStatus`, `SessionMatch` (with `weekNo`), `matchActivities`,
  `resolvePlannedSessionId`. No clock, no randomness, no I/O, no React, no `await`/`Promise`; inputs are
  never mutated (copies for every sort); output ordered `weekNo` → `date` → `id` by code-unit compare
  (locale independent).
- `apps/web/src/import/ManualEntryForm.tsx` (+ `.test.tsx`) — REQ-F04-1/3/10: exactly the seven fields
  (local date+time, distance km, duration `mm:ss`/`h:mm:ss`, avg HR, RPE 1–10, pain flag, notes ≤ 200),
  `activityDraftSchema` validation (fail closed, no truncation), 5-minute future limit, no lower date
  bound, `role="alert"` field errors, 44 px labelled controls. Reads `now`/`timeZone` from the injected
  services; builds the `datetime-local` → UTC conversion itself (no `new Date(`) so the module owns no
  clock.
- `apps/web/src/import/MatchSummary.tsx` (+ `.test.tsx`) — REQ-F04-7: one text row per planned session
  with `Done`/`Partial`/`Missed`/`Planned`, the local date, the planned km and, when a ratio exists, the
  matched km and percentage (floored, so a `Partial` never reads `70%`). No `<a>`, no `<table>`, no fixed
  pixel width, no `dangerouslySetInnerHTML`.
- `apps/web/src/routes/PlanPage.tsx` was modified (below); `apps/web/src/routes/PlanPage.test.tsx` is new
  (8 tests: page contract, derived-on-read missed/planned, manual save with the resolved link, duplicate
  refusal, backfill, field error, offline/silent).

Modified:
- `apps/web/src/import/ImportPanel.tsx` — the shared save call and the `resolvePlannedSessionId` wiring
  only: new exported `saveActivityDraft({ draft, store, now, timeZone })` (re-read activities →
  `findDuplicate` → read plans → `selectPlan` → `resolvePlannedSessionId` → `buildActivityRecord` →
  exactly one `store.saveActivity`), new exported `selectPlan(plans)`, an additive `onSaved?` prop, and the
  manual entry path (one reveal control + `<ManualEntryForm />` + bounded `role="status"`/`role="alert"`
  feedback) mounted inside the existing section so both entry points share one save. File-flow behaviour,
  messages and the state machine are unchanged.
- `apps/web/src/routes/PlanPage.tsx` — REQ-F04-8/9: keeps the single `<h1>Plan</h1>`, the placeholder
  paragraph, no anchor and no second main; adds the derived read (`store.listActivities()` +
  `store.listPlans()` on mount and after **every** save → `matchActivities` with
  `today = deriveLocalDate(now(), timeZone)`) and `<MatchSummary />`. Optional `services` prop (default
  = the browser wiring) so the page stays the composition root and is testable.
- `apps/web/src/routes/pages.test.tsx` — the card's pre-authorized **exact** `PlanPage` re-pin
  (REQ-F04-9; details in the table below). The other four pages keep their measured values.
- `apps/web/src/source-scan.test.ts` — **additive** pins only (3 required paths + 5 new positive pins);
  no existing assertion relaxed or removed.
- `apps/web/src/import/ImportPanel.test.tsx` — colocated dev test updated for the reveal control (the idle
  panel now has exactly one button) + 2 new tests for the manual path.

Not touched: no `tests/**`, no `e2e/**`, no fixtures, no manifest/lockfile, no config, no `packages/**`,
no PM doc, no `.env`/secret, no git command.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run --project apps/web           # F04 colocated suites (456 tests)
pnpm exec vitest run --config tests/phase-06/vitest.config.ts          # QA acceptance suites
node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs
pnpm lint && pnpm typecheck && pnpm test && pnpm format:check && pnpm build
```

## Tests Added

Colocated Vitest (dev-owned, 50 new tests; 4 new files + 2 rows in an existing file):
- `match.test.ts` (22): the 7000/6999/3000/2999 band matrix on a 10 000 m plan; past→`missed` vs
  today/future→`pending` with `ratio null` when nothing matched; a past `<30 %` run still lists its
  activity id; 2- and 3-activity same-day summation (exactly 0.7 → `done`); strength always `pending`
  (with a same-day activity present); `plannedDistanceM === 0` pending → done when linked, ratio `null`
  both ways; linked-wins and no double counting of another session's activity; other-local-date isolation;
  three-call determinism + `structuredClone` immutability; `weekNo`/`date`/`id` ordering; `null` plan;
  and the `resolvePlannedSessionId` matrix (no plan / uncovered / strength-only → `null`, closest planned
  distance, tie → lowest id in both plan orders, inputs unmutated).
- `ManualEntryForm.test.tsx` (14): the seven labelled controls; one complete draft in stored units with
  the zone conversion (`06:30` Jakarta → `23:30Z` the previous day); both duration spellings; optionals
  `null`; empty form names the three required fields; missing-distance isolation; RPE 0 and 11; note
  200/201 (refused, never truncated); future +6 min refused / +4 min accepted; 2020 backfill accepted;
  non-numeric distance and empty date refused; script payload kept as text and control characters stripped
  by the shared schema; 44 px + labelled + no fixed width; busy disables the save.
- `MatchSummary.test.tsx` (6): all four status words with date, planned and matched distance; the empty
  state; no link/table/img/fixed width; a hostile title rendered as text (`[onerror]` count 0); control
  characters kept as text.
- `PlanPage.test.tsx` (8): one `h1` `Plan`, no `<a>`, no `<main>`, no `<table>`; derived `Missed`/`Planned`
  on mount with zero writes; the empty state; a manual save writing **one** schema-valid record
  (`source 'manual'`, `fileSha256 null`, `laps []`, injected-zone `localDate`, resolved
  `plannedSessionId`) and flipping the row to `Done` while the plan record stays byte-identical;
  duplicate refusal with no write; 2020 backfill with `plannedSessionId null`; the future-date field
  error; no `fetch` and no console output through a save.
- `ImportPanel.test.tsx` (+2): the idle panel offers exactly the reveal control; the manual form saves one
  record through the shared call.
- `source-scan.test.ts` (+5 additive pins, 22 → 27): required paths; `match.ts` purity (no clock/
  randomness/`Intl`/I/O); no `plans` write and no status field/assignment; the form validates with the
  shared schema and writes nothing; the four UI status words live in exactly one module; the route derives
  "missed on open" from `deriveLocalDate(now(), timeZone)` and re-reads instead of mutating.

Page pin before → after (REQ-F04-9, measured; `apps/web/src/routes/pages.test.tsx`):

| Pin | Before | After |
|---|---|---|
| `PlanPage` paragraphs | 2 | **3** (placeholder + panel hint + empty match summary) |
| `PlanPage` buttons (idle) | 0 | **1** — `Enter a run manually` (exact text now asserted, not just a count) |
| `HomePage` / `ReviewsPage` / `SettingsPage` / `NotFoundPage` | 1 paragraph, 0 buttons (Settings DEV: 1 `Load demo profile`) | unchanged (button list now compared as an exact array — stricter) |

Pinned user-visible strings: field labels `Date and time`, `Distance (km)`, `Duration (mm:ss or h:mm:ss)`,
`Average heart rate (bpm)`, `RPE (1-10)`, `Pain flag`, `Notes`; buttons `Enter a run manually`,
`Save run`, `Saving…`; manual heading `Add a run manually`; summary heading `Session matches`; empty state
`No planned sessions to match yet.`; status words `Done`, `Partial`, `Missed`, `Planned`; the future-date
error `Start time cannot be more than 5 minutes in the future`; success `Activity saved.`; field-error
prefix `<path>: <message>`; duplicate prefix `Already imported for ` (unchanged, shared with F03).

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 490ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS, **8** `Done` | `apps/web typecheck: Done` + api, shared, storage, fitness, planner, coach-engine, agent |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files  90 passed (90)` / `Tests  2352 passed (2352)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files  90 passed (90)` / `Tests  2352 passed (2352)` |
| `pnpm exec vitest run --project apps/web` | PASS | `Test Files  33 passed (33)` / `Tests  456 passed (456)` |
| `pnpm format:check` | **FAIL — none of my files** | `Code style issues found in 7 files` — all 7 are QA-owned untracked `tests/phase-06/f04-manual-entry-matching/**`. Scoped check `pnpm exec prettier --check apps/web/src` → `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/parse.worker-BP9TrwTQ.js 362.21 kB` / `dist/assets/index-B0O6iQo_.css 8.41 kB` / `dist/assets/index-CmnpzTuw.js 551.86 kB │ gzip 174.29 kB` / `precache 8 entries (901.53 KiB)` / `Done` |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts` | 138 pass / **3 fail** (see Known Gaps) | `Test Files  3 failed \| 24 passed (27)` / `Tests  3 failed \| 138 passed (141)`; F04 files only: `6 files, 37 passed / 2 failed` |
| `node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs` | PASS, zero `not ok` | `# tests 15` / `# pass 15` / `# fail 0` |
| `node --test --test-concurrency=1 tests/f03/{routes,viewport,source-guards}.test.mjs` | 49 pass / 2 fail — **unchanged from F03** | `# tests 51 / # pass 49 / # fail 2`; the same two pre-existing offenders (`@coach/*` in `import/activity.ts`, `zod` in `import/parse/schema.ts`) — the stale pins DR-80 N-4 deferred to the phase-end pass. `match.ts` adds a third `@coach/shared` **type-only** import of the same class; the guard reports the first offender only, so the count is identical. |

Baseline deltas: root `pnpm test` 86 files / 2295 tests (F03) → **90 files / 2352 tests** (+4 files,
+57 tests: 50 colocated + 5 source pins + 2 ImportPanel). Build: CSS `8.01 → 8.41 kB`, main
`540.90 → 551.86 kB`, worker chunk unchanged `362.21 kB`, precache `890.45 → 901.53 KiB` (DR-76 item 5
re-pins the baseline once at the phase end).

## Assumptions

1. **Where the manual form lives.** The card's Allowed Files grant `ImportPanel.tsx` "the shared save call +
   `resolvePlannedSessionId` wiring", and QA's F04 suites drive the manual save through `<ImportPanel />`
   alone, so the form is mounted inside the import section behind one reveal control
   (`Enter a run manually`). `PlanPage` mounts the panel and owns the derived read. The reveal falls inside
   QA's `openManualEntry` contract (fields visible **or** one reveal control).
2. **`ReactElement` instead of `JSX.Element`** for the component return types: `@types/react` 19 removed the
   global `JSX` namespace and every existing `apps/web` component returns `ReactElement` (same as F03).
3. **`selectPlan` (additive export in `ImportPanel.tsx`)** = the most recently `updatedAt` plan, lowest `id`
   on an exact tie. The card fixes one `Plan | null` for matching but not which record wins when several
   exist; one definition is shared by the save link and the page's derived read, and it is deliberately
   **not** in `match.ts` so that file keeps exactly the card's two functions and four constants.
4. **`ratio` is `null` when nothing matched** (as well as when `plannedDistanceM === 0`): QA's AC-F04-7
   pins `[null, null, null]` for three sessions with no activity, and "no matched distance to report" is
   the honest reading. Below-30 % with activities present still reports its ratio (`0.2999`).
5. **`plannedDistanceM === 0`** is `pending` with no matched activity and `done` with one, `ratio null`
   both ways (REQ-F04-6 last sentence, read as overriding the date rule).
6. **The manual start time is not pre-filled.** An empty `datetime-local` field is a required-field error;
   nothing is guessed from the clock, which also keeps the 5-minute future rule honest.
7. **`utcInstant` formats the instant from its UTC wall-clock parts** instead of `new Date(...).toISOString()`,
   because the F04 purity pin forbids `new Date(` in the components (the module owns no clock). Covered by
   the exact-instant assertions in `ManualEntryForm.test.tsx` (`23:30:00.000Z`, `00:04:00.000Z`).
8. **The form keeps its values after a save or a refusal** (the form has no result channel in the card's
   props): a refusal stays editable in place, and a second identical save is refused as a duplicate.
9. **Manual feedback keeps the form on screen**; the file flow's `error` state (which replaces the picker
   with `Start over`) is untouched, which is why the manual path has its own bounded message state.
10. **`busy` disables the manual controls** during a save; the file flow's own states are unchanged.
11. `deriveLocalDate(now(), timeZone)` failing (an unusable zone) or a store that cannot be read leaves the
    derived list empty and silent — no invented status, no storage-error echo (fail closed).

## Known Gaps

1. **QA defect (AC-F04-8 fixture, `f04-match-backfill.acceptance.test.ts`).** `leaves a session missed while
   the plan does not cover the activity date` builds the uncovered plan with
   `{ id: 'A1', date: '2026-12-07' }` while `TODAY` is `2026-12-06`, then expects `'missed'`. REQ-F04-6 and
   the same suite's own AC-F04-7 test (`FUTURE_DATE = 2026-12-20` → `pending`) both say a session dated
   today or later is `pending`. The implementation follows the card; the fixture looks like it meant
   `PAST_DATE`. **Red: 1 test.**
2. **QA defect (AC-F04-12 assertion, `f04-match-summary.acceptance.test.tsx`).** The test asserts both
   `container.textContent` **contains** `</script><img src=x onerror=alert(1)>` and
   `container.outerHTML` does **not** match `/onerror\s*=\s*["']?alert/i`. Those are mutually exclusive:
   HTML serialization escapes `<`, `>`, `&`, `"` only, so a text node keeps `onerror=alert(1)` contiguous in
   `outerHTML`. Satisfying it would require splitting a session title across elements — a special-case for
   one test input — so it is reported instead. Suggested fix (same test, strictly stronger): assert
   `querySelectorAll('[onerror], [onload], [onclick]')` is empty plus the existing `script`/`img`/`svg`
   checks. **Red: 1 test.** My colocated test asserts exactly that (`[onerror]` count 0, payload present as
   text).
3. **F03 page pin now stale (QA-owned, expected).** `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`
   `AC-F03-11 … renders the import panel in the pinned idle shape` pins 2 paragraphs / 0 buttons; F04 makes it
   3 paragraphs / 1 button (`Enter a run manually`); `paragraphs[0]` still matches `/later phase/`,
   `paragraphs[1]` still matches `/FIT, GPX or TCX/` and `label[for="import-file"]` is still `Activity file`.
   It is not in the card's byte-identical list (DR-76 item 3 — the feature's own QA updates the pins it
   breaks). **Red: 1 test.**
4. **`pnpm format:check` is red only on QA-owned untracked files** (`tests/phase-06/f04-manual-entry-matching/**`,
   7 files created in this workspace while F04 was being built). My scope is Prettier-clean; I did not touch
   `tests/**`.
5. **Two pre-existing `tests/f03` reds unchanged** (`@coach/*` scope guard, `zod` scope guard) — the stale
   pins DR-80 N-4 deferred to the single post-F04 QA re-pin pass. My new `match.ts` carries a `@coach/shared`
   **type-only** import of the same class; the guard reports the first offender and the count is identical
   (49/2 before and after).
6. **Bundle re-pin due at the phase end** (DR-76 item 5): main `+10.96 kB`, CSS `+0.40 kB`, precache
   `+11.08 KiB`; not re-pinned here.
7. **jsdom hosts neither IndexedDB nor `Worker`**, so the page's derived read is covered through the injected
   store in `PlanPage.test.tsx` and by source pins; the bare-page route contract is covered by QA's
   `f04-plan-page` suite. The real adapter path is carried debt `B-06-11` (DR-80 item 3).
8. **`settings.timezone` is still not read** (DR-75 item 6 puts it first once settings exist); the provider
   uses the runtime zone, as at F03.
9. `docs/reports/phase-06/time-log.md` shows as modified in `git status`; I did not edit it (pre-existing /
   PM-owned).

## Safety-Critical Code To Review

- **Matching band + missed derivation** (`match.ts`): the `0.3`/`0.7` boundaries are integer-meters-over-integer-meters
  (6999/10000 stays `partial`), a `<30 %` past run is `missed` **with** its activity listed, strength is
  never judged here, and the result is a pure function of `(plan, activities, today)` — no clock, no
  mutation, deterministic ordering. Adversarial coverage: linked-vs-unlinked double counting, a session
  whose only activity belongs to another session, a zero-distance session, an exact tie on planned
  distance, and a `27`-case determinism/immutability block.
- **Shared save call** (`saveActivityDraft`): duplicate re-checked against a fresh read on **every** attempt
  (file and manual), zero writes on refusal, exactly one `saveActivity`, one identity/clock/`localDate` per
  save, the resolved link derived from the built record so `resolvePlannedSessionId` stays the only
  definition. Verified for the manual path by QA's AC-F04-4 and my `PlanPage.test.tsx`.
- **Backfill / future bound** (`ManualEntryForm`): no lower date bound (a 2020 run is accepted), a start
  more than 5 minutes ahead is a field error (strict `>`), a DST-gap or unknown zone or unparseable value
  fails closed, and the wall clock is interpreted in the injected IANA zone — never the host zone.
- **Derived, never stored** (`PlanPage`): statuses are recomputed from `listActivities()` + `listPlans()` on
  mount and after every save; there is no `plans` write path in `apps/web` at all (pinned by QA's
  `f04-status-and-write-pins` and my additive scan pin) and no status field on a session.
- **Privacy / untrusted text**: no network call, no console output, no browser-storage API, no HTML sink in
  any F04 module; the note is validated by the shared `safeTextSchema(200)` (refused above 200, control
  characters stripped, markup kept verbatim as text) and the session title from the plan is rendered as
  text; all field/duplicate/save messages are bounded, value-free constants (no echo of typed text, no
  health data, no adapter message).
