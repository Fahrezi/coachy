# F05 — Schemas: `Template`, `Plan` (+ `PlanWeek`), `PlannedSession`

## Goal
Add the plan-side shapes: the declarative template document (structure only — no grammar
evaluation), the generated plan record (template id, version, input hash, weeks) and the
planned session that every later feature points at (`plannedSessionId` in activities,
reviews, calendar events and adjustments). This feature also lands the plan's pace targets
and the strength-template link.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` Phase 1 prompt schema list (`Template`, `Plan`,
  `PlannedSession`).
- `COACH_APP_BUILD_PLAN_V2.md` §4.1 (template JSON shape and example; "The template is
  declarative data only … Reject unknown fields, files larger than 256 KB, and strings
  longer than 500 characters"; pace grammar is regex-only and belongs to `parseTemplate`),
  §4.2 step 5-6 ("Place sessions on the days from `weekPattern`, add strength sessions on
  the user's strength days … Output a `Plan` object with `version`, `createdAt`,
  `templateId`, the input hash, the weeks").
- Appendix B (weekly structure: Saturday quality, Sunday long, strength A/B/C on the
  strength days) and Appendix D (strength template ids A/B/C, loading phases).
- `COACH_APP_REVIEW_SPEC.md` §4 ("Review: <session title>"), §6.2 (phase names `base`,
  `build`, `peak`, `taper`).
- `COACH_APP_BUILD_PLAN_V2.md` §Phase 10 ("one event per planned session with a stable id
  mapping", "description with the structure and target paces"), §Phase 9 (Home: "today's
  session with target paces").
- `docs/reports/decisions.md` DR-17 (strict objects, envelope), DR-18 (PM defaults:
  `PlannedSession`/`PlanWeek` field names, `targets` shape, phase enum, structure-only
  template validation; `Template` is a document with a slug `id`, not a ULID record).

## Requirements
- REQ-F05-1: `packages/shared/src/domain/template.ts` exports `TEMPLATE_SCHEMA_VERSION = 1`
  and `templateSchema` (strict object at every level) with exactly the §4.1 keys:
  `schemaVersion: z.literal(1)`, `id` (string 1-100), `name` (string 1-200), optional
  `author` (string 1-200), `target` (`{ distance_m }` number > 0 ≤ 200000), `runsPerWeek`
  (integer 1-14), `weeks` (`{ min, ideal, max }` integers 1-104), `constraints`
  (`{ maxWeeklyIncreasePct: number 0-100, allowLongRunShareAbove: number 0-1,
  recoveryWeekEvery: integer 1-12, recoveryWeekFactor: number 0-1, maxLongRunKm: number
  0-200, taperWeeks: integer 0-16 }`), `weekPattern` (`{ quality: weekday, long: weekday,
  strength: weekday[] ≤ 7 with no duplicates }`), `phases` (array 1-20 of
  `{ name: string 1-50, fraction: number 0-1 }`), `progression`
  (`{ long: { startKm, peakKm, stepKm }, quality: { startKm, peakKm, stepKm? } }`),
  `sessions` (array 1-500 of `{ id: string 1-100, phase: string 1-50, slot: 'quality' | 'long',
  kind: string 1-50, segments: array 1-50 of segment }`), and optional `tests` (array
  ≤ 20 of `{ week: integer 1-104 | string 1-50, kind: string 1-50, distance_m: number
  > 0 ≤ 200000, label: string 1-200 }`).
- REQ-F05-2: A template segment is a strict object:
  `type` (string 1-50), optional `distanceKm` (number > 0 ≤ 200 **or** string 1-50),
  optional `pace` (string 1-50), optional `count` (integer 1-100), optional `seconds`
  (integer 1-3600). `startKm` is a number > 0 ≤ 200 **or** a string 1-500 (the expression
  form, e.g. `"max(longestRecentRunKm + 1, 10)"`).
- REQ-F05-3: Template validation in this feature is **structural only**: pace tokens,
  `distanceKm` tokens (`fill`, `progress`, `progress-<N>`), expression strings, fraction
  sums, `phase` cross-references and the 256 KB file limit are **not** checked here — they
  belong to the Phase 4 `parseTemplate` card. No code may `eval` or construct functions from
  any template string.
- REQ-F05-4: `packages/shared/src/domain/plan.ts` exports `plannedTargetSchema`
  (`{ label: string 1-50, paceSecPerKm: integer 1-3600 | null }`, strict object) and
  `plannedSessionSchema` (strict object): `id` (`ulidSchema`), `weekNo` (integer 1-104),
  `day` (`weekdaySchema`), `date` (`localDateSchema`), `slot` (`'quality' | 'long' |
  'strength'`), `kind` (string 1-50), `title` (string 1-200), `plannedDistanceM` (number
  0-200000), `targets` (array of `plannedTargetSchema`, ≤ 10), `strengthTemplate`
  (`strengthTemplateSchema` from `domain/strength.ts`, F04, or `null`),
  `templateSessionId` (string 1-100 or `null`).
- REQ-F05-5: `plan.ts` exports `planWeekSchema` (strict object): `weekNo` (integer 1-104),
  `phase` (`'base' | 'build' | 'peak' | 'taper'`), `startDate` (`localDateSchema`),
  `plannedKm` (number 0-500), `isRecovery` (boolean), `sessions` (array of
  `plannedSessionSchema`, 1-14 items).
- REQ-F05-6: `plan.ts` exports `planSchema` (strict object) and `type Plan`: the F01 record
  envelope plus `templateId` (string 1-100), `version` (integer ≥ 1), `inputHash` (string
  1-128) and `weeks` (array of `planWeekSchema`, 1-104 items). Session status
  (`done`/`partial`/`missed`) is **not** stored on the plan — it is derived from activities
  (Phase 6/8). Planner warnings (compressed plan, stale fitness, long-run share, volume
  ramp) are returned by `generatePlan`, not stored in `Plan`.
- REQ-F05-7: `PlannedSession.id` is a ULID so it can be referenced by
  `Activity.plannedSessionId` (F04), `RunReview.plannedSessionId` (F09), adjustment targets
  (F06) and calendar event ids (Phase 10). `strengthTemplate` is non-null exactly when
  `slot === 'strength'` (cross-field rule, error path names `strengthTemplate`).
- REQ-F05-8: `packages/shared/src/index.ts` re-exports `TEMPLATE_SCHEMA_VERSION`,
  `templateSchema`, `Template`, `plannedTargetSchema`, `plannedSessionSchema`,
  `PlannedSession`, `planWeekSchema`, `PlanWeek`, `planSchema`, `Plan`.

## Scope In
- `domain/template.ts`, `domain/plan.ts`, the barrel update, colocated tests.

## Scope Out
- `parseTemplate`, CSV conversion, pace-grammar regex, named-function expression parser
  (`max`, `min`, `round`), file size limits, `generatePlan`, `rebaselinePlan`, `diffPlans`
  → Phase 4 (`packages/planner`).
- `Plan` diff/undo storage, plan versions in Drive (Phase 5/13).
- Session status derivation and "missed" marking (Phase 6/8).
- `Activity`, `StrengthSession` (F04), agent schemas (F06), review schemas (F09).

## Interface Contract
```ts
// packages/shared/src/domain/template.ts
export const TEMPLATE_SCHEMA_VERSION = 1;
export const templateSchema: z.ZodObject<...>;   // strictObject tree, no envelope
export type Template = z.infer<typeof templateSchema>;

