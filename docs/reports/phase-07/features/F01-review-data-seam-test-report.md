# F01 Test Report

## Scope

F01 — Review data seam, draft records, pending derivation, Home pending card + badge
(`docs/reports/phase-07/features/F01-review-data-seam.md`, REQ-F01-1..8, AC-F01-1..8, DR-83..89).
QA verification round on branch `phase-07-reviews` (dev + authoring already delivered). QA wrote/repaired
only `tests/phase-07/f01-review-data-seam/**` and the DR-89 A pin in `tests/f04/source-guards.test.mjs`;
**no production, config, PM or dev-owned file was edited**.

## Environment

- clean clone: **no** (execution rules §QA Caps: no per-feature clone; one clone at the phase end)
- branch/commit: `phase-07-reviews` (uncommitted working tree; no git write by QA)
- Node 22.19.0, pnpm 10.18.0, `pnpm install --frozen-lockfile` → `Lockfile is up to date` / `Already up to date`
- Determinism: injected clock (`2026-12-07T06:00:00.000Z`), injected zone (`Asia/Jakarta`), fake
  `StorageAdapter` / fake `ReviewStore`, synthetic fixtures only, no network, no IndexedDB, seeded
  sweeps (`seededIntegers`) instead of `Math.random`.

## QA-owned repairs (DR-89 B) and pin re-pin (DR-89 A)

| Item | Before | After |
|---|---|---|
| `pnpm lint` | 1 error `no-control-regex` at `f01-draft-schema.acceptance.test.ts:66` | **exit 0** (control-char coverage kept as an explicit code-point predicate over the same set: C0 without `\t`/`\n`, plus `0x7f-0x9f`; same `CONTROL_CHAR_NOTE` input, same assertion) |
| `pnpm format:check` | 9 warned files, all `tests/phase-07/f01-review-data-seam/**` | **exit 0**, `All matched files use Prettier code style!` |
| `tests/f04/source-guards.test.mjs` (DR-89 A) | zod importer set = 3 paths → `error: 'zod is imported by apps/web/src/reviews/draft.ts, outside the pinned DR-74 allowlist'`, `# pass 20 / # fail 1` | `zodAllowlist` = 4 paths (exactly `apps/web/src/api/health.ts`, `apps/web/src/import/parse/schema.ts`, `apps/web/src/import/types.ts`, `apps/web/src/reviews/draft.ts`), `assert.deepEqual(zodImporters, [...zodAllowlist].sort())` kept exact, other three paths and the "health client must keep importing zod" assertion byte-identical, **no other assertion touched** → `# pass 21 / # fail 0`. Red→green re-measured by removing only the added path (20/21) and restoring it (21/21). |

Test added this round (AC-F01-3 had no end-to-end coverage): `f01-review-store.acceptance.test.ts`
"draft round-trip through the store" — `saveDraft → listDrafts → parseReviewDraft`, plus a mixed
collection where a malformed row (`form.rpe = 99`, `targetKey: 'run:'`, `null`) is dropped and the valid
row survives. Cap: **49/50** Vitest acceptance tests, 2 `node --test` guard files (≤ 15).

## Acceptance Evidence

| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F01-1 | `f01-services-seam.acceptance.test.tsx` (4) + `f01-source-pins.test.mjs` "browser wiring is lazy" | PASS | card driven by a `services` prop and by the provider; `render(<Probe/>)` without provider throws `/provider/i`; injected clock decides pending (2020 → 1 link, 2030 → "No reviews pending"); rejecting store keeps the DOM connected, 0 console, 0 network; no top-level `createLocalAdapter(`/`createBrowserReviewServices(`; only `reviews/services.tsx` reaches the adapter |
| AC-F01-2 | `f01-review-store.acceptance.test.ts` (7) | PASS | all 11 methods = exactly one adapter call on the matching collection (11/11 compared by call shape); rows returned unchanged in adapter order; delete-by-id leaves other drafts; list/save/delete rejections returned **by identity** with 1 call each and 0 console; touched collections = exactly the 6 contracted ones |
| AC-F01-3 | `f01-draft-schema.acceptance.test.ts` (9) + store round-trip (1) | PASS | `draftTargetKey` grammar `run:<ulid>`/`run:adhoc`/`strength:<ulid>`/`strength:adhoc`; envelope `schemaVersion: 1`, `deletedAt: null`; `CONTROL_CHAR_NOTE` → `abcd` (no stripped control char survives anywhere in the parsed row); 600-char note never lands unbounded; `<script>` note kept verbatim as text; 13 malformed envelopes refused (unknown kind, `run:`, non-ULID id, kind/target disagreement, `schemaVersion: 2`, tombstone, extra field); 10 junk rows → refusal, never a throw, never a log; `parseReviewDraft(valid)` restores, 11 junk rows → `null` |
| AC-F01-4 | `f01-zoned-instant.acceptance.test.ts` (6) | PASS | Jakarta `00:00/12:00` = `2026-12-06T17:00Z`/`2026-12-07T05:00Z`; UTC unshifted; Kathmandu UTC+5:45; New York DST switch day (midnight EST, noon EDT) + winter/summer; leap day `2028-02-29`; `2026-02-29`, `2026-02-30`, `2026-13-01`, `2026-04-31`, `07/12/2026`, `''` → `RangeError`; `Mars/Olympus`, `Not/AZone`, `''` → `RangeError`; 60-day consecutive sweep + 20 seeded dates all `±0 ms` of one local day |
| AC-F01-5 | `f01-pending-reviews.acceptance.test.ts` (13) | PASS | today = pending, `isLate false`, `lateByHours 1`; yesterday strength = late 25 h, `kind 'strength'`; window `[start-1 ms → gone, start → pending, +7 d-1 ms → pending, +7 d → gone]`; exactly 12 h not late / +1 ms late (anchor re-derived through the exported function); `lateByHours` clamped at 0 before the anchor; reviewed run/strength excluded, `plannedSessionId: null` (ad-hoc) covers nothing, tombstoned review ignored; future + 8-day-old excluded; ordering `dueInstant desc`, tie by id; input frozen and byte-identical after two calls; invalid `now` (`not-an-instant`, `2026-02-30T00:00:00Z`, `''`) and unknown zone → `RangeError`; `countPendingReviews` = list length |
| AC-F01-6 | `f01-home-review-cards.acceptance.test.tsx` (10) | PASS | `Review: <title>` + `/reviews?review=<id>`; strength → `?strength=<id>` and no `?review=`; badge exposes the count (`2 pending` named element) matching `derivePendingReviews`; late session says "late" in words, non-late session does not; empty → only "No reviews pending", 0 links; reviewed session hidden, unreviewed sibling kept; every interactive element ≥ 44 px (`min-h-11`) and 0 fixed widths > 320 px; no colour-only class carries the late state |
| AC-F01-7 | same file (1) + `f01-source-pins.test.mjs` "one file" | PASS | every rendered text segment resolves to `REVIEW_UI_EN`/`REVIEW_TRANSLATION_EN` (session title and digits excepted) or is the session title; `'Review:'` and `'No reviews pending'` appear in `reviews/translation.ts` only; no `'Very weak'`/`'Very strong'`/`'very easy'`/`'very hard'`/`'as planned'` literal in any `reviews/**` module; probe: no `REVIEW_UI_EN` value equals a `REVIEW_TRANSLATION_EN` label (only `locale: 'en'`) |
| AC-F01-8 | same file (2) + `f01-source-pins.test.mjs` | PASS | `<script>alert(1)</script>` title → no `script`/`img`/`[onerror]`/`[onload]` element, text preserved; 0 network primitives and 0 app console lines during render; `console.` count = 0 across every production module in `apps/web/src`; no `dangerouslySetInnerHTML`/`.innerHTML`/`eval(`/`new Function(`/`fetch(`/`http(s)://` in `reviews/**`; every contracted export present |

## Extra Checks

- **security/XSS:** script/img/svg/onerror payloads in a session title render as text (AC-F01-8); a
  `<script>` note stays verbatim text in the draft schema, never escaped or evaluated; no HTML sink in
  `reviews/**`; hrefs only into `/reviews?…` with `encodeURIComponent(id)`.
- **offline / 375 px:** no `fetch`/`WebSocket`/`EventSource`/XHR during any card render (tripwires throw,
  they do not stub); 0 fixed widths > 320 px in the rendered markup; every tap target ≥ 44 px.
- **privacy invariants:** store is a thin adapter wrapper with no logging; 0 console calls in
  `apps/web/src`; card read failures render one honest line without echoing the storage error; no
  training data leaves the device (no network path).
- **failure modes:** rejecting adapter (identity propagation), missing provider (throws), rejecting store
  (honest "unavailable" line, no crash), malformed `drafts` row (fail closed, no crash), invalid
  `now`/zone/session date (`RangeError`).
- **regression (feature + directly affected only):**
  - `pnpm vitest run --project apps/web src/reviews src/routes` → `Test Files 10 passed` / `Tests 151 passed`
  - `node --test tests/f03/routes.test.mjs tests/f04/*.test.mjs tests/f06/component.test.mjs` → `# tests 165 / # pass 165 / # fail 0` (was 164/165 on the DR-89 A pin)
  - `node --test tests/f04/home-page.test.mjs` → 27/27; `tests/phase-06/f03,f04` source+purity pins → 23/23
  - `tests/f05/root-commands.test.mjs` and `tests/f07/root-commands.test.mjs` → 3/3 each (both were red only because of the QA lint/format reds; not edited)
  - **not run by design:** `tests/f01/clean-clone` (fresh clone), full gauntlet, `tests/phase-02/04/05` runners — phase-end items (execution rules §QA Caps, DR-88); phase-end regression still owes them.
