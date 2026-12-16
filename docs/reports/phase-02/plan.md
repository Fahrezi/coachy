# Phase 02 Plan — Shared schemas, units, storage contracts + review enums/schemas

## Goal
Give every later phase one validated data foundation: `packages/shared` gets the record
envelope (ULID id, `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt|null`), the zod
schemas and inferred types for `FitnessProfile`, `Goal`, `Template`, `Plan`,
`PlannedSession`, `Activity` (+ laps), `StrengthSession`, `Advice`, `Adjustment`,
`AgentSnapshot`, `AgentOutput`, `UserSettings`, the unit/date helpers (`paceSecPerKm`,
`formatPace`, `parsePace`, `formatDuration`, `parseDuration`, `mondayOfWeek`,
`weeksBetween`, timezone-safe local-date conversion), the Review Spec Phase 7A material
(versioned review enums with an English translation file, the six review schemas,
`derivePainLevel`, `computeLateByHours`), and `packages/storage` gets the `StorageAdapter`
interface plus `mergeRecords` (last-writer-wins with tombstones). Nothing in this phase
touches the network, the database, the Worker or the web app: every module is pure and
unit-tested. Phase 1's placeholder package assertions and the DR-06 allowlist guard are
adapted for the two packages that now hold real code.

## Spec Sources
- `COACH_APP_BUILD_PLAN_V2.md` Section "Phase 1: Shared schemas, units, and storage
  contracts" (schema list, envelope, helpers, `StorageAdapter` + `mergeRecords`, test
  expectations, acceptance).
- `COACH_APP_BUILD_PLAN_V2.md` §3.1 (profile/goal inputs), §4.1 (template JSON shape,
  unknown-field and 500-char string limits), §4.2 (Plan object fields), §5.3 (snapshot
  JSON), §5.4 (agent output JSON + limits), Appendix A (owner example profile keys),
  Appendix D (strength templates A/B/C), "Agent rules" (meters/seconds/seconds-per-km,
  UTC ISO-8601 storage, zod for all external input, free text is untrusted, pure packages).
- `COACH_APP_REVIEW_SPEC.md` Phase 7A prompt + Section 5 (data model and validation
  rules), Section 2.1 (run review fields/enums), Section 2.2 (pain block + derived pain
  table), Section 2.3 (challenge ids + tips), Section 3.1-3.4 (strength enums, skip
  reasons, next-morning follow-up areas), Section 1.4/1.7 (late reviews, versioned enums),
  Section 4 (7-day late window, "late" after 12 hours), Section 6.3 (`REVIEW_CONFIG`).
- `docs/workflow/TIMELINE.md` Phase 2 row; decision records **DR-03** (7A enums/schemas/
  `derivePainLevel` in Phase 2, review Dexie tables in Phase 5) and **DR-02** (7A before
  7B/7C, 7D after Phase 8).
- Precedence used: Roadmap > Review spec > Build Plan V2 > Addendum > Playbook. No
  contradiction between sources changed a Phase 2 behavior; the two spec-silent spots are
  recorded as PM contract defaults in DR-18 (see "Owner Decisions Needed").
- Dependency rule: `AGENTS.md` ("No new dependency without PM record") → DR-14 (allowlist
  amendment), DR-15 (no ULID library), DR-16 (storage stays dependency-free).

## Scope In
- `packages/shared`: record envelope + ULID + date/weekday local-date primitives + untrusted
  free-text schema helper.
- `packages/shared`: unit helpers (`paceSecPerKm`, `formatPace`, `parsePace`,
  `formatDuration`, `parseDuration`) and date helpers (`mondayOfWeek`, `weeksBetween`,
  `toLocalDate` timezone-safe local-date conversion).
- `packages/shared`: the twelve v2 schemas/types listed in the phase prompt.
- `packages/shared`: Review 7A review enums as versioned constants + one English translation
  file, the six review zod schemas, `derivePainLevel`, `computeLateByHours`, `REVIEW_CONFIG`.
- `packages/storage`: `StorageAdapter` interface, `CollectionName`, `mergeRecords`
  (last-writer-wins by `updatedAt`, tombstones, deterministic tie rule), `isTombstone`.
- Colocated Vitest unit tests (`packages/shared/src/**/*.test.ts`,
  `packages/storage/src/**/*.test.ts`) written by the developer, and QA acceptance suites
  under `tests/phase-02/fNN-<slug>/`.
