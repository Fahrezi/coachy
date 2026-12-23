# F03 — readiness §6.1 and rules R15–R22 (7D)

## Goal

Implement Review §6.1 readiness status (`computeReadiness`, green/amber/red with reasons), rules R15–R22
in their own files (`id`, `why`, ≥ 3 tests), the R16 challenge tip wiring from the shared translation
table, and the strength helpers the rules share. Additive barrel export of `computeReadiness` and the
readiness types.

## Spec References

- Review §6.1 readiness bullets; §6.2 R15–R22 table + strength guardrails; §6.3 `REVIEW_CONFIG`;
  §2.3 challenge tips; §7 Phase 7D lines 307–315.
- Shared `REVIEW_CONFIG` (`readiness.lowFeel`, `soreRed`, `loadRatioAmber`, `pain.sameAreaDays`,
  `challenge.*`, `strength.*`), `REVIEW_TRANSLATION_EN.challenges[id].tip`, `derivePainLevel`.
- DR-95, DR-97, DR-98.

## Requirements

- REQ-F03-1: `src/readiness.ts` exports `computeReadiness(context: EvaluateContext): ReadinessResult`
  (`{ status, reasons }`, deterministic reason order, pure, no clock/randomness/host TZ).
  - **red**: derived `pain` in any run/strength review of the last 7 days; **or** `feltStrength <= 2` AND
    RPE at least 2 above expected in 2 of the last 3 run sessions; **or** next-day `legSoreness === 3` on
    2 consecutive follow-ups.
  - **amber** (when not red): a `niggle` in the last 7 days; **or** `feltStrength <= 2` on any one of the
    last 2 reviews (runs or strength); **or** next-day soreness ≥ 2 after strength; **or** load ratio
    > 1.3 (`REVIEW_CONFIG.readiness.loadRatioAmber`); **or** `tank === 'empty'` on an easy run.
  - **green**: otherwise. Every status carries its triggering reasons (codes + plain text).
  - Load ratio = last 7 days running km ÷ average weekly km over the prior 28 days; zero chronic load
    → no amber from this arm. "Expected RPE" uses `ENGINE_CONFIG.expectedRpe` by session kind (DR-97);
    unmatched activity uses the default.
- REQ-F03-2: one file per rule `r15-pain-escalation.ts` … `r22-low-feel-streak.ts`, each exporting
  `export const R1N: Rule = { id, code, why, evaluate }` with exact codes: R15 `pain_escalation`,
  R16 `challenge_pattern`, R17 `skip_pattern`, R18 `strength_progress`, R19 `strength_add_set`,
  R20 `strength_overreach`, R21 `strength_to_run_conflict`, R22 `low_feel_streak`.
- REQ-F03-3: R15 — derived `pain`; or same `area` in ≥ 2 reviews within 14 days; or severity rises across
  3 consecutive reviews in the same area. `alert` advice (rest; see a qualified professional if it
  persists/repeats) + `reduce_volume` or `swap_quality_for_easy` draft for the next session; repeated
  niggle same area → `warn` only.
- REQ-F03-4: R16 — the same run challenge id in ≥ 3 of the last 6 run reviews → `info` advice with the
  tip from `REVIEW_TRANSLATION_EN.challenges[id].tip`; `tip === null` (`other`) → no tip advice; cooldown
  14 days using `context.recentAdvice` (`ruleId: 'R16'`, same challenge key, date within 14 days →
  suppressed). No new tip table is created.
- REQ-F03-5: R17 — same `completionReason` on 3 skipped or shortened sessions in 4 weeks → `info`
  advising to move the session or shorten the plan; `repeat_week` draft only when 2 key sessions
  (quality or long) were missed. R22 — `feltStrength <= 2` on 3 consecutive reviews (runs or strength,
  ordered by session date) → `warn` + `extend_recovery` draft.
- REQ-F03-6: R18 — all working sets reach planned reps and `repsInReserve >= 2` on 2 consecutive
  sessions of the same exercise, `form !== 'breaking_down'`, running readiness green, phase `base` or
  `build` (green) → `strength_increase_weight` draft: +2.5 kg upper / +5 kg lower (or smallest plate),
  rounded to the plate step. Never in `peak`/`taper`.
- REQ-F03-7: R19 — `extraSetsPossible >= 2` and `repsInReserve >= 3` on 2 consecutive sessions, phase
  `base`, readiness green, sets below template max (default 4) → `strength_add_set` (+1); never in
  `build`, `peak` or `taper`.
- REQ-F03-8: R20 — `repsInReserve === 0` or any set below planned reps on 2 consecutive sessions, or
  `form === 'breaking_down'`, or `difficulty === 'harder'` on 2 consecutive sessions → `strength_hold`;
  on a third occurrence `strength_reduce` (−5% to −10% weight or −1 set). In `peak`/`taper` only
  `strength_reduce` is emitted. R21 — next-day `legSoreness >= 2` after lower-body strength and a
  quality or long run within 48 h → `warn`; after 2 occurrences `strength_move_earlier` (earliest
  weekday) or a lighter version before quality days.
- REQ-F03-9: strength helpers (`strength-helpers.ts`, optional) provide pure lower-body classification
  from `ENGINE_CONFIG` (pattern/allowlist), plate rounding, consecutive-session grouping and working-set
  checks; shared by R18–R21 and tested once. No duplication of `REVIEW_CONFIG` numbers.
- REQ-F03-10: all rules deterministic, non-mutating, thresholds from `ENGINE_CONFIG`/`REVIEW_CONFIG`,
  advice plain text ≤ 400 chars; `computeReadiness` and every R15–R22 rule has ≥ 3 colocated tests
  (trigger / no-trigger / edge).
