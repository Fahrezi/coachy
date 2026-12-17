# F08 — `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview`

## Goal
Add the engine-owned review logic that is pure and deterministic: one owner-editable
threshold object (`REVIEW_CONFIG`, Review §6.3), the conservative derived pain level
(`derivePainLevel`, Review §2.2 — computed in code, never typed by the user) and the late
review clock (`computeLateByHours` + `isLateReview`). The review schemas (F09) refine their
stored `painLevel` against this function, so the table cannot drift.

## Spec References
- `COACH_APP_REVIEW_SPEC.md` Phase 7A prompt: "Implement `derivePainLevel(entries)` per
  Section 2.2 and `computeLateByHours(sessionEnd, reviewedAt)`"; acceptance: "the derived
  pain table matches Section 2.2 exactly"; tests "derivePainLevel table tests (severity 3
  ache none = niggle; severity 4 = pain; severity 2 sharp = pain; effect slowed = pain)".
- Review Spec §2.2 (the pain table, verbatim): `pain if any entry has severity >= 4, or
  character in (sharp, burning), or effect in (slowed, stopped)`; `niggle if there are
  entries but none of the above`; `none otherwise`. "The derived level overrides the label".
- Review Spec §1.4 (late reviews allowed up to 7 days; store `lateByHours`), §1.5 (pain is
  engine-owned and conservative), §1.8 + §6.3 (`REVIEW_CONFIG` = the single threshold
  object), §4 ("Pending reviews stay available for 7 days and show 'late' after 12 hours").
- `docs/reports/decisions.md` DR-19 (config placement, strict `>` at 12 hours, clamping,
  structural input type to avoid an import cycle with F09).

## Requirements
- REQ-F08-1: `packages/shared/src/review/config.ts` exports `REVIEW_CONFIG` with **exactly**
  the Review §6.3 object and no extra keys:
  `lateReviewMaxDays: 7`, `lateAfterHours: 12`,
  `pain: { painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 }`,
  `challenge: { repeatCount: 3, window: 6, tipCooldownDays: 14 }`,
  `strength: { rirProgressMin: 2, extraSetsMin: 2, rirAddSetMin: 3, maxSetsDefault: 4,
  upperStepKg: 2.5, lowerStepKg: 5, reduceWeightPct: [5, 10] }`,
  `readiness: { lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 }`.
  The object and its nested objects/arrays are frozen (`Object.freeze`); `type ReviewConfig`
  is exported.
- REQ-F08-2: `packages/shared/src/review/pain.ts` exports the structural input type
  `PainEntryLike = { severity: number; character?: string | null; effect: string }` and
  `derivePainLevel(entries: readonly PainEntryLike[]): PainLevel` where
  `PainLevel = PainLabel` (`'none' | 'niggle' | 'pain'`, F07). Rules, using
  `REVIEW_CONFIG.pain`:
  1. `'pain'` if **any** entry has `severity >= REVIEW_CONFIG.pain.painSeverityMin`, or a
     `character` of `'sharp'` or `'burning'`, or an `effect` of `'slowed'` or `'stopped'`;
  2. else `'niggle'` if `entries.length > 0`;
  3. else `'none'`.
  It never throws, never mutates `entries`, ignores `character: undefined | null`, and does
  not look at `area`, `side`, `when` or the user's label.
- REQ-F08-3: `packages/shared/src/review/late.ts` exports
  `computeLateByHours(sessionEnd: string | Date, reviewedAt: string | Date): number`: the
  difference in hours rounded to 2 decimal places, clamped at `0` when `reviewedAt` is not
  after `sessionEnd`. It accepts a `Date` or a UTC ISO-8601 string, throws `RangeError` for
  an unparseable instant, and never reads the clock (`Date.now()` is not used).
  **PM clarification at the F08 gate (rework 1, DR-30 B — no scope change, nothing weakened):**
  an instant whose written components name a date or time of day that does not exist
  (`2026-02-30T10:00:00Z`, `2026-02-29T10:00:00Z` in a non-leap year, `2026-04-31T10:00:00Z`,
  `2026-12-06T24:00:00Z`, and the same with a numeric offset) is **not parseable** and throws
  `RangeError`, consistent with the package's own `isoDateTimeSchema` (`isRealCalendarDate`).
  An engine rollover (V8 accepts these and shifts the day) is not acceptable: the check is
  module-local (no F01 import — REQ-F08-5 stands) and validates month `1-12`, day within the
  month (Gregorian leap-year rule), `hour ≤ 23`, `minute ≤ 59`, `second ≤ 59` **as written**,
  for both the `Z` and numeric-offset forms. The accepted grammar is otherwise confirmed as
  implemented: `Date`, or an ISO-8601 instant with an explicit designator (`Z` or a numeric
  offset); naive timestamps and date-only strings throw `RangeError`.