// packages/shared/src/domain/plan.ts
export const plannedTargetSchema: z.ZodObject<...>;
export type PlannedTarget = z.infer<typeof plannedTargetSchema>;
export const plannedSessionSchema: z.ZodObject<...>;  // strictObject, no envelope (id is a ULID field)
export type PlannedSession = z.infer<typeof plannedSessionSchema>;
export const planWeekSchema: z.ZodObject<...>;
export type PlanWeek = z.infer<typeof planWeekSchema>;
export const planSchema: z.ZodObject<...>;            // strictObject + recordBaseShape
export type Plan = z.infer<typeof planSchema>;
```
`Template` is a **document**, not a stored record (DR-18): it keeps `schemaVersion: 1`, has a
slug `id` (`marathon-2day-v1`) and no `createdAt`/`updatedAt`/`deletedAt`. When Phase 4
stores a template it wraps it in its own record.

## Allowed Files
- `packages/shared/src/domain/template.ts`, `packages/shared/src/domain/plan.ts`
- `packages/shared/src/index.ts`
- colocated tests `packages/shared/src/domain/*.test.ts`
- `docs/reports/phase-02/features/F05-template-plan-session-schemas-dev-report.md`

QA-owned only: `tests/phase-02/f05-*/**`, `docs/reports/phase-02/features/F05-*-test-report.md`,
`tests/f01/workspace-contract.test.mjs` (F05 adds `domain/{template,plan}.ts` + their colocated
tests, so the recursive exact `packages/shared/src` pin grows **29 → 33** files and the
file-count floor follows — DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A, scoping-only, exact set,
stricter), `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` (extend the exact
barrel-symbol pin **34 → 40** with the six REQ-F05-8 runtime symbols:
`TEMPLATE_SCHEMA_VERSION`, `templateSchema`, `plannedTargetSchema`, `plannedSessionSchema`,
`planWeekSchema`, `planSchema`; the five types `Template`, `PlannedTarget`, `PlannedSession`,
`PlanWeek`, `Plan` are erased at runtime), and `tests/f04/dependency-contract.test.mjs` — the
authorized QA-only DR-14 adaptation for `D-01-F04-1` / `B-02-06` (backlog `B-02-06`, **DR-26
B**: `packages/shared` importer must declare exactly `zod`; the other five `packages/*`
importers stay empty; per-importer membership check kept, no assertion lowered; must close
before the Phase 02 gate).

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F05-1 | The §4.1 example template (all four sessions, the `tests` entry with `week: 'fraction:0.55'`, `startKm: "max(longestRecentRunKm + 1, 10)"`, `distanceKm: 'fill'`/`'progress'`/`'progress-8'`, `pace: 'threshold+5s'`) parses without grammar evaluation; a template without `tests` and without `author` also parses | unit + QA happy path |
| AC-F05-2 | `templateSchema` rejects an unknown key at every level (root, `constraints`, `weekPattern`, `phases[]`, `progression.long`, `sessions[]`, a segment, `tests[]`), a missing `target`, `runsPerWeek: 0` and `15`, `recoveryWeekEvery: 0`, `phases: []`, a 501-char `name`, a 501-char `startKm` string, a 51-char segment `pace` string, duplicate `weekPattern.strength` weekdays, and `schemaVersion: 2` | unit + QA invalid table |
| AC-F05-3 | No template string is ever executed: `template.ts` contains no `eval`, no `new Function`, no `Function(` | QA source scan |
| AC-F05-4 | A valid `Plan` (envelope, `templateId`, `version: 1`, `inputHash`, two weeks with quality/long/strength sessions) parses; `plannedSessionSchema` gives each session a ULID `id` that validates as a ULID | unit + QA happy path |
| AC-F05-5 | `PlannedSession` rejects a non-ULID `id`, `weekNo: 0`, `day: 'sunday'`, `date: '2026-12-6'`, `slot: 'easy'`, `plannedDistanceM: -1`, 11 targets, a 201-char `title`, an extra key; `targets: []` and `strengthTemplate: null` are accepted | unit + QA invalid/boundary tests |
| AC-F05-6 | `slot: 'strength'` with `strengthTemplate: null` fails (error path names `strengthTemplate`), and a non-strength slot with a non-null `strengthTemplate` fails; `slot: 'strength'` with `'A'` passes | unit + QA cross-field tests |
| AC-F05-7 | `PlanWeek` rejects `phase: 'recovery'`, a missing `isRecovery`, `plannedKm: -1`, 0 sessions and 15 sessions; `Plan` rejects 0 weeks, `version: 0`, an unknown key, and a missing envelope field | unit + QA accept/reject tests |
| AC-F05-8 | `PlanWeek.phase` accepts exactly `base`, `build`, `peak`, `taper`; `PlannedSession.slot` accepts exactly `quality`, `long`, `strength`; the A/B/C literal still appears only in `domain/strength.ts` | unit + QA accept/reject + source scan |
| AC-F05-9 | Readable errors for every rejection (issue path + non-empty message); barrel exports all ten names in REQ-F05-8; root `pnpm lint`, `pnpm typecheck` (8 `Done`), `pnpm test` ×4 `NODE_ENV`, `pnpm format:check`, `pnpm build` pass | QA error-shape tests + command runs |

## Required Test Coverage
- happy path: §4.1 example template; a two-week plan with one quality, one long and two
  strength sessions.
- boundaries: `runsPerWeek` 1 and 14, `weeks.min/ideal/max` at limits, `taperWeeks: 0`,
  `fraction: 0` and `1`, segments 1 and 50, sessions 1 and 500, targets 0 and 10, weeks 1
  and 104, `plannedDistanceM: 0`, `plannedKm: 500`, `tests: []` vs absent.
- invalid input: every rejection vector in AC-F05-2/5/6/7, wrong types, extra keys everywhere,
  `schemaVersion` mismatch, missing envelope fields.
- failure modes: `safeParse` of `null`/`{}`/`[]` returns failure without throwing; a
  template with a 501-char string in any nested position fails.
- security/XSS: an `eval`-like string in `pace`, `startKm`, `kind` or `title`
  (`"eval('1+1')"`, `"${process.exit()}"`, `<script>`) is **accepted as plain data** and
  never executed; the module has no eval/Function path.
- privacy invariants: no I/O, no network, no `console.` in the two modules.
- offline / 375 px: not applicable (no UI).

## Risks / Notes
- Structure-only template validation is deliberate (DR-18): Phase 4's `parseTemplate` adds
  the grammar, semantic and size checks on top of this schema. If Phase 4 needs to narrow a
  field (e.g. a fixed token set), it does so in its own card with a new decision record.
- `phases[].name` is a free 1-50 char string (the §4.1 example uses `base`/`build`/`peak`/
  `taper`), but `PlanWeek.phase` is the fixed four-value enum the rule engine uses.
- `PlannedSession.targets` and `title` are PM defaults (DR-18) covering the spec's "target
  paces" display and the "Review: <session title>" card; the Phase 4 generator fills them.
- `Plan` intentionally stores neither session status nor planner warnings.
