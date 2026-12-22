# F04 Test Report

## Scope

F04 — Manual entry, planned-session matching (done/partial/missed) and backfill
(`docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill.md`, AC-F04-1 … AC-F04-12),
under the Phase 06 plan and DR-74/75/76 (plus DR-77 … DR-80). QA read the card, the plan and the DRs
before the implementation; QA-owned assets are `tests/phase-06/f04-manual-entry-matching/**`
(12 files) and the re-pin inside `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx`.
No production, config, manifest, PM doc or git write was made by QA.

## Environment

- clean clone: **no** (DR-76 item 5 / execution rules §5 put the single clone + full regression at
  the phase end; this is the F04 verify pass)
- branch/commit: `phase-06-activity-import`, HEAD `2d829d1` (`[F03]` commit); the F04 tree is
  uncommitted — `git status`: `M apps/web/src/{import/ImportPanel.tsx,import/ImportPanel.test.tsx,
  routes/PlanPage.tsx,routes/pages.test.tsx,source-scan.test.ts}`, `?? apps/web/src/import/{match
  ,ManualEntryForm,MatchSummary}.tsx?`+`.test.ts(x)`, `?? apps/web/src/routes/PlanPage.test.tsx`,
  `?? tests/phase-06/f04-manual-entry-matching/`; QA touched only
  `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` (M) and the F04 QA directory
