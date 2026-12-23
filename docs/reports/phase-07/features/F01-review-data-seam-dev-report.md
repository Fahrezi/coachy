# F01 Developer Report

## Task

F01 — Review data seam, draft records, pending derivation, Home pending card + badge
(`docs/reports/phase-07/features/F01-review-data-seam.md`, REQ-F01-1..8, AC-F01-1..8, DR-83..88).

## Files Changed

New (`apps/web/src/reviews/`, all listed in the card's Allowed Files):

- `store.ts` — `ReviewStore` (the eleven contracted methods) + `createReviewStore(adapter)`; one
  `StorageAdapter` call per method on the matching collection, rejections propagate unchanged, no
  logging, `listDrafts` validates each row and drops a malformed one (fail closed).
- `draft.ts` — `ReviewDraft` strict zod schema (ULID envelope with `deletedAt: z.null()`,
  `targetKey`, `kind`, sanitized partial `form`), `draftTargetKey(kind, plannedSessionId)`,
  `parseReviewDraft`, `findReviewDraft` (one row per `targetKey` by scan), `reviewDraftFormSchema`.
- `pending.ts` — `zonedInstantFromLocalDate` (pure, two-pass `Intl`), `derivePendingReviews`,
  `countPendingReviews`, `PendingReview` (DR-87 anchors, `REVIEW_CONFIG` windows, exact `isLate`).
- `services.tsx` — `ReviewServices`, `ReviewServicesProvider`, `useReviewServices` (throws),
  `useOptionalReviewServices`, `createBrowserReviewServices` / `getBrowserReviewServices` (lazy).
- `translation.ts` — `REVIEW_UI_EN` (only new English file) + `formatReviewUi` placeholder helper.
- `HomeReviewCards.tsx` — the Home card: badge, `Review: <title>`, `late` text label,
  `/reviews?review=<id>` / `?strength=<id>` links, honest empty/unavailable lines.
- Colocated tests: `store.test.ts`, `draft.test.ts`, `pending.test.ts`, `services.test.tsx`,
  `translation.test.ts`, `HomeReviewCards.test.tsx`.

Edited:

- `apps/web/src/routes/HomePage.tsx` — imports and mounts `<HomeReviewCards services={…} />`,
  resolves the browser wiring lazily as the composition root, adds an optional `services` prop,
  keeps the one `h1` and the health probe. One copy line changed: the now-false "Nothing is loaded,
  generated, or stored yet." became "Reviews you log stay on this device." (the `/later phase/`
  copy both QA pins match is unchanged).
- `apps/web/src/routes/HomePage.test.tsx` — three additive F01 mount tests (card beside the probe,
  empty line, no console); existing health tests untouched.
- `apps/web/src/source-scan.test.ts` — additive F01 pins only (the six modules are scanned, the
  pending derivation reads no clock/randomness/I/O, the card injects no HTML and takes copy from
  `translation.ts`, `'No reviews pending'` lives in one file, the review database is built inside
  `createBrowserReviewServices`, never at import time). No existing assertion changed.
- Report: this file.

Not changed: `pages.test.tsx` (its HomePage pins still hold: the card renders nothing while the
browser store is unreadable inside a synchronous jsdom render), `packages/**`, routes/nav, `tests/**`.