- Phase 1 guard adaptations (QA-owned, PM-confirmed in writing, scoping-only): the DR-06
  dependency allowlist guard and the placeholder-package assertions in `tests/f01/**` for
  `packages/shared` (F01) and `packages/storage` (F10), plus the new "every workspace
  package declares `typecheck`" assertion that closes backlog `B-01-01` (F01).
- `README.md` workspace-layout and "what exists" refresh (F11).
- Three one-line root-config ignore additions in F01 (**DR-22**): `.gitignore` `.vite/`,
  `eslint.config.js` `'**/.vite/**'`, `.prettierignore` `.vite/` — so the generated Vite
  dependency cache no longer fails `pnpm lint`, `pnpm format:check` or the `tests/f01`
  clean-copy command checks.

## Scope Out
- Any UI, route, Worker, storage implementation, IndexedDB/Dexie, Drive, Dexie review tables
  (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts` → **Phase 5**,
  DR-03), file export/import implementation (Phase 5), plan generation (Phase 4), fitness
  math (Phase 3), rule engine R01-R22 (Phase 8 / 7D), AI prompt/gateway (Phases 18-23).
- Template grammar/semantic validation (pace tokens, `distanceKm` tokens, expression
  strings, 256 KB file limit) → **Phase 4** `parseTemplate` card; Phase 2 validates the
  declarative structure only.
- Review adjustment types from Review 6.2 (`swap_quality_for_easy`, `extend_recovery`,
  `strength_*`, `strength_move_earlier`) → **Phase 8** (7D, DR-02). Phase 2 defines the
  four v2 §5.4 types.
- Root `package.json` script changes, `vitest.config.ts` changes, `apps/**`, `apps/api/**`,
  `scripts/**`, `db/**`, new npm dependencies, Playwright, Dexie, TanStack Query.
- Any root-config edit other than the three one-line ignore additions authorized for F01 in
  **DR-22** (`.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`, `.prettierignore`
  `.vite/`) — no other phase, and no other card, touches a root config in Phase 02.
- Pre-existing local files `apps/web/.vite/` (generated Vite cache — now gitignored per
  DR-22, never deleted or edited by an agent) and `.openidea/` — excluded from every card's
  allowed files and never committed.

## Interface Contracts

### File layout in `packages/shared/src`
| File | Contents | Feature |
|---|---|---|
| `records.ts` | `RECORD_SCHEMA_VERSION = 1`, `recordBaseShape` (DR-23: no `recordBaseFields`) | F01 |
| `ulid.ts` | `ulidSchema`, `isUlid`, `createUlid` | F01 |
| `primitives.ts` | `isoDateTimeSchema`, `localDateSchema`, `weekdaySchema`, `Weekday`, `hhmmSchema` | F01 |
| `text.ts` | `stripControlChars`, `safeTextSchema(max)` | F01 |
| `units/pace.ts` | `paceSecPerKm`, `formatPace`, `parsePace` | F02 |
| `units/duration.ts` | `formatDuration`, `parseDuration` | F02 |
| `date/local-date.ts` | `toLocalDate`, `isValidLocalDate` | F02 |
| `date/week.ts` | `mondayOfWeek`, `weeksBetween` | F02 |
| `domain/goal.ts` | `goalSchema`, `Goal` | F03 |
| `domain/profile.ts` | `runResultSchema`, `fitnessProfileSchema`, `FitnessProfile` | F03 |
| `domain/settings.ts` | `userSettingsSchema`, `UserSettings` | F03 |
| `domain/activity.ts` | `activityLapSchema`, `activitySchema`, `Activity`, `ActivityLap` | F04 |
| `domain/strength.ts` | `strengthTemplateSchema`, `strengthSetSchema`, `strengthExerciseSchema`, `strengthSessionSchema`, `StrengthSession` | F04 |
| `domain/template.ts` | `templateSchema`, `Template` | F05 |
| `domain/plan.ts` | `plannedSessionSchema`, `planWeekSchema`, `planSchema`, `Plan`, `PlannedSession` | F05 |
| `domain/advice.ts` | `adviceSchema`, `Advice` | F06 |
| `domain/adjustment.ts` | `adjustmentTypeSchema`, `adjustmentParamsSchema`, `adjustmentSchema`, `Adjustment` | F06 |
| `domain/agent.ts` | `agentSnapshotSchema`, `agentOutputSchema`, `AgentSnapshot`, `AgentOutput` | F06 |
| `review/enums.ts` | versioned review constants (`*_SCHEMA_VERSION = 1`), `describeRpe` | F07 |
| `review/translation.en.ts` | English labels/tips keyed by enum id | F07 |
| `review/config.ts` | `REVIEW_CONFIG` (Review 6.3) | F08 |
| `review/pain.ts` | `derivePainLevel` | F08 |
| `review/late.ts` | `computeLateByHours`, `isLateReview` | F08 |
| `review/schemas.ts` | `painEntrySchema`, `runReviewSchema`, `strengthExerciseReviewSchema`, `strengthReviewSchema`, `nextDayFollowUpSchema`, `weeklyReviewSchema` (+ inferred types) | F09 |
| `index.ts` | public barrel re-exporting every module above (edited by every feature) | F01+ |

Conventions (DR-17): every schema is a strict zod object (`z.strictObject`) so unknown keys
are rejected; schema exports are named `<thing>Schema` with an inferred `<Thing>` type;
record schemas embed `recordBaseShape` (`id`, `schemaVersion`, `createdAt`, `updatedAt`,
`deletedAt`); `zod` is the only import from outside the package (no `zod/mini`); no `any`.

### Record envelope (DR-17)
```ts
export const RECORD_SCHEMA_VERSION = 1;

export const ulidSchema: z.ZodString;          // ^[0-7][0-9A-HJKMNP-TV-Z]{25}$
export function isUlid(value: string): boolean;
export function createUlid(nowMs: number, randomBytes: (count: number) => Uint8Array): string;
// 26 chars: 10 chars 48-bit timestamp (Crockford base32, ms) + 16 chars 80-bit randomness.
// Injected clock and randomness: no Date.now(), no Math.random(), no crypto in the package.
```
- `isoDateTimeSchema`: UTC ISO-8601 (`z.iso.datetime()`-equivalent, must end in `Z`,
  parseable to a real instant).
- `localDateSchema`: `YYYY-MM-DD`, real calendar date (2026-02-30 rejected).
- `weekdaySchema`: `z.enum(['mon','tue','wed','thu','fri','sat','sun'])`.
- `hhmmSchema`: `^([01]\d|2[0-3]):[0-5]\d$`.
- `safeTextSchema(max)`: `z.string().max(max).transform(stripControlChars)` — removes C0/C1
  control characters except `\n` and `\t`; does **not** strip or escape HTML (notes are
  plain untrusted text, rendered as text by the UI).

### Units and dates (F02)
```ts
export function paceSecPerKm(distanceM: number, durationS: number): number; // integer, Math.round
export function formatPace(secPerKm: number): string;   // "7:23"; minutes may exceed 59
export function parsePace(text: string): number | null; // "7:23" | "1:07:23" -> sec/km, else null
export function formatDuration(seconds: number): string;// "2:22:22" (h:mm:ss) | "58:12" (mm:ss)
export function parseDuration(text: string): number | null; // "2:22:22" -> 8542; "58:12" -> 3492
export function isValidLocalDate(value: string): boolean;   // 'YYYY-MM-DD', real date
export function toLocalDate(instant: string | Date, timeZone: string): string; // local 'YYYY-MM-DD'
export function mondayOfWeek(localDate: string): string;    // Monday of that week (Monday-start)
export function weeksBetween(startLocalDate: string, endLocalDate: string): number;
```
- `paceSecPerKm` / `formatPace` / `formatDuration` throw `RangeError` on non-finite or
  negative input, or `distanceM <= 0`; the `parse*` helpers return `null` for invalid text.
- `toLocalDate` uses `Intl.DateTimeFormat` with the explicit IANA `timeZone` and must not be
  affected by the host `TZ` (tested under two `TZ` values).
- `weeksBetween(a, b)` = `Math.floor(daysBetween(a, b) / 7)`, negative when `b < a`.

### `packages/storage` (DR-16, no dependency on `@coach/shared`)
```ts
export type CollectionName =
  | 'profile' | 'plans' | 'activities' | 'laps' | 'strength'
  | 'advice' | 'adjustments' | 'settings' | 'syncQueue';
export const COLLECTION_NAMES: readonly CollectionName[];      // the nine names above
export interface SyncableRecord {
  id: string; schemaVersion: number; createdAt: string; updatedAt: string; deletedAt: string | null;
}
export interface ListQuery {
  ids?: string[]; updatedSince?: string; includeDeleted?: boolean; limit?: number; offset?: number;
}
export interface StorageChange {
  collection: CollectionName; id: string; type: 'write' | 'delete';
}
export interface ExportBlob {
  schemaVersion: number; exportedAt: string; checksum: string;
  collections: Record<CollectionName, SyncableRecord[]>;
}
export interface ImportResult { added: number; updated: number; deleted: number; skipped: number; }
export interface StorageAdapter {
  read(collection: CollectionName, id: string): Promise<SyncableRecord | null>;
  read(collection: CollectionName): Promise<SyncableRecord[]>;
  write(collection: CollectionName, record: SyncableRecord): Promise<void>;
  list(collection: CollectionName, query?: ListQuery): Promise<SyncableRecord[]>;
  delete(collection: CollectionName, id: string): Promise<void>;
  export(): Promise<ExportBlob>;
  import(blob: ExportBlob): Promise<ImportResult>;
  onChange(cb: (change: StorageChange) => void): () => void;   // returns an unsubscribe fn
}
export interface MergeableRecord { id: string; updatedAt: string; deletedAt: string | null; }
export function isTombstone(record: MergeableRecord): boolean;
export function mergeRecords<T extends MergeableRecord>(local: T[], remote: T[]): T[];
```
- `mergeRecords`: union by `id`; per id the record with the later `updatedAt` wins;
  tombstones (`deletedAt !== null`) are kept in the output and win over a live record;
  equal `updatedAt` → the tombstone wins, otherwise `local` wins (deterministic); output is
  sorted by `id` (ascending code-unit order); inputs are never mutated; pure (no clock).
- The review collections (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`,
  `drafts`) are **not** listed here — the Phase 5 card extends `CollectionName` (DR-03).

### Shared test/tooling conventions (DR-21)
- Developer colocated tests: `*.test.ts` next to each module; run by the root `pnpm test`.
- QA acceptance suites: `tests/phase-02/fNN-<slug>/*.test.ts` with a QA-owned
  `tests/phase-02/vitest.config.ts`, run as
  `pnpm vitest run --config tests/phase-02/vitest.config.ts`; file/registry-level guards are
  `tests/phase-02/fNN-<slug>/*.test.mjs` run with `node --test`. Root `vitest.config.ts` and
  the 11 root scripts are untouched. QA imports the modules under test by relative path
  (`packages/shared/src/...`); `@coach/*` is not a root dependency.
- Every QA suite must stay green under all four `NODE_ENV` values where it is affected
  (DR-12 B rule 5) and both `pnpm lint` and `pnpm format:check` (`tests/` is linted and
  prettier-formatted).

## Feature List
| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Record envelope, ULID, primitives, untrusted text; `zod` in `packages/shared`; F01 guard adaptation + `B-01-01` guard; DR-22 `.vite` ignores | `packages/shared/package.json`, `packages/shared/src/records.ts`, `ulid.ts`, `primitives.ts`, `text.ts`, `index.ts`, `src/**/*.test.ts`, `.gitignore`, `eslint.config.js`, `.prettierignore` (one added line each, DR-22), `pnpm-lock.yaml` (install output only), `tests/f01/**` (QA), `tests/phase-02/f01-*/**` (QA) | none |
| F02 | Unit helpers (pace, duration) and date helpers (local date, week) | `packages/shared/src/units/pace.ts`, `units/duration.ts`, `date/local-date.ts`, `date/week.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f02-*/**` | F01 |
| F03 | Schemas: `Goal`, `FitnessProfile` (+ `RunResult`), `UserSettings` | `packages/shared/src/domain/{goal,profile,settings}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f03-*/**` | F01 |
| F04 | Schemas: `Activity` (+ `ActivityLap`), `StrengthSession` (+ sets/exercises, strength template enum) | `packages/shared/src/domain/{activity,strength}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f04-*/**` | F01 |
| F05 | Schemas: `Template`, `Plan` (+ `PlanWeek`), `PlannedSession` | `packages/shared/src/domain/{template,plan}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f05-*/**` | F03, F04 |
| F06 | Schemas: `Advice`, `Adjustment`, `AgentSnapshot`, `AgentOutput` | `packages/shared/src/domain/{advice,adjustment,agent}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f06-*/**` | F03, F04, F05 |
| F07 | Review enums as versioned constants + English translation file | `packages/shared/src/review/{enums,translation.en}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f07-*/**` | F04 (strength template enum) |
| F08 | `REVIEW_CONFIG`, `derivePainLevel`, `computeLateByHours`, `isLateReview` | `packages/shared/src/review/{config,pain,late}.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f08-*/**` | F07 |
| F09 | Review schemas: `PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`, `NextDayFollowUp`, `WeeklyReview` | `packages/shared/src/review/schemas.ts`, `src/index.ts`, `src/**/*.test.ts`, `tests/phase-02/f09-*/**` | F07, F08 |
| F10 | `packages/storage`: `StorageAdapter`, collection names, `mergeRecords`; F01 placeholder retirement for `packages/storage` | `packages/storage/src/{index,adapter,merge,types}.ts`, `packages/storage/src/**/*.test.ts`, `tests/f01/**` (QA), `tests/phase-02/f10-*/**` | F01 |
| F11 | `README.md` Phase 2 refresh (workspace layout + what-exists lists only) | `README.md`, `tests/phase-02/f11-*/**` | F01-F10 |

Ordering notes:
- F01 first: every other feature imports its envelope, ULID and primitives.
- F04 before F05: `PlannedSession.strengthTemplate` reuses the `'A'|'B'|'C'` enum that
  `domain/strength.ts` owns (one definition, no second literal); F05's `Plan` also needs the
  F03 `Goal`/`FitnessProfile` types it was written against.
- F06 depends on F03 (Goal in the snapshot), F04 (activity/strength compact fields) and F05
  (`plannedSessionId` links and target paces).
- F07 → F08 → F09: the pain table and config land before the review schemas that refine
  against them.
- F10 is independent of F03-F09 and only needs F01.
- F11 last so the README describes the finished phase.
- One feature at a time, in id order, unless the orchestrator says otherwise.

## Acceptance-to-Test Map
| Phase acceptance criterion | Feature | Test or command |
|---|---|---|
| all tests pass (v2 Phase 1 acceptance) | F01-F10 | `pnpm test` (root vitest, all packages) + `pnpm vitest run --config tests/phase-02/vitest.config.ts` + `node --test` guards |
| invalid inputs are rejected with readable errors | F03-F10 | QA parse-failure cases per schema: `safeParse` fails, `issue.path` names the field, message non-empty |
| every record has `id` (ULID), `schemaVersion`, `createdAt`, `updatedAt`, `deletedAt|null` | F01, F03-F06, F09 | Envelope assertions on every record schema + `ulidSchema` accept/reject vectors |
| helpers exist with correct behavior (pace, duration, week, local date) | F02 | Table tests incl. `parseDuration("2:22:22") === 8542`, `parsePace("7:23") === 443`, host-`TZ` independence |
| `StorageAdapter` interface + `mergeRecords` LWW with tombstones | F10 | Interface type test + merge tests (conflict, tombstone, tie, empty, immutability) |
| review enums versioned + English translation complete | F07 | Exhaustive key coverage test (every enum id has a label; every challenge id has a tip unless spec-empty) |
| derived pain table matches Section 2.2 exactly (7A acceptance) | F08 | Full table: `severity 3 ache none = niggle`; `severity 4 = pain`; `severity 2 sharp = pain`; `effect slowed = pain`; empty = none |
| review schemas per Section 5 validation rules | F09 | `rpe 0`/`11`, 4 vs 5 challenges, 4 pain entries, `niggle` without entries, 500-char note, HTML note, `extraSetsPossible` without a completed set |
| `B-01-01` closed (typecheck no longer silently skips a package) | F01 | QA workspace guard: every `apps/*` and `packages/*` manifest declares `scripts.typecheck`; root `typecheck` script unchanged |
| no new external dependency beyond the allowlist | F01 | `tests/f01` allowlist guard (DR-14 terms) + `git diff pnpm-lock.yaml` review at each gate |
| pure packages: no I/O, no clock, no unseeded randomness | F01-F10 | QA source scan over `packages/shared/src/**` and `packages/storage/src/**` (no `fetch`, no `console.`, no `Date.now`, no `Math.random`, no `crypto`) |
| free text is untrusted | F01, F03, F04, F06, F09 | Control-character stripping, max-length rejection, HTML-as-text round-trip |

## Risks
- **Schema surface is large.** Mitigation: eleven small cards, one schema family each, with
  the field lists fixed in the cards (DR-17/DR-18) so the developer does not have to guess.
- **Spec silence on some field names** (`Advice`, `Adjustment`, `UserSettings`, `Plan`,
  `PlannedSession`, `Activity`, `StrengthSession`, `AgentSnapshot.currentWeek.sessions`,
  optional B-goal key). Mitigation: DR-18 records every PM default; later phases
  (Phase 4 planner, Phase 5 storage, Phase 18 context builder) may tighten a shape only via
  their own card + a new record, and Phase 2 tests pin only what the card states.
- **Phase 1 guards break by design.** `packages/shared` gets `zod`, real source files and a
  barrel; `packages/storage` gets real source files. `tests/f01/workspace-contract.test.mjs`
  (dependency allowlist, `package.json` empty deps, lockfile importer `{}`, `src` = exactly
  two files, `index.ts` = exactly `PACKAGE_NAME`) and `tests/f01/scope-boundary.test.mjs`
  (stray-file scan) are point-in-time F01 assertions. Mitigation: DR-14 fixes the exact
  adaptation terms in advance; QA adapts scoping-only with positive pinning; the developer
  never edits `tests/**`.
- **`zod` version drift.** `packages/shared` must declare the same range as `apps/web`
  (`^4.6.7`) so pnpm resolves one copy; a second major in the workspace would be a defect.
- **Host-timezone leakage** in date helpers (a classic bug). Mitigation: AC-F02-x requires
  identical results under two `TZ` values, and no helper may call `Date` getters.
- **Purity of `createUlid`.** Must take `nowMs` and a randomness function; the package must
  not call `crypto`/`Date.now` itself. The browser wrapper that supplies
  `crypto.getRandomValues` arrives with the first feature that writes records (Phase 5/7).
- **`AgentOutput.schemaVersion`** is required by the Phase 1 prompt ("all with
  schemaVersion") while §5.4's example JSON omits it (DR-18). Phase 21 owns the system
  prompt; it must state the field.
- Pre-existing untracked local material (`apps/web/.vite/`, `.openidea/`) is not Phase 2
  work. **Resolved by DR-22:** `apps/web/.vite/` is the generated Vite dependency cache and
  is now ignored by `.gitignore` (`.vite/`), `eslint.config.js` (`'**/.vite/**'`) and
  `.prettierignore` (`.vite/`) via three one-line edits in F01 — before that it made
  `pnpm lint`, `pnpm format:check` and three `tests/f01/clean-clone.test.mjs` command
  assertions fail in the working tree. No agent deletes the cache; the orchestrator still
  adds explicit paths only (backlog `B-02-01` closes when F01 is accepted).
- **PLAN CORRECTION (DR-23):** the `records.ts` row of the file-layout table above used to
  list `recordBaseFields`. No card and no later feature needs it; the F01 card is the
  contract and `records.ts` exports only `RECORD_SCHEMA_VERSION` and `recordBaseShape`.
- `pnpm install` needs registry access for the `packages/shared` zod link; if the machine
  is offline the phase stops (owner action, same as Phase 01).
- No Phase 2 feature runs a deploy, reads a secret, or sends training data anywhere.

## Owner Decisions Needed
No behavior-changing contradiction blocks Phase 2. Three items for the owner's awareness, all
with a recommended default already recorded (PM proceeds with them):
- **DR-18 defaults where the spec is silent on field-level shapes** (Advice/Adjustment/
  UserSettings/Plan/PlannedSession/Activity/StrengthSession/AgentSnapshot session shape,
  optional B-goal key `bGoalTimeS`, `AgentOutput.schemaVersion` required, `Template` treated
  as a file document with a slug `id` rather than a ULID record). Recommended default:
  accept as recorded; the owner may override any field name at the phase review, or a later
  card may tighten a shape with its own record.
- **DR-20 (`B-01-01`)**: Phase 2 does **not** change the root `typecheck` script (it would
  break the F01 root-script contract and the 11-script README inventory). Recommended
  default: close `B-01-01` with a QA-owned workspace guard that fails loudly when a
  workspace manifest has no `typecheck` script.
- **DR-22 (root config edits in F01)**: Phase 2 amends **three root config files by one
  added line each** — `.gitignore` `.vite/`, `eslint.config.js` `'**/.vite/**'`,
  `.prettierignore` `.vite/` — so the generated Vite dependency cache stops failing
  `pnpm lint`, `pnpm format:check` and the `tests/f01` clean-copy command checks. Root
  scripts, ESLint rules and every existing ignore entry are unchanged; the cache itself is
  not deleted. Recommended default: accept as recorded; the owner may revert at the phase
  review (the phase then carries `B-02-01` as an open hazard and the gates stay red in a
  working tree that has run a dev server).