- caps (execution rules §2 / DR-76 item 4): **40/40** Vitest acceptance tests, **3** `node --test`
  guard files (15 assertions) — exactly at the test cap, inside the 10-file guard cap; no mutation
  testing, no cross-timezone matrix, no per-feature clone/root gauntlet

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F04-1 | `f04-manual-entry.acceptance.test.tsx` — "submits one manual draft in stored units"; "requires only date/time, distance and duration"; "blocks the save and reports the field for each missing required field"; "rejects RPE 0 and RPE 11"; "accepts a 200-character note and refuses a 201-character note" | PASS | full entry → `submissions 1`, `distanceM 10 500`, `movingTimeS 2 730`, `avgHr 148`, `rpe 7`, `painFlag true`, `note 'Steady aerobic run'`, `laps []`, `fileSha256 null`, `startTime 2026-12-05T07:05:00.000Z` (14:05 Jakarta); `1:05:00` → `3 900 s`; optional fields `null`/`false`; each missing required field → `submissions 0` + `role="alert"` naming the field (≤ 200 chars); RPE `0`/`11` refused with `/rpe|effort/i`; note 200 accepted verbatim, 201 **refused with no truncation** (`submissions` stays 1, alert `/note/i`) |
| AC-F04-2 | `f04-manual-save.acceptance.test.tsx` (5) + `f04-plan-page` "shows Missed on open, Done after the manual save…" | PASS | one stored record: `source 'manual'`, `fileSha256 null`, `laps []`, `distanceM 7 000`, `movingTimeS 2 700`, `localDate 2026-12-01` (injected Jakarta zone), `plannedSessionId <session A1>`, `activitySchema.safeParse` ok; no plan → `plannedSessionId null`; two sessions on the date → closest distance (`A2` for 11.5 km); route-level save: `records 1`, `saveActivity` calls `1`, row flips `Missed → Done` |
| AC-F04-3 | `f04-manual-entry` — "accepts a 2020 date…" ; "accepts a start exactly 5 minutes ahead and rejects one 6 minutes ahead" | PASS | `2020-03-14T07:30` Jakarta → `startTime 2020-03-14T00:30:00.000Z`, `distanceM 8 000`, saved (no lower bound); `17:05` local accepted (`submissions 1`), `17:06` refused with `/future|ahead/i` |
| AC-F04-4 | `f04-manual-save` — "refuses a run within ±5 % distance and ±5 minutes of a stored one, writing nothing" | PASS | stored GPX 10 000 m @ `07:06Z`; typed 10.2 km @ `14:05` Jakarta (`07:05Z`) ⇒ `role="alert"` matching `/already imported for/i` (≤ 200), `records` stays `1`, same `id` |
| AC-F04-5 | `f04-match-thresholds` — the 0.7/0.3 matrix on a 10 000 m plan | PASS | 7 000 → `done` (`ratio 0.7`), 6 999 → `partial` (`0.6999 < DONE_RATIO`, bite control), 3 000 → `partial` (`0.3`), 2 999 → `missed` on a past date with the activity **still listed** (`ratio 0.2999`); `DONE_RATIO 0.7`, `PARTIAL_RATIO 0.3` |
| AC-F04-6 | `f04-match-backfill` — "puts a 17:30Z run on 2026-12-23 in Asia/Jakarta and 2026-12-22 in UTC" | PASS | `deriveLocalDate('…17:30Z','Asia/Jakarta') = 2026-12-23`, `…,'UTC') = 2026-12-22`; Jakarta activity → `A2 done`, `A1 missed`; UTC activity → `A1 done`, `A2 pending`; `resolvePlannedSessionId` returns `A2`/`A1` for the same pair |
| AC-F04-7 | `f04-match-thresholds` — "marks a past run with no activity missed and today/future runs pending"; "keeps every strength session pending…"; `f04-match-summary` four-status render | PASS | statuses `[A1 missed, A2 pending, A3 pending]`, `activityIds [[],[],[]]`, `ratio [null,null,null]`; three strength sessions (past/today/future) all `pending` even with a 20 km run on the strength day; summary shows `Done/Partial/Missed/Planned` with each local date and `Not Pending` |
| AC-F04-8 | `f04-match-backfill` (3) + `f04-plan-page` "shows Missed on open…" + `f04-status-and-write-pins.test.mjs` | PASS | real F01 store over a recording adapter: 2020 session `missed` → after one save `done` (`activityIds [B1]`, `ratio 1`); only `activities` written (`writtenCollections ['activities']`, 1 write, 0 `plans` writes, `rows('plans') []`); uncovered-date session stays `missed` with `activityIds []`/`ratio null` (past fixture — see QA-06-F04-1); page derives `Missed` from `store.listActivities()`+`listPlans()` with `today = deriveLocalDate(now(), timeZone)`, re-reads after the save (`Done`), plan object byte-identical; guard: no `write('plans'` in any `apps/web` module (bite control fires), no `session.status =`/`.status = "…"`, `packages/shared/src/domain/plan.ts` has no `status:` field |
| AC-F04-9 | `f04-match-thresholds` — "sums several unlinked activities on one local date"; "uses the explicitly linked activity and does not reuse a linked one for another session" | PASS | 4 000 + 4 000 m ⇒ `done`, `ratio 0.8`, both ids; linked 3 000 m to `A2` ⇒ `A2` sees only `B1` (`0.3`), `A1` falls back to the unlinked 5 000 m (`0.5`) — no double count |
| AC-F04-10 | `f04-match-thresholds` — "returns the same result three times and mutates neither the plan nor the activities"; "orders matches by weekNo, then date, then session id" | PASS | 2nd/3rd call deep-equal the 1st; `JSON.stringify({plan, activities})` unchanged; no session key `status`; order `[A1, A2, A3, A4]` across weeks/dates/ids; `f04-purity-pins` adds the static pins (no clock/randomness/IO/DOM/`@coach/storage`/`await`/`Promise`, no in-place `sort`/`reverse`, bite controls) |
| AC-F04-11 | `f04-match-summary` (3) + `f04-plan-page` (4) + `f04-source-pins.test.mjs` + `pnpm exec vitest run --project apps/web` | PASS | one row per session with status word/date/planned km/matched km; `a 0`, `table 0`, `fixedWidthViolations []`; `/plan`: 1 `h1` "Plan", 0 `<a>`, 0 page `<main>`, manual fields reachable next to the 1 file input; routes `['/','/plan','/reviews','/settings','*']`, nav `['/','/plan','/reviews','/settings']`; dev `pages.test.tsx` re-pin reviewed by `git diff` (PlanPage `paragraphs 2 → 3`, `buttons 0 → 1` = `['Enter a run manually']`, other four pages unchanged and now stricter via the label array) and green in the `apps/web` run |
| AC-F04-12 | `f04-match-summary` XSS render; `f04-manual-entry` "keeps a script payload in the notes verbatim…" + "makes no network call, touches no browser storage and logs nothing"; `f04-plan-page` 44 px/labels; `f04-source-pins` + `f04-purity-pins` | PASS | payload `</script><img src=x onerror=alert(1)>` renders verbatim as text, `script/img/svg 0`, **zero `on*` attributes** on every rendered element and `[onerror],[onload],[onclick]` empty; note `<script>alert(1)</script>` stored verbatim as data, control characters stripped by the shared schema (`a\u0000b…\u007fd` → `abcd`); with `fetch`/`WebSocket`/`EventSource` throwing and XHR/Web Storage/console recorded: `networkCalls []`, `storageCalls []`, `appConsoleCalls []`; every control labelled and ≥ 44 px, no fixed width > 320 px; all F04 modules free of `fetch`/XHR/`http(s)://`/`dangerouslySetInnerHTML`/`innerHTML`/`outerHTML`/`eval(`/`new Function(`/`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`/`console.` |