## How To Run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm typecheck
pnpm test                                   # and: NODE_ENV=production pnpm test
pnpm format:check
pnpm build
pnpm vitest run --project apps/web src/reviews src/routes
pnpm vitest run --config tests/phase-07/vitest.config.ts        # QA F01 suite
node --test tests/phase-07/f01-review-data-seam/*.test.mjs      # QA pins
```

## Tests Added

`apps/web/src/reviews/*` (colocated, dev-owned):

- `pending.test.ts` (37) — `zonedInstantFromLocalDate` table (Jakarta/UTC/Kathmandu/LA DST/leap day,
  invalid date/zone/anchor → `RangeError`); pending matrix (today, yesterday/late, exactly 12 h not
  late, > 12 h late, 7-day window ±1 s, future, reviewed, tombstoned, adhoc, kind from `slot`,
  ordering, frozen output, input not mutated, invalid `now`/zone/session date).
- `draft.test.ts` (16) — four target keys, malformed keys, kind/target disagreement, enum label and
  out-of-range refusal, duplicate challenges, unknown form field, note truncation + control-char
  stripping, malformed row → `null`, scan lookup.
- `store.test.ts` (14) — every method → exactly one adapter call on the right collection; rejection
  identity for list/save/delete; malformed draft row dropped.
- `services.test.tsx` (4) — provider supplies store/clock/zone, missing provider throws, lazy
  singleton, complete service object.
- `translation.test.ts` (5) — chrome present/frozen, no enum label duplicated, placeholder filling.
- `HomeReviewCards.test.tsx` (16) — title/badge/link (run + strength), `late` word (no colour class),
  ordering, empty line, honest unavailable line with no error text or log, 44 px + no fixed width,
  copy from `REVIEW_UI_EN`, XSS title as text, control chars stripped, no fetch, no console, clock
  read through the seam, provider mounting, throw without prop/provider.
- `routes/HomePage.test.tsx` (+3) — card mounted beside the probe with one `h1`, empty line, no log.

Safety-critical property/adversarial coverage is flagged below for QA.

## Commands Run

| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Done in 501ms` |
| `pnpm lint` | **FAIL (not F01 code)** | `tests/phase-07/f01-review-data-seam/f01-draft-schema.acceptance.test.ts 66:27 error Unexpected control character(s) in regular expression: \x00, \x08, … no-control-regex` / `✖ 1 problem (1 error, 0 warnings)` |
| `pnpm exec eslint apps/web/src` | PASS | no output (clean) |
| `pnpm typecheck` | PASS | `packages/agent`, `apps/api`, `packages/fitness`, `packages/storage`, `packages/shared`, `packages/planner`, `packages/coach-engine`, `apps/web` — all `Done` (8) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files 96 passed (96)` / `Tests 2453 passed (2453)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 96 passed (96)` / `Tests 2453 passed (2453)` |
| `pnpm format:check` | **FAIL (not F01 code)** | 9 warned files, all `tests/phase-07/f01-review-data-seam/**`; no `apps/web/**` file listed |
| `pnpm build` | PASS | `apps/web build: ✓ built in 3.01s` … `apps/web build: Done` |
| `pnpm vitest run --project apps/web src/reviews src/routes` | PASS | `Test Files 10 passed (10)` / `Tests 151 passed (151)` |
| `pnpm vitest run --config tests/phase-07/vitest.config.ts` | PASS | `Test Files 6 passed (6)` / `Tests 48 passed (48)` |
| `node --test tests/phase-07/f01-review-data-seam/*.test.mjs` | PASS | `# tests 16` / `# pass 16` / `# fail 0` |
| `node --test tests/f03/routes.test.mjs tests/f04/*.test.mjs tests/f06/component.test.mjs` | 1 FAIL (pin gap, below) | `# tests 165` / `# pass 164` / `# fail 1` — `error: 'zod is imported by apps/web/src/reviews/draft.ts, outside the pinned DR-74 allowlist'` (`tests/f04/source-guards.test.mjs:258`) |

The `pnpm lint` and `pnpm format:check` failures are entirely inside QA-owned
`tests/phase-07/f01-review-data-seam/**` (a control-character regex and Prettier formatting); they
also make `tests/f01/clean-clone`, `tests/f05/root-commands` and `tests/f07/root-commands` report
`pnpm lint`/`format:check` subtests as failing. Nothing under `apps/web`, `packages` or `docs` is
involved, and I must not edit `tests/**`.

## Assumptions

1. **Card seam resolution.** `<HomeReviewCards services?>` takes the prop first and the
   `ReviewServicesProvider` value second; with neither it throws. `HomePage` is the composition root
   and passes the lazily built browser wiring, so the card never constructs a store, clock or zone.
2. **`isLate` is exact, `lateByHours` stays rounded.** The label is decided on
   `now - dueInstant > REVIEW_CONFIG.lateAfterHours` (via shared `isLateReview`) so 12 h + 1 ms is
   late; `lateByHours` keeps the shared 2-dp `computeLateByHours` value the record stores. DR-87's
   "the label and the stored number can never disagree" therefore holds at day resolution, not at
   millisecond resolution — recorded here because the two differ by < 0:00:00.01.
3. **A read failure says so.** The card renders one `REVIEW_UI_EN.homeCard.unavailable` line
   ("Reviews are unavailable right now") instead of going blank; the storage error itself is never
   echoed and nothing is logged (QA's services-seam "survives a rejecting store" requires visible
   text).
4. **`deletedAt` is pinned to `null`** in the draft schema: a draft is deleted (tombstoned) or live,
   and only live rows restore.
5. **Draft form scope.** One strict, all-optional form covers both kinds (run quick/standard/extra
   layers plus strength template/exercises), reusing the shared enum/range schemas
   (`feltStrength`, `rpe`, `painEntry`, `strengthExerciseReview`, …). A strength draft exercise must
   therefore already satisfy the shared cross-field rules (a skip needs a reason, effort needs one
   `done` set) — F03 should autosave only from a gated state; if that proves too tight, the form
   schema needs an additive relaxation (PM decision, not a silent change).
6. **Session source and ordering.** The card reads every plan, de-duplicates sessions by id and
   derives one entry per session; the derivation never mutates its input and returns frozen rows.
7. **Home copy.** Only the now-false second sentence of the Home paragraph changed; the
   "arrives in a later phase" copy both QA probes match is byte-identical.

## Known Gaps / Blockers

1. **Blocker for PM — `tests/f04/source-guards.test.mjs` zod allowlist.** REQ-F01-3 and DR-86 require
   a **web-local zod schema**, so `apps/web/src/reviews/draft.ts` imports `zod`. The Phase 04 guard
   pins the exact zod-importer set (`api/health.ts`, `import/parse/schema.ts`, `import/types.ts`),
   and DR-88's pre-authorized pin list does not include it. Needs a PM-authorized, exact/additive
   re-pin adding `apps/web/src/reviews/draft.ts`. I did not touch `tests/**`.
2. **QA-owned lint/format failures** (see table): `tests/phase-07/f01-review-data-seam/**` must be
   lint- and Prettier-clean before the phase can show green `pnpm lint` / `pnpm format:check`.
3. **`translation.ts` ownership for F02–F04.** DR-87 says all chrome lives in
   `apps/web/src/reviews/translation.ts`, but the plan's per-feature file lists give that file to
   F01 only. F02/F03/F04 will need new keys ("Add details", "Save", "Strength", form headings, the
   follow-up card) — PM should either add `translation.ts` to those cards' Allowed Files or accept
   additive keys from them.
4. **Home follow-up card** (F04) has no mount yet; `HomeReviewCards` is the seam it will extend.
5. `pages.test.tsx` was left untouched: inside jsdom the browser store is unreadable and the card is
   still in its `reading` state for the synchronous pin, so the HomePage paragraph/link counts hold.
   If that ever flakes, the pin needs an exact re-pin, not a widened assertion.

## Safety-Critical Code To Review (QA)

- `pending.ts` — the 7-day window (`[local 00:00, +7 d)`, `now` at the boundary excluded), the noon
  anchor, the exact 12 h `isLate` boundary, tombstone/ad-hoc handling, `RangeError` on bad
  `now`/zone/session date, no `Date.now()`, input never mutated. Property-style table coverage plus
  the QA matrix.
- `pending.ts` — `zonedInstantFromLocalDate` two-pass `Intl` conversion: DST-start/end days, leap
  day, half-hour zone (Kathmandu), unknown/empty zone, impossible date (`2026-02-30`).
- `draft.ts` — `targetKey` grammar (`run|strength` × `ulid|adhoc`), kind/target agreement,
  control-character stripping + 200-char truncation of the note, fail-closed `parseReviewDraft`,
  strict-object refusal of unknown fields (it is the only validation a generic `drafts` row gets).
- `HomeReviewCards.tsx` — session title rendered as text (script/img/bold payloads), control-char
  stripping, hrefs only into the shell `/reviews` path, `min-h-11` (44 px) tap targets, no fixed
  widths, no `console.`, no network, and the honest state lines (empty vs unavailable vs reading).