- **root commands (task 2):** `pnpm lint` 0 · `pnpm typecheck` 8 `Done` (`packages/agent`,
  `packages/coach-engine`, `packages/fitness`, `packages/shared`, `packages/storage`, `apps/api`,
  `packages/planner`, `apps/web`) · `env -u NODE_ENV pnpm test` `96/2453 passed` ·
  `NODE_ENV=production pnpm test` `96/2453 passed` · `pnpm format:check` 0 · `pnpm build`
  `apps/web build: ✓ built in 2.02s … Done` (precache 8 entries, 910.01 KiB).
- **no mutation testing** (execution rules).
- **red-first:** not demonstrable for the acceptance suite in this round — the tests were authored before
  the implementation in the parallel authoring round, and this is the verification/report round. The one
  measured red→green transition this round is the DR-89 A pin (20/21 → 21/21, above), and the added
  round-trip test is discriminating by construction (a non-validating `listDrafts` would return 4 rows
  instead of 1).

## Defects

| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No blocker, major or minor defect found.** |

Notes (no AC violated; recorded for PM/backlog, no rework):

1. **N-1 (DR-87 wording vs. resolution).** DR-87's "the label and the stored `lateByHours` can never
   disagree" holds only at the stored 2-dp resolution: at `anchor + 12 h + 1 ms` the card says `late`
   (exact-instant test) while `computeLateByHours` reports `12`. Measured: deltas `0`, `12 h − 1 ms`,
   `12 h` → `isLate false / 12`; `12 h + 1 ms … + 1 s` → `isLate true / 12`. AC-F01-5 ("exactly 12 is not
   late") is met; the mismatch window is < 18 ms and the value comes from the shared read-only helper
   (DR-83 forbids a package edit). Matches dev Assumption 2.
2. **N-2 (two-pass `Intl` on a midnight DST switch).** In a zone whose DST change happens at local
   midnight, the wall time does not exist and the second pass resolves the neighbouring offset:
   `zonedInstantFromLocalDate('2026-09-06','00:00','America/Santiago')` → `2026-09-06T03:00:00.000Z`
   = local `2026-09-05 23:00`, i.e. the pending window opens 1 h early that day. Inherent to the
   card-mandated two-pass algorithm; no test zone is affected and DR-87's noon anchor is the recorded
   default. Suggest a backlog note for when real session times replace the anchor (Phase 9/10).
3. **N-3 (composition root).** `HomePage` calls `getBrowserReviewServices()` in the render body
   (`HomePage.tsx:78`). It is a singleton and Dexie 4 defers a missing IndexedDB to the first async
   `open()`, so the card's honest "unavailable" line still covers that path — but the page impurely
   creates the DB wrapper during render. Worth moving into the provider/effect when `/reviews` (F02)
   shares the composition root.
4. **N-4 (test-harness heuristic).** `f01-dom.tsx` resolves the provider/hook by shape
   (`*Provider`, `use*`). It fails loud on a rename (never a silent pass), but a future rename in
   `services.tsx` will need a test-file update, not a production change.
5. **N-5 (working tree hygiene, not QA's).** `git status` also shows modified
   `.commandcode/taste/taste.md` and untracked `.openidea/` — neither is F01 work and neither was
   touched by QA; the orchestrator should keep them out of the F01 commit.
6. **N-6 (time log).** `docs/reports/phase-07/time-log.md` was not appended by QA: PM-owned per the role
   file. PM should log this round from the command durations in this report.
7. **N-7 (stale pins).** None left stale by F01: `tests/f03/routes.test.mjs`,
   `tests/f06/component.test.mjs`, the two probe tables, `pages.test.tsx` and `HomePage.test.tsx` are
   green **unchanged** (the Home paragraph that changed is not asserted by any of them). The one
   authorized re-pin (DR-89 A) is applied and reported above. No further re-pin pass is needed for F01.

## Verdict

**PASS**

- 0 defects (0 blocker / 0 major / 0 minor); 7 notes, all non-blocking.
- Evidence commands: `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`,
  `env -u NODE_ENV pnpm test`, `NODE_ENV=production pnpm test`, `pnpm format:check`, `pnpm build`,
  `pnpm vitest run --project apps/web src/reviews src/routes`,
  `pnpm vitest run --config tests/phase-07/vitest.config.ts` (2×, 49/49 each),
  `node --test --test-concurrency=1 tests/phase-07/f01-review-data-seam/*.test.mjs` (2×, 16/16 each),
  `node --test tests/f04/source-guards.test.mjs` (21/21),
  `node --test tests/f03/routes.test.mjs tests/f04/*.test.mjs tests/f06/component.test.mjs` (165/165).
- F01 rework loop stays 0; gate decision belongs to PM.