## Extra Checks

- **security/XSS**: script/NUL payloads stay inert data (draft keeps the markup verbatim, schema
  strips C0/C1); zero injected nodes and zero `on*` attributes in the summary and the form; every
  field/duplicate/save message is a bounded value-free constant (`messages ≤ 200`, no echo of typed
  text, of the adapter text `quota exceeded: activities`, or of a session title).
- **invalid input / failure modes**: each required field, RPE 0/11, note 201, unparseable
  distance/duration/date, future +6 min — all blocked with a field error and zero writes; no plan,
  plan without the date, two sessions on one date, strength-only day, `plannedDistanceM 0`, adapter
  write rejection (bounded alert, `records 0`, save control still present).
- **boundaries**: 0.7/0.3 exactly and one meter either side, `< 30 %` on a past date, `today` vs
  `past` vs `future`, 200/201-char note, +5/+6-minute start, 2020 backfill, zero-distance session.
- **offline / 375 px**: no network or browser-storage sink in any F04 module (runtime tripwires +
  source pins); 44 px targets (`min-h-11`/`h-11`), labelled controls, fluid classes only, on the
  form, the summary and `/plan`.
- **privacy invariants**: no `console.`, no network, no request body, no health data in any message;
  statuses and notes are never logged (tripwires recorded zero console lines through a save).
- **determinism / flakiness**: F04 suite run **3×** (40/40 each), guards **2×** (15/15 each), whole
  `tests/phase-06` runner **3×** (142/142 each), the new route test **3×** (4/4 each). Clock, IANA
  zone, store and adapter are injected; no retry-until-green, no flake.
- **regression (non-phase-end)**: `tests/phase-06` 27 files / 142 tests PASS; `tests/f01` 78/78,
  `tests/f02` 38/38, `tests/f07` 56/56; `tests/f03` 72/4, `tests/f04` 120/2, `tests/f05` 88/1,
  `tests/f06` 55/1 — **identical counts and identical offenders to the F03 gate record (DR-80
  N-4)**, i.e. F04 introduced no new guard red (see N-3). Full Phase 01–06 regression + clone stay
  phase-end work.

## QA-Owned Fixes (this pass; no production code touched, nothing weakened)

