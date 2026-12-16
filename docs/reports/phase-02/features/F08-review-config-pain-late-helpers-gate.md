# F08 Gate

- Result: **ACCEPT** (round 2 — closure of rework loop 1)
- Rework loop: **1** of max 3 (used; `D-01-F08-1` **CLOSED**)
- Evidence checked: dev report round 1 (`features/F08-review-config-pain-late-helpers-dev-report.md`
  §"Rework Round 1"), QA test report round 2 (`features/F08-review-config-pain-late-helpers-test-report.md`
  §"Rework Round 1 — QA Re-verification (round 2)", verdict **PASS WITH NOTES**, **0 blocker /
  0 major / 0 minor**, `D-01-F08-1` **CLOSED**, 8/8 ACs PASS, **114/114** F08 Vitest ×3 and
  **26/26** `node --test` ×3, **1995/1995** QA Phase 02 Vitest ×3, **186/186** `node --test`
  guards, `tests/f01` **75/75**, `tests/f04` **121/121**, root `pnpm test` **45 files / 993 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` / `pnpm format:check` 0, `pnpm build`
  = pinned baseline), the QA command tables, and the round-1 gate record retained in §History
- Open defects: **none** (`D-01-F08-1` closed; no blocker, no major, no minor open)
- Next: **F09 — review schemas** (card issued: `features/F09-review-schemas.md`, with its
  QA-owned guard line amended at this gate; developer builds next, then QA → PM gate).
  **`B-02-15`** (the F08 commit + QA fresh-clone re-check) is now **authorized** and must close
  before the Phase 02 gate

## Decision — ACCEPT

The gate accepts F08 because the delivered evidence meets every acceptance criterion and the
single defect from round 1 is closed on the delivered test, unedited:

1. **`D-01-F08-1` closed exactly as instructed (R-01).** The round-1 red test
   (`late.acceptance.test.ts > AC-F08-6 … > throws RangeError for an instant whose calendar date or
   time of day does not exist`) flips **PASS unedited** — 3/3 runs, `Tests 1 passed | 113 skipped
   (114)`; the test and fixture files were **not** edited (mtimes predate `late.ts`/`late.test.ts`;
   `git diff --numstat -- tests/` unchanged; F08 suite still **114** tests and the source scan still
   **26**). The five measured rollover vectors now throw `RangeError` in **both** argument
   positions: `2026-02-30T10:00:00Z` (was 96), `2026-02-29T10:00:00Z` non-leap (was 120),
   `2026-04-31T10:00:00Z` (was 96), `2026-02-30T10:00:00+07:00` (was 103),
   `2026-12-06T24:00:00Z` (was 12).
2. **Scope is exactly R-01's allowed list.** Only `packages/shared/src/review/late.ts` and
   `review/late.test.ts` changed (plus the dev report); `index.ts`, `config.ts`, `pain.ts`,
   `primitives.ts`, `tests/**`, root configs, `pnpm-lock.yaml` and `scripts/**` untouched. **No F01
   import** (`late.ts` imports only `./config`; the source scan is green unedited, 26/26 ×3), **no
   signature/export change** (runtime surface `['computeLateByHours','isLateReview']`, arities 2/1;
   `tsc --strict` contract probe exit 0 with four `@ts-expect-error` negatives consumed), **no new
   file** (`packages/shared/src` = **49**), **no new barrel symbol** (**97**).
3. **The accepted grammar was not narrowed.** 0 of **7,704** `isoDateTimeSchema`-valid `Z` instants
   lost; `Date`, `Z` with 1-9 fraction digits, numeric offsets and the optional-seconds form still
   resolve exactly; naive, date-only, lowercase-`z`, padded and `+0700` forms still throw
   `RangeError`. Independent 31,752-string corpus: every impossible component combination rejected,
   all **5,136** real instants resolving to the exact instant their components name (no rollover).
   Century rule verified both ways (`1900-02-29`/`2100-02-29` rejected, `2024-02-29`/`2000-02-29`
   accepted).
4. **Nothing else regressed and nothing was weakened.** Unchanged arithmetic/clamp/rounding, no
   clock read, purity intact; the required new mutation control is met — **ML1** (flat 31-day month
   bound), **ML2** (`hour <= 23` dropped) and **ML5** (validation bypassed) are each killed by the
   delivered `D-01-F08-1` test **and** two colocated rows; **ML3** (leap rule weakened) is killed by
   the colocated rows. **ML4/ML6/ML7 are equivalent mutants** (`Date.parse` already returns `NaN`
   for `:60`, `+24:00`, `day 00`, so the pre-existing `Number.isFinite` guard already throws) —
   recorded in QA Note N2, not a coverage hole in the required behaviour.
5. **Root gauntlet green** at the gate: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0,
   `pnpm typecheck` **8** `Done`, `pnpm test` **45 files / 993 tests** in all four `NODE_ENV`
   values (was 988; +5 colocated rows), `pnpm format:check` 0, `pnpm build` = pinned baseline
   (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS 348.14 kB │ gzip 108.18 kB, precache 7 entries /
   347.71 KiB).

## PM Rulings on the Round-2 QA Notes (no code change, no backlog)

- **N1 — QA fixture holds the five gate vectors; the century-leap boundary is pinned by the
  developer's colocated rows only.** **Accepted as-is, no action.** ML3 is killed by a delivered
  colocated test, so a real regression of the Gregorian rule still turns `pnpm test` red; AC-F08-6
  names exactly the five vectors the QA fixture carries. No QA fixture edit is authorized now
  (adding rows would be a scope change with no defect behind it); if a later review wants the QA
  suite self-sufficient here, that is an additive QA-side row set in the F09+ pass, not a rework.
- **N2 — three equivalent mutants (ML4, ML6, ML7).** Recorded, no action. The mutation score is not
  a gate criterion for F08; the required control (ML1/ML2) is met, and the extra checks are
  defence-in-depth. The numbers must be read as **4 non-equivalent mutants / 4 killed**, not
  7/7 — the gate record below uses that form.
- **N3 — no byte diff of the rework is possible** (`late.ts`/`late.test.ts` were never committed).
  Accepted: QA substituted structural + behavioural evidence (mtimes, `git status`, `src` count,
  import/export surface, `tsc` contract probe, full source read, 31,752-instant corpus). The
  baseline gap closes with **`B-02-15`** (F08 commit + QA fresh-`git clone` re-check), which is
  **authorized at this gate** — the same route used for F01–F07.
- **N4 — QA probe expectation error** (`2026-12-06T00:30:00-05:00` is the same instant as
  `…T05:30:00Z`, so `0` is correct). QA corrected its own probe; no product change, no action.
- **Round-1 rulings stand unchanged** (DR-30 B): the literal `ReviewConfig = typeof REVIEW_CONFIG`
  typing and the accepted instant grammar are the contract; a threshold override without a cast is
  the consuming phase's card (with its own barrel widening).

## Records

- **`D-01-F08-1` — CLOSED at this gate** (QA round 2, §Closure; evidence above). Not backlogged.
- **`B-02-14` — CLOSED at this gate.** QA's exact pin landed inside the F08 suite
  (`f08-barrel.acceptance.test.ts`: `REVIEW_ENUMS.feltStrength` is `FELT_STRENGTH_IDS` by identity,
  is not `FELT_STRENGTH_VALUES`, five §2.1 ids checked; mutant **M28** kills the alternative) and the
  F07 file was correctly left alone. The F07-gate ruling (DR-29 B ruling 1) is now enforced.
- **`B-02-15` — COMPLETED and AUTHORIZED**: orchestrator commit
  `phase-02: review config, pain and late helpers [F08]` with **explicit paths only** (never
  `git add -A`; `apps/web/.vite/`, `.openidea/` and the pre-existing `.commandcode/taste/taste.md`
  modification stay out), then QA re-runs a fresh `git clone` re-check. Paths and expected numbers
  in §Fresh-Clone Re-check below. Must close before the Phase 02 gate.
- **`B-02-02` / `B-02-03` / `B-02-04` / `B-02-07` / `B-02-09` / `B-02-11` / `B-02-13`** —
  unchanged, still open, must close before the Phase 02 gate (one commit/clone may cover several).
- **`B-02-05` / `B-02-08` / `B-02-10` / `B-02-12`** — unchanged (non-blocking, owned by later
  phase cards).
- **`B-01-01` / `B-02-01` / `B-02-06`** — closed, not reopened. Standing gate checks applied:
  **8** `Done` lines; four-environment `pnpm test`.
- **DR-31** (new, in `docs/reports/decisions.md`) — F08 ACCEPT: `D-01-F08-1` closed by rework 1
  within R-01's scope with the accepted grammar un-narrowed; `B-02-14` closed; `B-02-15` authorized
  with paths and expected numbers; QA Notes N1-N4 ruled; guard pins unchanged (49 / 97).
- **Card amendment (PM-owned, no scope change):** the **F09** card's "QA-owned only" line now names
  `tests/f01/workspace-contract.test.mjs` (exact `src` pin 49 → **51**: `review/schemas.ts` +
  `review/schemas.test.ts`) and `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (exact
  runtime surface 97 → **103**: the six REQ-F09-9 schema values; `QA confirms the measured set`) —
  closing the `D-01-F06-1` class gap before F09 is issued. **No F08 card change** at this gate: the
  clarifications recorded at round 1 (REQ-F08-3 + AC-F08-6) stand.
- **PM doc edits at this gate** (gate, `state.md`, `status.md`, `backlog.md`, `decisions.md` DR-31,
  `memory-bank/**`, the F09 card line) are documentation only — no code, config or test touched.
  F09 QA's root gauntlet (`pnpm format:check`, `pnpm lint`) is the confirming run for the markdown
  formatting of these files; the round-2 evidence above predates them.

## Fresh-Clone Re-check (`B-02-15`, after the commit)

Expected numbers at the F08 commit, from a fresh `git clone`: clone `git status --short` clean
before and after; `pnpm install --frozen-lockfile` 0; `pnpm lint` 0; `pnpm typecheck` **8** `Done`;
`pnpm test` **45 files / 993 tests** with `NODE_ENV` unset, `development`, `test` and `production`;
`pnpm format:check` 0; `pnpm build` = pinned baseline (`dist/index.html` 0.57 kB, CSS 7.22 kB, JS
348.14 kB │ gzip 108.18 kB, PWA artifacts, precache 7 entries / 347.71 KiB); `pnpm test:e2e` 0 with
the one-line Phase 9 notice; `tests/f01` **75/75** (`src` pin **49**), `tests/f02` 38/38, `tests/f03`
76/76, `tests/f04` **121/121**, `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56, QA Phase 02
Vitest **1995/1995** (f08 **114**), QA Phase 02 `node --test` **186/186**, barrel pin **97**.

## Regression State At This Gate (after rework 1)

- **No red suite.** QA Phase 02 Vitest **1995/1995** ×3, F08 suite **114/114** ×3, F08 source scan
  **26/26** ×3, QA Phase 02 `node --test` guards **186/186**, colocated `packages/shared/src/review`
  **112/112**, `tests/f01` **75/75**, `tests/f02` 38/38, `tests/f03` 76/76, `tests/f04` **121/121**,
  `tests/f05` 89/89, `tests/f06` 56/56, `tests/f07` 56/56; root `pnpm test` **45 files / 993 tests**
  ×4 `NODE_ENV`, `pnpm typecheck` **8** `Done`, `pnpm lint` / `pnpm format:check` 0, `pnpm build` =
  pinned baseline.
- Guard pins unchanged and green: `packages/shared/src` **49** files, barrel **97** symbols — the
  rework added no file and no export, as R-01 predicted.
- **F08 is ACCEPTED (rework loop 1).** The phase proceeds to **F09**.

---

# History — Round 1 Gate (superseded)

Round 1 result: **SEND BACK** (rework 1 of max 3). Round-1 evidence: QA verdict
**PASS WITH NOTES**, 0 blocker / 0 major / **1 minor `D-01-F08-1`**, 8/8 ACs PASS, **113/114** F08
Vitest (red on `D-01-F08-1`, 3/3 runs) + 26/26 `node --test`, **28 mutants / 28 kills**, red-first
evidence recorded; root gauntlet green (`pnpm test` 45 files / 988 tests ×4 `NODE_ENV`,
`pnpm typecheck` 8 `Done`, `pnpm build` = pinned baseline).

**Defect `D-01-F08-1` (minor).** `computeLateByHours` accepted calendar-impossible instants because
`parseUtcInstantMs` relied on `Date.parse` and V8 rolls such components over:

| Input (`sessionEnd`) | Expected | Actual (round 1) |
|---|---|---|
| `2026-02-30T10:00:00Z` | throws `RangeError` | returned `96` |
| `2026-02-29T10:00:00Z` (2026 not leap) | throws `RangeError` | returned `120` |
| `2026-04-31T10:00:00Z` | throws `RangeError` | returned `96` |
| `2026-02-30T10:00:00+07:00` | throws `RangeError` | returned `103` |
| `2026-12-06T24:00:00Z` | throws `RangeError` | returned `12` |

**PM ruling: fixed now**, not accepted with backlog — REQ-F08-3 says an unparseable instant throws
`RangeError`, and a string naming a day that does not exist names no instant (ECMA-262 requires
in-range components, so the rollover is engine-specific leniency: the same input is accepted in Node
and rejected elsewhere, and the computed hours belong to a **different** instant); the package's own
`isoDateTimeSchema` rejects exactly these inputs and F09 will run it on the stored
`sessionEnd`/`reviewedAt` that feed this helper; ACCEPT + backlog would leave a red QA test in an
accepted feature (`B-01-06` precedent) and deleting/skipping the test would weaken coverage.

**Rework instruction R-01** (as issued): module-local calendar/time-of-day component bounds in
`packages/shared/src/review/late.ts` — month `1-12`, day `1..daysInMonth(year, month)` with the
Gregorian leap rule (`y%4===0 && y%100!==0 || y%400===0`), `hour ≤ 23`, `minute ≤ 59`, `second ≤ 59`,
checked **as written** for both the `Z` and numeric-offset forms, throwing `RangeError` in both
argument positions; **no F01 import** (REQ-F08-5 + the QA source scan stand); allowed files
`packages/shared/src/review/late.ts`, `review/late.test.ts`, the F08 dev report; accepted grammar not
narrowed; the delivered `D-01-F08-1` test must flip PASS **unedited**.

**Round-1 rulings that carry forward unchanged (DR-30):** dev flag 1 — `ReviewConfig = typeof
REVIEW_CONFIG` is the contract (a widening belongs to the consuming phase's card); dev flag 2 — the
accepted instant grammar (`Date`, or an ISO instant with `Z`/numeric offset; naive and date-only
rejected) is the contract; `B-02-14` pinned exactly inside the F08 suite; QA guard adaptations
**DR-30 A** (`tests/f01` exact `src` pin 43 → **49**; barrel exact surface 93 → **97**, diff
`+18/−0`); other QA notes (same-realm `Date`, `isLateReview(Infinity) === true`, `derivePainLevel`
trusting its input, erased types) accepted as-is; F08 card clarified (REQ-F08-3 + AC-F08-6,
clarification only, nothing weakened); no F08 commit while SEND BACK.

No escalation at either round: `D-01-F08-1` was a defect against an existing requirement, not a
spec contradiction.