- REQ-F03-11: `src/index.ts` adds only the barrel export of `computeReadiness` and its types
  (`ReadinessStatus`, `ReadinessResult`, `ReadinessReason`); `index.test.ts` extended additively.
- REQ-F03-12: no AI/UI/network/logging; no change outside allowed files.

## Scope In

- `readiness.ts` + test; R15–R22 files + tests; optional `strength-helpers.ts` + test; additive barrel
  export.

## Scope Out

- `evaluate`/registry (F04); R01–R14 (F02); pipeline/guardrails (F01); any UI/AI.
- No new shared exports; the tip table is reused from the shared translation file.

## Interface Contract

`computeReadiness(context: EvaluateContext): ReadinessResult` with
`ReadinessStatus = 'green' | 'amber' | 'red'`, `ReadinessReason = { code: string; message: string }`.
R15–R22 are `Rule` objects from `../types.ts`, same shape as F02 rules; they emit `AdjustmentDraft`s
with `ruleId` set and level/step params per `ENGINE_CONFIG`. `RuleResult` unchanged.

## Allowed Files

- `packages/coach-engine/src/readiness.ts` and `readiness.test.ts`
- `packages/coach-engine/src/rules/r15-pain-escalation.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r16-challenge-pattern.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r17-skip-pattern.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r18-strength-progress.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r19-strength-add-set.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r20-strength-overreach.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r21-strength-to-run-conflict.ts` and `.test.ts`
- `packages/coach-engine/src/rules/r22-low-feel-streak.ts` and `.test.ts`
- `packages/coach-engine/src/rules/strength-helpers.ts` and `.test.ts` (optional)
- `packages/coach-engine/src/index.ts` and `index.test.ts` (additive only)
- `docs/reports/phase-08/features/F03-readiness-and-r15-r22-dev-report.md`

QA-owned only: `tests/phase-08/f03-readiness-r15-r22/**`, `tests/fixtures/phase-08/**`, and — **DR-103
authorization, exact/stricter F03 pin updates only, nothing deleted, lowered or skipped** —
`tests/phase-08/f01-engine-foundation/f01-source-pins.test.mjs` and
`tests/phase-08/f02-r01-r14/f02-source-pins.test.mjs`: barrel runtime surface **6 → 7**
(`computeReadiness`) and the readiness types arm, flat `src` file set **11 → 13** (`readiness.ts`,
`readiness.test.ts`), and the flat `src/rules` exact inventory gaining the 8 R15–R22 rule pairs +
`strength-helpers.ts`/`strength-helpers.test.ts` (**18** files), every `deepStrictEqual` exact set kept.
No other pin.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | `computeReadiness` produces red/amber/green per §6.1 with reason codes; deterministic; pure | `readiness.test.ts` + QA matrix |
| AC-F03-2 | All 8 rule files exist with exact ids/codes/why and ≥ 3 colocated tests each | source scan + colocated |
| AC-F03-3 | R15 fires `alert` on pain, `warn` on repeated niggle; proposes `reduce_volume`/`swap_quality_for_easy` | QA acceptance |
| AC-F03-4 | R16 uses shared tip table, honours 14-day cooldown and `other` (null tip) | QA acceptance |
| AC-F03-5 | R17 `repeat_week` only when 2 key sessions missed; R22 `extend_recovery` on 3 low-feel reviews | QA acceptance |
| AC-F03-6 | R18/R19 success paths and phase/readiness gates; R20 hold then reduce; R21 soreness+48 h conflict | QA acceptance |
| AC-F03-7 | No strength increase proposal in `peak`/`taper` or readiness red or after pain alert | QA acceptance + F04 property |
| AC-F03-8 | No mutation, no host TZ/clock/randomness, thresholds from config; barrel additive | scans + determinism |
| AC-F03-9 | lint/typecheck/tests green; only allowed files changed | root checks |

## Required Test Coverage

- Happy path per status and per rule; no-trigger; edge (7-day pain boundary, 14-day same-area boundary,
  3 consecutive reviews, 6-review window, cooldown 14 days, rir/xsets boundaries, 2nd vs 3rd overreach,
  peak/taper phases, readiness green vs red, missing form/difficulty).
- Invalid/degenerate: empty reviews/strength, missing exercise reviews/fields, unsorted input arrays,
  duplicate dates.
- Security/privacy: no logging, bounded plain advice, no network/storage.
- Determinism: repeated calls deep-equal; context untouched.

## Pre-authorized QA Pins

Extends the coach-engine `src` file-set and per-file import-allowlist arms in
`tests/f01/workspace-contract.test.mjs` (F01's positive pin) additively for the new `readiness.ts`,
8 rule pairs and `strength-helpers.ts`.

**DR-103 (amendment, pre-F03-gate):** the two **phase-08** QA source pins that F03 legitimately
invalidates are also **QA-owned for exact/stricter updates only** — `f01-source-pins.test.mjs` and
`f02-source-pins.test.mjs` (the F01/F02 cards made these pins freeze `src` at F01 + 30 `src/rules`
files and the barrel at six runtime names; F03's REQ-F03-1/2/11 move them). Authorized arms: barrel
runtime **6 → 7** + the readiness types, flat `src` **11 → 13** (`readiness.ts`, `readiness.test.ts`),
`src/rules` exact inventory **+18** (R15–R22 pairs + `strength-helpers` pair). All exact `deepStrictEqual`
sets stay; nothing deleted, lowered, skipped or regex-widened; those two files only — no other
`tests/**` file, no production file, no `tests/f01/lib.mjs`.

## Risks / Notes

- "Consecutive reviews/sessions" ordering key: session date then `id` (DR-97); document in dev report.
- Lower-body classification and plate rounding are DR-97 defaults in `ENGINE_CONFIG`.