Formatting: `pnpm exec prettier --write tests/phase-06/{f04-manual-entry-matching,f03-import-ui}`
run on the 7 files that were not Prettier-clean plus my edited files; whitespace-only.
`pnpm format:check` is now **fully green** (closes the dev's Known Gap 4).

First run of the F04 suite in this pass: **37 passed / 2 failed** (plus the F03 page pin) — all three
were QA-authoring bugs, none a production defect:

| Id | File | Before → After | Why (evidence) |
|---|---|---|---|
| QA-06-F04-1 | `f04-match-backfill.acceptance.test.ts` (AC-F04-8, 3rd test) | uncovered session `date: '2026-12-07'` expecting `missed` → `date: PAST_DATE` (`2026-12-01`), plus two **added** assertions (`activityIds []`, `ratio null`) | `TODAY` is `2026-12-06`, so `2026-12-07` is *future*: REQ-F04-6 / DR-75 item 3 give `pending` to a session dated today or later, which is exactly what the suite's own AC-F04-7 test pins (`FUTURE_DATE → pending`) and what `match.ts` returned (`expected 'pending' to be 'missed'`). No production change; the intent ("an activity outside the plan window does not rescue the session") is unchanged and the case is now strictly stronger |
| QA-06-F04-2 | `f04-match-summary.acceptance.test.tsx` (AC-F04-12) | `expect(container.outerHTML).not.toMatch(/onerror\s*=\s*["']?alert/i)` → attribute-based assertion: no `on*` attribute on any element, `[onerror],[onload],[onclick]` empty, one `li`, payload inside its `span` | The old assertion was **unsatisfiable**: HTML serialization escapes only `<`, `>`, `&`, `"`, so a text node keeps `onerror=alert(1)` contiguous in `outerHTML` although it is inert (measured: `<span …>&lt;/script&gt;&lt;img src=x onerror=alert(1)&gt;</span>`). The replacement asserts the real property (no event-handler attribute, no element created) and keeps every previous assertion |
| QA-06-F04-3 | `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` (AC-F03-11 pin) | `paragraphs 2`, `buttons 0` → `paragraphs 3` with each text asserted (placeholder / `FIT, GPX or TCX` / `No planned sessions to match yet.`), `buttons 1` with exact text `Enter a run manually` | F04 legitimately adds the derived `MatchSummary` empty state and the reveal control (REQ-F04-8/9, DR-75 item 10); this file is **not** in the card's byte-identical list, and DR-76 item 3 makes the feature's own QA re-pin what its feature breaks. The new pin is stronger (texts, not counts) and stays consistent with the dev `pages.test.tsx` re-pin |

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **None.** 0 blocker / 0 major / 0 minor. |

## Notes / Observations (not defects; no AC pins them)

- **N-1 — `selectPlan` is an extra export beyond the card contract (ratification candidate).** The
  card fixes one `Plan | null` for matching but not which record wins when several exist;
  `ImportPanel.selectPlan` (most recent `updatedAt`, lowest `id` on a tie) is one shared definition
  for both the save link and the page's derived read, deliberately outside `match.ts`. Behaviourally
  covered (single-plan stores in the suites); PM should ratify it as a card clarification (DR-77 A
  precedent) or move it.
- **N-2 — "notes rendered as text" has no F04 surface.** AC-F04-12 names the note payload; no F04
  screen displays a note (activity listing/charts are Phase 9), so QA pins the property at the two
  places that exist: the draft keeps the payload verbatim with control characters stripped, and
  every F04 module is free of an HTML sink (pins incl. `innerHTML`/`outerHTML`/
  `dangerouslySetInnerHTML`). The rendered-as-text half is pinned on the session title in
  `MatchSummary`. Not waived — re-check the note path when a surface renders it.
- **N-3 — stale guard pins unchanged (DR-80 N-4, phase-end pass).** Measured now: `tests/f03`
  72/4 (`package-contract` 2 = DR-06 allowlist + `@coach/*` links; `source-guards` 2 = `@coach/*` in
  `import/activity.ts`, `zod` in `import/parse/schema.ts`), `tests/f04` 120/2, `tests/f05` 88/1,
  `tests/f06` 55/1 — the same counts as at the F03 gate. F04 adds one `@coach/shared` **type-only**
  import in `match.ts` of the same offender class the guards already report, so no count moved; all
  of them must be green with zero `not ok` before the Phase 06 gate, re-pinned once in the post-F04
  pass (DR-76 item 2/3).
- **N-4 — bundle baseline due at the phase end (DR-76 item 5).** `pnpm build` = `parse.worker-*.js
  362.21 kB`, `index-*.css 8.41 kB`, `index-*.js 551.86 kB` (Vite >500 kB advisory), `precache 8
  entries (901.53 KiB)` — byte-identical to the dev report, so no re-pin here.
- **N-5 — the Vitest cap is reached exactly (40/40).** QA's one remaining slot was spent on the
  route-level derived-read test (AC-F04-8 was otherwise only dev-tested). No seeded property sweep
  was added: the card's planned test for AC-F04-10 is the ×3 determinism/immutability block (green)
  and a large seeded sweep would need a cap increase — a PM ruling, not a QA decision.
- **N-6 — audit of the dev-owned changed tests.** `pages.test.tsx`: exact re-pin, and the other four
  pages went from a button *count* to an exact label array (stricter). `source-scan.test.ts`: 3 new
  required paths + 5 new pin blocks, no existing assertion touched. `ImportPanel.test.tsx`: the idle
  button count `0` became the exact labels array `['Enter a run manually']` (stricter) plus two new
  manual-path tests. Nothing skipped, focused or loosened.
- **N-7 — `settings.timezone` still unread (DR-75 item 6).** The page/form use the runtime zone via
  the injected seam, as at F03; recorded only.

## Guard Pins (pre-authorized; QA re-pinned one)

| Item | Owner | Before → After | Verified |
|---|---|---|---|
| `apps/web/src/routes/pages.test.tsx` | dev (REQ-F04-9) | `PlanPage` `paragraphs 2 → 3`, `buttons 0 → 1` (`['Enter a run manually']`); Home/Reviews/Settings/NotFound unchanged (`1` paragraph, `[]` buttons; Settings DEV keeps `Load demo profile`) | `git diff` reviewed: exact re-pin, no assertion removed, other pages strictified; green in `pnpm exec vitest run --project apps/web` (33 files / 456 tests) |
| `apps/web/src/source-scan.test.ts` | dev (DR-76 item 2) | additive: 3 required paths + 5 pin blocks (match purity, no plans write/status field, form validates with the shared schema and writes nothing, the four status words in one module, route derives `today` from `injected now()`) | `git diff` reviewed: `+63` lines, `-0` existing assertions |
| `tests/phase-06/f03-import-ui/f03-plan-page.acceptance.test.tsx` | **QA (this pass)** | `paragraphs 2 → 3` (third = empty match summary), `buttons 0 → 1` (exact `Enter a run manually`) | QA-06-F04-3 above; not in the card's byte-identical list |
| `tests/f03/**`, `tests/f04/**`, `tests/f05/**`, `tests/f06/**`, `tests/f07/**`, `tests/phase-02…05/**` | QA | byte-identical | `git status` shows no change under those paths; their reds are the pre-existing N-3 pins |

## Commands Run (reproduced independently, this pass)

| Command | Result | Last output |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 487ms using pnpm v10.18.0` |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts f04-manual-entry-matching` (×3 after the fixes; first run before them: 37/2) | PASS | `Test Files 6 passed (6)` / `Tests 40 passed (40)` |
| `node --test --test-concurrency=1 tests/phase-06/f04-manual-entry-matching/*.test.mjs` (×2) | PASS | `# tests 15` / `# pass 15` / `# fail 0` |
| `pnpm exec vitest run --config tests/phase-06/vitest.config.ts` (whole Phase 06 runner, ×3) | PASS (was 138/3) | `Test Files 27 passed (27)` / `Tests 142 passed (142)` |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs` | 72/4 — **pre-existing** (N-3) | `# tests 76 # pass 72 # fail 4`; offenders `package-contract` (DR-06 allowlist, `@coach/*` links) + `source-guards` (`activity.ts`, `parse/schema.ts`) |
| `node --test --test-concurrency=1 tests/f04/*.test.mjs` | 120/2 — pre-existing (N-3) | `# tests 122 # pass 120 # fail 2` (same two offenders) |
| `node --test --test-concurrency=1 tests/f05/*.test.mjs` / `tests/f06/*.test.mjs` | 88/1, 55/1 — pre-existing (N-3) | same DR-74/zod offenders |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` / `tests/f02/*` / `tests/f07/*` | PASS | `78/78`, `38/38`, `56/56` |
| `pnpm exec vitest run --project apps/web` | PASS | `Test Files 33 passed (33)` / `Tests 456 passed (456)` |
| `pnpm lint` | PASS | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS — **8** `Done` | `apps/web typecheck: Done` + api, shared, storage, fitness, planner, coach-engine, agent |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 90 passed (90)` / `Tests 2352 passed (2352)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 90 passed (90)` / `Tests 2352 passed (2352)` |
| `pnpm format:check` | PASS (was 7 red QA files) | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/parse.worker-BP9TrwTQ.js 362.21 kB` / `dist/assets/index-B0O6iQo_.css 8.41 kB` / `dist/assets/index-CmnpzTuw.js 551.86 kB │ gzip 174.29 kB` / `precache 8 entries (901.53 KiB)` / `Done` |

QA file hashes after this pass (sha256, first 8): `f04-dom … f2a160b8`, `f04-fakes … e30a9514`,
`f04-fixtures … d7914cf0`, `f04-manual-entry … 5951c0ba`, `f04-manual-save … 054f27fe`,
`f04-match-backfill … ad134a71`, `f04-match-summary … 908a9ca4`, `f04-match-thresholds … 66d7f1d8`,
`f04-plan-page … ce1690b4`, `f04-purity-pins … 0f0aed1b`, `f04-source-pins … e72f2657`,
`f04-status-and-write-pins … 6f1d1256`, `f03-plan-page … b2563c20`.

## Verdict

**PASS WITH NOTES** — 0 blocker / 0 major / 0 minor; AC-F04-1 … AC-F04-12 all PASS; rework loop 0
(the three reds found in this pass were QA-owned test assets — a wrong fixture date, an unsatisfiable
serialization assertion and the F03 page pin — fixed in-pass with no acceptance criterion, tolerance
or guardrail lowered; the AC-F04-8 and AC-F04-12 tests are now strictly stronger). Notes N-1, N-3 and
N-5 want a PM word: ratify `selectPlan`, re-pin the stale guards in the single post-F04 pass (they
must be green with zero `not ok` before the Phase 06 gate), and note that the F04 test cap is now
exactly 40/40.