- REQ-F08-4: `late.ts` exports `isLateReview(lateByHours: number, config: ReviewConfig =
  REVIEW_CONFIG): boolean` → `true` only when `lateByHours > config.lateAfterHours`
  (strictly after 12 hours; exactly 12 is **not** late). Returns `false` for negative or
  `NaN` input without throwing.
- REQ-F08-5: the modules import only each other and F07's types (`painLabelSchema`,
  `PainLabel`, `painCharacterSchema`, `painEffectSchema`); the rule thresholds come from
  `REVIEW_CONFIG` — no magic number is repeated in code.
- REQ-F08-6: `packages/shared/src/index.ts` re-exports `REVIEW_CONFIG`, `ReviewConfig`,
  `PainEntryLike`, `derivePainLevel`, `PainLevel`, `computeLateByHours`, `isLateReview`.
- REQ-F08-7: no I/O, no network, no `console.`, no `eval`; the 7-day window
  (`lateReviewMaxDays`) is only exported as configuration here — its UI/engine enforcement
  belongs to Phases 7B and 8.

## Scope In
- `review/config.ts`, `review/pain.ts`, `review/late.ts`, the barrel update, colocated tests.

## Scope Out
- The review zod record schemas (F09) — they import this feature and refine against it.
- Readiness classification (Review §6.1) and rules R15-R22 (Phase 8 / 7D), including the
  "same area in 2 of 14 days" and "severity rising over 3 reviews" logic that uses
  `REVIEW_CONFIG.pain.sameAreaDays`.
- Any UI "late" badge, the 7-day pending window, `plannedSessionId` lookup (Phase 7B).

## Interface Contract
```ts
// packages/shared/src/review/config.ts
export const REVIEW_CONFIG: Readonly<{
  lateReviewMaxDays: 7; lateAfterHours: 12;
  pain: Readonly<{ painSeverityMin: 4; niggleMax: 3; sameAreaDays: 14 }>;
  challenge: Readonly<{ repeatCount: 3; window: 6; tipCooldownDays: 14 }>;
  strength: Readonly<{ rirProgressMin: 2; extraSetsMin: 2; rirAddSetMin: 3; maxSetsDefault: 4;
    upperStepKg: 2.5; lowerStepKg: 5; reduceWeightPct: readonly [5, 10] }>;
  readiness: Readonly<{ lowFeel: 2; soreRed: 3; loadRatioAmber: 1.3 }>;
}>;
export type ReviewConfig = typeof REVIEW_CONFIG;

// packages/shared/src/review/pain.ts
export interface PainEntryLike { severity: number; character?: string | null; effect: string; }
export type PainLevel = PainLabel;
export function derivePainLevel(entries: readonly PainEntryLike[]): PainLevel;

// packages/shared/src/review/late.ts
export function computeLateByHours(sessionEnd: string | Date, reviewedAt: string | Date): number;
export function isLateReview(lateByHours: number, config?: ReviewConfig): boolean;
```

## Allowed Files
- `packages/shared/src/review/config.ts`, `packages/shared/src/review/pain.ts`,
  `packages/shared/src/review/late.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/review/*.test.ts`
- `docs/reports/phase-02/features/F08-review-config-pain-late-helpers-dev-report.md`

