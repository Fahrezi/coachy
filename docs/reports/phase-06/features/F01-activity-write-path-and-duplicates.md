# F01 — Activity write path, storage wiring, duplicate detection, dependency foundation

## Goal

Give Phase 6 its foundation and no UI: turn a validated activity draft into a schema-valid
`Activity` record, persist it through the existing `LocalAdapter`, read activities and plans back for
matching, and refuse a re-imported file by SHA-256 or by start-time/distance similarity. This card
also lands the one dependency/manifest change of the phase (`apps/web` workspace links + the two
parser libraries, `packages/storage` `exports` key) so the lockfile moves exactly once.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 7 prompt (manual form fields; "Duplicate detection: sha256 of the
  file plus (start time, distance) similarity check"), Phase 7 acceptance.
- `COACH_APP_ROADMAP.md` row 6 (backfill: activities dated before the app existed are allowed).
- `AGENTS.md` (zod for external input; units meters/seconds; untrusted text; no new dependency
  without a PM record; never log health data).
- Phase 2 `Activity` schema (no change allowed) and `createUlid`/`toLocalDate`/`recordBaseShape`.
- Phase 5 `StorageAdapter` (`write`, `list`) and `createLocalAdapter`.
- Phase 06 `plan.md` §Interface Contracts; **DR-74** (dependencies/links/worker setup), **DR-75**
  (defaults), **DR-76** (test layout + guard re-pins).

## Requirements

- REQ-F01-1: `activityDraftSchema` (zod, strict) describes the seven build-plan fields plus the
  file-derived measurements, `source`, `laps`, `fileSha256` and `plannedSessionId`. Validation is
  fail-closed: `ActivityDraftError` carries `issues` = `{ path, message }[]` **only** (never field
  values, never note text) and a bounded message.
- REQ-F01-2: `buildActivityRecord(draft, deps)` returns the record validated by the **shared**
  `activitySchema`: `schemaVersion` `1`, `id`/`createdAt`/`updatedAt` from `deps`, `deletedAt: null`,
  `localDate` from `deps`, every measurement and `laps` verbatim, `note` accepted only up to the
  schema's 200 characters, `fileSha256` a lowercase 64-hex digest or `null`.
- REQ-F01-3: `createActivityId(nowMs, randomBytes)` wraps the shared pure `createUlid` (no clock or
  randomness read by the module) and propagates its `RangeError` unchanged.
- REQ-F01-4: `deriveLocalDate(startTime, timeZone)` wraps the shared `toLocalDate`
  (`Intl.DateTimeFormat`, explicit IANA zone; the process `TZ` never changes the answer); the caller
  supplies the zone (DR-75 item 6).
- REQ-F01-5: `sha256Hex(bytes)` returns the lowercase 64-hex SHA-256 of the bytes via
  `crypto.subtle.digest`; it is the **only** `crypto.subtle` call site in `apps/web/src`.
- REQ-F01-6: `findDuplicate(candidate, existing)` returns `{ duplicate, rule, matchedId }`:
  `'file-sha256'` when a non-null digest equals an existing non-null digest; otherwise
  `'start-time-distance'` when `|Δstart| <= DUPLICATE_START_TOLERANCE_S (300 s)` **and**
  `|Δdistance| <= 5 %` of the larger distance. Ties resolve to the existing activity with the
  earliest `startTime`, then lowest `id` (deterministic). Never mutates its inputs.
- REQ-F01-7: `createActivityStore(adapter)` implements `listActivities()` (`list('activities')`),
  `saveActivity(activity)` (one `write('activities', activity)` per call) and `listPlans()`
  (`list('plans')`); adapter errors reject unchanged (never swallowed, never logged).
- REQ-F01-8: `createBrowserActivityStore()` builds the real store from `createLocalAdapter({ now })`
  and is called only from the F03 provider — never at module import time.
- REQ-F01-9: `apps/web/package.json` gains exactly `@coach/shared: workspace:*`,
  `@coach/storage: workspace:*`, `fit-file-parser` (runtime) and `fast-xml-parser` (runtime);
  nothing else changes. `packages/storage/package.json` gains exactly
  `"exports": { ".": "./src/index.ts" }`. `pnpm install` runs once here; `pnpm-lock.yaml` is committed
  with this card (DR-74).
- REQ-F01-10: no `packages/shared/**`, `packages/storage/src/**`, `packages/planner/**`,
  `packages/fitness/**`, root config or script change.

## Scope In

- The four new modules and the colocated tests named in Allowed Files.
- `apps/web` workspace links + the two parser libraries; `packages/storage` `exports` key.
- QA re-pins listed under §Pre-authorized QA guard re-pins.

## Scope Out

- Any UI, route, worker or parser call (F03/F04, F02). Parsed-file handling. Matching. Strava.
- Any change to `packages/storage/src/**`, any schema/collection/version change, any write to the
  `laps` collection. Any `fake-indexeddb` or other test dependency in `apps/web`.

## Interface Contract

```ts
// apps/web/src/import/types.ts
export type ImportSource = 'manual' | 'fit' | 'gpx' | 'tcx';
export interface ActivityDraft {
  source: ImportSource; startTime: string; distanceM: number; movingTimeS: number;
  elapsedTimeS: number | null; avgHr: number | null; maxHr: number | null;
  cadence: number | null; elevationGainM: number | null; rpe: number | null;
  painFlag: boolean; note: string | null; laps: ActivityLap[];
  fileSha256: string | null; plannedSessionId: string | null;
}
export const activityDraftSchema: z.ZodType<ActivityDraft>;
export class ActivityDraftError extends Error {
  readonly issues: readonly { path: string; message: string }[];
}
export function parseActivityDraft(input: unknown): ActivityDraft; // F01 gate clarification

// apps/web/src/import/activity.ts
export function buildActivityRecord(
  draft: ActivityDraft,
  deps: { id: string; now: string; localDate: string },
): Activity;
export function createActivityId(nowMs: number, randomBytes: (count: number) => Uint8Array): string;
export function deriveLocalDate(startTime: string, timeZone: string): string;

// apps/web/src/import/duplicates.ts
export const DUPLICATE_START_TOLERANCE_S = 300;
export const DUPLICATE_DISTANCE_TOLERANCE_RATIO = 0.05;
export async function sha256Hex(bytes: Uint8Array): Promise<string>;
export function findDuplicate(
  candidate: { fileSha256: string | null; startTime: string; distanceM: number },
  existing: readonly Activity[],
): { duplicate: boolean; rule: 'file-sha256' | 'start-time-distance' | null; matchedId: string | null };

// apps/web/src/import/activityStore.ts
export interface ActivityStore {
  listActivities(): Promise<Activity[]>;
  saveActivity(activity: Activity): Promise<void>;
  listPlans(): Promise<Plan[]>;
}
export function createActivityStore(adapter: StorageAdapter): ActivityStore;

// apps/web/src/storage/localDb.ts
export function createBrowserActivityStore(): ActivityStore;
```

Types come from `@coach/shared` (`Activity`, `ActivityLap`, `Plan`) and `@coach/storage`
(`StorageAdapter`, `createLocalAdapter`). No new public symbol is added to any package.

## Allowed Files

- `apps/web/package.json`
- `packages/storage/package.json` (the `exports` key only)
- `pnpm-lock.yaml`
- `apps/web/src/import/types.ts` + `apps/web/src/import/types.test.ts`
- `apps/web/src/import/schema.ts` + `apps/web/src/import/schema.test.ts` (draft zod schema, if split from `types.ts`)
- `apps/web/src/import/activity.ts` + `apps/web/src/import/activity.test.ts`
- `apps/web/src/import/duplicates.ts` + `apps/web/src/import/duplicates.test.ts`
- `apps/web/src/import/activityStore.ts` + `apps/web/src/import/activityStore.test.ts`
- `apps/web/src/storage/localDb.ts` + `apps/web/src/storage/localDb.test.ts`
- `docs/reports/phase-06/features/F01-activity-write-path-and-duplicates-dev-report.md`

No `tests/**` file, no `packages/storage/src/**`, no other `apps/web` file, no root file.

## Pre-authorized QA guard re-pins (DR-76 item 2; exact, additive, nothing lowered)

Apply in F01 QA **only** the pins this card breaks; report each before → after in the test report:

1. `tests/f01/lib.mjs` — `DR06_APP_DEPS.web` gains exactly `'@coach/shared'`, `'@coach/storage'`,
   `'fit-file-parser'`, `'fast-xml-parser'` (membership check unchanged).
2. `tests/f01/workspace-contract.test.mjs` — the `apps/web` arm keeps consuming `DR06_APP_DEPS`; if the
   `packages/storage` manifest key list is pinned, it becomes exactly
   `['name','version','private','type','scripts','exports','dependencies','devDependencies']` in the
   file's canonical order (the `exports` key is the only addition). The `src` set stays **16** and the
   runtime surface stays **16**.
3. `tests/f04/dependency-contract.test.mjs` — `ALLOWED_RUNTIME` and `REQUIRED_RUNTIME` gain exactly the
   four names above; the `FORBIDDEN` list, the per-importer structure, the `packages/*` arms and the
   resolved-copy assertions stay byte-identical (workspace links resolve as `link:`).
4. `tests/phase-02/f01-record-envelope-and-ulid/f01-workspace-manifest.test.mjs` — only if it pins the
   `packages/storage` manifest key set: add `'exports'`; the dependency allowlist stays exactly
   `['dexie','fake-indexeddb']`.
5. `apps/web/src/source-scan.test.ts` (dev-owned, DR-10 form) — add the new modules to the scanned-path
   pin list if it enumerates them, and add one pin: `crypto.subtle` has exactly one call site,
   `./import/duplicates.ts`; `findDuplicate`/`sha256Hex` never touch the network. Nothing removed.

Anything else that is red → **QA stops and reports**; PM rules (no blind pin edits).

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F01-1 | A complete valid draft parses; each missing/invalid required field is rejected with its field path only | F01 suite: valid draft + per-field negatives (`issues` paths) |
| AC-F01-2 | `buildActivityRecord` produces the exact expected `Activity` (envelope, `localDate`, all measurements, laps verbatim) and validates under the shared `activitySchema` | deep-equal + `activitySchema.parse` round-trip |
| AC-F01-3 | Out-of-range values (distance 0, HR 300, note 201 chars, unknown key) fail closed; the message is bounded and never echoes note text or a URL | `ActivityDraftError` matrix |
| AC-F01-4 | `createActivityId` returns a canonical ULID and propagates `RangeError` for a bad clock/byte source | happy path + invalid clock/bytes |
| AC-F01-5 | `deriveLocalDate` maps a UTC instant to the injected IANA zone's date, ignores the process `TZ`, and throws `RangeError` on an unknown zone | 3 zones + `TZ=UTC` run |
| AC-F01-6 | `sha256Hex` matches known vectors and an independent `node:crypto` digest, lowercase 64-hex | `''`, `'abc'`, 1 MiB buffer |
| AC-F01-7 | Duplicate matrix: file-digest hit, similarity hit, each boundary just outside, null digest never matched, empty list, deterministic tie-break | 10-case matrix |
| AC-F01-8 | The store writes once per save through the adapter, lists activities and plans, and surfaces adapter rejections unchanged | fake `StorageAdapter` double |
| AC-F01-9 | The manifests and lockfile carry exactly the approved additions; one resolved copy of each parser library | manifest/lockfile guards (`tests/f01`, `tests/f04`) |
| AC-F01-10 | No network, no browser-storage API, no `console.`, no HTML injection, no `any` in the new modules; `crypto.subtle` only in `duplicates.ts` | source scans |

## Required Test Coverage

- happy path; boundaries (tolerance edges, note 200/201, digest 64 hex); invalid input (missing fields,
  wrong types, unknown keys); failure modes (adapter rejection, bad clock/bytes, unknown zone);
  security/XSS (script payload and control characters stay data; error messages bounded and free of
  values); privacy (no `console.`, no network sink); offline/375 px (n/a — no UI in this card).
- **Cap:** ≤ **28** Vitest acceptance tests and ≤ **6** `node --test` guards (execution rules §2).

## Risks / Notes

- The duplicate tolerance (`±300 s`, `5 %`) is a PM default (DR-75 item 2), not a spec value; QA pins
  it as the recorded contract, not as a permanent guarantee.
- `crypto.subtle` needs a secure context in the browser (localhost and HTTPS both qualify); no fallback
  is added and none is required.
- `@coach/storage` has no `exports` field today, so the one additive key is mandatory for `apps/web` to
  resolve it under `moduleResolution: Bundler` (DR-49 B precedent). If `pnpm typecheck` rejects the
  target, the developer **stops and reports**.
- Bundle size will grow with the parser libraries; the measured build becomes the new baseline
  (DR-71-style re-pin) and any large jump is reported as measured, never waived.