QA-owned only: `tests/phase-02/f08-*/**`, `docs/reports/phase-02/features/F08-*-test-report.md`,
`tests/f01/workspace-contract.test.mjs` (F08 adds `review/config.ts`, `review/pain.ts`,
`review/late.ts` and their colocated `review/*.test.ts` files under `packages/shared/src`, so
the recursive exact `packages/shared/src` pin grows **43 → 49** files — the exact set is the one
the dev report lists — and the file-count floor follows: DR-14 item 3 / DR-24 A / DR-25 A /
DR-26 A / DR-27 A / DR-28 A / DR-29 A, scoping-only, exact set, stricter), and
`tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact barrel-symbol pin
**93 → 97** with the four REQ-F08-6 runtime exports `REVIEW_CONFIG`, `derivePainLevel`,
`computeLateByHours`, `isLateReview`; `ReviewConfig`, `PainEntryLike` and `PainLevel` are erased
types and must not appear in the runtime surface; QA confirms the measured exact set, PM
re-confirms at the F08 gate). F08 QA may also (optional, QA-owned, backlog `B-02-14`) tighten the
F07 bundle assertion that accepts either felt-strength list to pin `REVIEW_ENUMS.feltStrength` =
`FELT_STRENGTH_IDS` exactly (PM ruling at the F07 gate, DR-29 B ruling 1). **No
`tests/f04/dependency-contract.test.mjs` action** (`B-02-06` closed at the F05 gate).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F08-1 | The §2.2 table matches exactly: severity 3 + `character: 'ache'` + `effect: 'none'` → `niggle`; severity 4 → `pain`; severity 2 + `character: 'sharp'` → `pain`; severity 1 + `effect: 'slowed'` → `pain`; severity 2 + `effect: 'stopped'` → `pain`; severity 1 + `character: 'burning'` → `pain`; severity 3 + `effect: 'changed_form'` → `niggle`; severity 0 + `effect: 'none'` → `niggle` | unit + QA table test (every row) |
| AC-F08-2 | `derivePainLevel([]) === 'none'`; a missing/`null` character never triggers `pain`; one triggering entry among three non-triggering ones → `pain`; the input array and its entries are not mutated | unit + QA boundary tests |
| AC-F08-3 | `derivePainLevel` reads its thresholds from `REVIEW_CONFIG` (no literal `4`, `'sharp'`, `'burning'`, `'slowed'`, `'stopped'` repeated outside `config.ts`/the documented character-effect sets) | QA source scan |
| AC-F08-4 | `REVIEW_CONFIG` deep-equals the §6.3 object, has no extra or missing key, and is frozen (nested objects and the `reduceWeightPct` array included) | unit + QA structural test |
| AC-F08-5 | `computeLateByHours` returns 0 for identical instants, `12` for 12 hours, `12.5` for 12 h 30 min, `168` for 7 days, and `0` when `reviewedAt` precedes `sessionEnd`; it accepts `Date` and UTC ISO strings; results are rounded to 2 decimals | unit + QA table |
| AC-F08-6 | `computeLateByHours` throws `RangeError` for `'not-a-date'`, `''` and `new Date('x')`, **and for an instant whose calendar date or time of day does not exist** (`2026-02-30T10:00:00Z`, `2026-02-29T10:00:00Z`, `2026-04-31T10:00:00Z`, `2026-12-06T24:00:00Z`, incl. numeric-offset forms) — PM clarification at the F08 gate, DR-30 B; it never calls `Date.now()` | unit + QA failure tests + source scan |
| AC-F08-7 | `isLateReview(12) === false`, `isLateReview(12.01) === true`, `isLateReview(13) === true`, `isLateReview(0) === false`, `isLateReview(-1) === false`, `isLateReview(NaN) === false`; a custom config object is honoured | unit + QA boundary tests |
| AC-F08-8 | Barrel exports all seven names (REQ-F08-6); root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | developer + QA command runs |

## Required Test Coverage
- happy path: each row of the §2.2 table; a review 13 hours late.
- boundaries: severity exactly 3 vs 4; `character` absent/`null` vs `'sharp'`/`'burning'` vs
  `'ache'`; `effect` `'none'`/`'changed_form'` vs `'slowed'`/`'stopped'`; exactly 12 hours
  late; 7 days (168 h); negative difference.
- invalid input: non-array input to `derivePainLevel` is not part of the contract — the
  function trusts its typed input and must not throw for `[]`; `computeLateByHours`
  invalid instants throw `RangeError`.
- failure modes: `isLateReview(NaN)`/negative returns `false`; frozen config throws on
  mutation in strict mode (assert with `Object.isFrozen`).
- security/XSS: not applicable (no text output).
- privacy invariants: no I/O, no network, no `console.`, no clock.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- Strict `>` at `lateAfterHours` and clamping negatives to 0 are PM defaults (DR-19); both
  are pinned by AC-F08-5/7 so the UI (Phase 7B) and rules (Phase 8) agree.
- `PainEntryLike` is structural on purpose: F09's `PainEntry` must be assignable to it, and
  F08 must not import F09 (cycle).
- `REVIEW_CONFIG` is frozen: a runtime owner override (a settings-driven config) would be a
  later card that passes a config object to the pure functions — `isLateReview` already
  accepts one, `derivePainLevel` does not gain a parameter in this phase.
