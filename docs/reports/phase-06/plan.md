# Phase 06 Plan — activity import (manual + FIT/GPX/TCX + backfill, no Strava)

## Goal

Make logged running real. The owner can record a run either by filling a manual form or by
uploading a `.fit` / `.gpx` / `.tcx` file (max 10 MB) that is parsed in a Web Worker, previewed in
an editable form and saved as an `Activity` in the local database. Re-importing the same file must
not create a second activity. Every activity is matched to the planned session on the same local
date (`>= 70 %` of planned distance = `done`, `30–70 %` = `partial`), past planned runs with no
activity are marked `missed` on app open, and activities dated before the app existed (backfill)
are allowed and match once a plan covers that date. No Strava, no network, no server data.

## Spec Sources

- `COACH_APP_ROADMAP.md` §2 row 6 (activity import, **backfill**) and §"Backfill" note (line 120:
  activities dated before the app existed may be added later and matched to the plan).
- `COACH_APP_BUILD_PLAN_V2.md` §"Phase 7: Activity import (manual, FIT/GPX/TCX, optional Strava)"
  lines 474-491 — implemented **without** its Strava paragraph (roadmap defers Strava to Phase 15).
  Acceptance: "each valid fixture parses within 1% of the expected distance and time; the corrupt
  file shows a clear error."
- `AGENTS.md` — units (meters/seconds/seconds-per-km, format only in UI), zod validation of external
  input, untrusted free text truncated/stripped/rendered as text, no new dependency without a PM
  record, no logging of health data, no paid services.
- Phase 2 `Activity`/`ActivityLap` schema (`packages/shared/src/domain/activity.ts`) — already carries
  `source: manual|fit|gpx|tcx|strava`, `startTime`, denormalized `localDate`, `distanceM`,
  `movingTimeS`, `elapsedTimeS`, `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe`, `painFlag`,
  `note`, `plannedSessionId`, `fileSha256` (lowercase 64-hex) and embedded `laps`. **No schema change
  is needed or allowed in this phase.**
- Phase 4 `Plan`/`PlannedSession` schema — `PlannedSession.date` is a local date, so the same-local-date
  match needs no timezone conversion; the schema comment states session status is **derived, never
  stored**.
- Phase 5 `packages/storage` — `StorageAdapter`/`createLocalAdapter`, the `activities` collection and
  the `laps` collection.
- Phase 05 gate (`docs/reports/phase-05/phase-gate.md`) and `docs/reports/phase-05/OWNER_APPROVED.md`
  (2026-12-22, owner authorizes Phase 6 with the faster execution rules).
- `docs/reports/phase-06/execution-rules.md` — caps this phase runs under (time log, ≤50 Vitest +
  ≤15 node guards per feature, one guard re-pin pass, one clone, one regression).
- Records in force: DR-14 (`zod` allowlist), DR-49 (workspace links + additive `exports` keys +
  pre-authorized QA pins), DR-65/DR-69 (dependency + QA pin/commit procedure), DR-73 (phase gate).
  New records written at this phase start: **DR-74** (dependencies, worker/test setup, `@coach/shared`
  and `@coach/storage` links), **DR-75** (contract defaults the spec leaves silent), **DR-76** (test
  layout, caps, pre-authorized guard re-pins).

## Scope In

- `apps/web` declares `@coach/shared` and `@coach/storage` as `workspace:*` and the two approved
  parser libraries (DR-74). `packages/storage/package.json` gains one additive `exports` key.
- Activity write path: draft → validated `Activity` record (envelope, ULID, `localDate`,
  `schemaVersion 1`) → `StorageAdapter.write('activities', …)`; read back for listing/matching.
- Duplicate detection: SHA-256 of the file bytes (`crypto.subtle`) plus a start-time/distance
  similarity fallback; a duplicate is refused and nothing is written.
- Pure parsers for FIT (`fit-file-parser`), GPX and TCX (strict-subset XML via `fast-xml-parser`,
  DOCTYPE/ENTITY rejected): start time, distance, moving time, elapsed time, avg/max HR, cadence,
  elevation gain, device laps or 1 km auto-splits.
- Web Worker boundary: the parse call runs in a worker; the UI stays responsive; a corrupt or
  oversized file produces a typed error, never an unhandled crash.
- UI on the existing `/plan` route (no new route, no new nav entry, `h1` stays `Plan`): upload
  control, parse state, editable preview, save; and a manual entry form (date/time, distance,
  duration, avg HR, RPE 1–10, pain flag, notes).
- Matching: pure `matchActivities` over the plan + activities → `done` / `partial` / `missed` /
  `pending` per planned session on the same local date, with backfilled activities matching
  afterwards. Missed is derived on read (app open), never persisted.
- 375 px, offline, untrusted-input handling and privacy invariants.

## Scope Out

- **Strava** in any form (OAuth, `POST /strava/token`, tokens, flags) — roadmap Phase 15.
- Any change to `packages/shared/**` (no new schema, no barrel change, no `src`/barrel pin movement),
  to `packages/planner/**`, `packages/fitness/**`, `packages/coach-engine/**`, `packages/agent/**`.
- Any `packages/storage/src/**` change (Phase 6 only adds the manifest `exports` key), any schema
  version bump, any new collection, any write to the `laps` collection (laps stay embedded in the
  activity document, per REQ-F04-7).
- Persisting planned-session status or mutating `plans` records; re-baselining; rule-based advice.
- Route/nav expansion, Activity detail screen, charts, trends, TanStack Query, Playwright e2e
  (Phases 7/9), strength matching, drag/drop polish, i18n, multi-file batch import.
- A "save anyway" override for a detected duplicate (recorded as a backlog observation instead).
- Any server/API change, any network call, any secret.

## Feature List

| Id | Feature | Allowed files | Depends on |
|---|---|---|---|
| F01 | Activity write path, storage wiring, duplicate detection, dependency/manifest foundation | `apps/web/package.json`, `packages/storage/package.json`, `pnpm-lock.yaml`, `apps/web/src/storage/localDb.ts`, `apps/web/src/import/{types,activity,duplicates,activityStore,schema}.ts` (+ colocated `.test.ts`) | none |
| F02 | Pure FIT/GPX/TCX parsers (10 MB cap, typed errors, laps or 1 km splits) | `apps/web/src/import/parse/**` (+ colocated tests) | F01 (deps installed) |
| F03 | Worker boundary + upload/preview/save UI on `/plan` | `apps/web/src/import/{parse.worker,workerClient,ImportPanel,PreviewForm,services}.ts(x)`, `apps/web/src/routes/PlanPage.tsx` (+ colocated tests) | F01, F02 |
| F04 | Manual entry form, matching (done/partial/missed), backfill | `apps/web/src/import/{ManualEntryForm,MatchSummary,match}.tsx?`, `apps/web/src/routes/PlanPage.tsx` (+ colocated tests) | F01 (F03 for the page shell) |

One feature at a time, in order. Each card carries its own QA cap (≤50 Vitest acceptance tests and
≤15 `node --test` guards) and its pre-authorized guard-pin list.

## Interface Contracts

Shared across cards (names are the contract; types come from `@coach/shared` / `@coach/storage`):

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
export class ActivityDraftError extends Error { readonly issues: readonly { path: string; message: string }[]; }

// apps/web/src/import/activity.ts
export function buildActivityRecord(
  draft: ActivityDraft,
  deps: { id: string; now: string; localDate: string },
): Activity;                                          // validated by the shared activitySchema

// apps/web/src/import/duplicates.ts
export async function sha256Hex(bytes: Uint8Array): Promise<string>;   // lowercase 64 hex
export const DUPLICATE_START_TOLERANCE_S = 300;
export const DUPLICATE_DISTANCE_TOLERANCE_RATIO = 0.05;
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
export function createBrowserActivityStore(): ActivityStore;   // createLocalAdapter({ now })

// apps/web/src/import/parse/index.ts
export const MAX_IMPORT_BYTES = 10 * 1024 * 1024;
export type ImportFormat = 'fit' | 'gpx' | 'tcx';
export class ImportError extends Error { readonly code: 'too-large' | 'unsupported-format' | 'corrupt' | 'no-records'; }
export interface ParsedActivity { source: ImportFormat; startTime: string; distanceM: number;
  movingTimeS: number; elapsedTimeS: number | null; avgHr: number | null; maxHr: number | null;
  cadence: number | null; elevationGainM: number | null; laps: ActivityLap[];
  splitSource: 'laps' | 'auto-1km' | 'none'; }
export function detectFormat(fileName: string, bytes: Uint8Array): ImportFormat;
export function parseActivityFile(fileName: string, bytes: Uint8Array): ParsedActivity;

// apps/web/src/import/workerClient.ts
export type ParseFile = (fileName: string, bytes: Uint8Array) => Promise<ParsedActivity>;
export function createWorkerParseFile(): ParseFile;    // new Worker(...), 10 s timeout -> ImportError('corrupt')

// apps/web/src/import/match.ts
export const DONE_RATIO = 0.7;
export const PARTIAL_RATIO = 0.3;
export type SessionStatus = 'done' | 'partial' | 'missed' | 'pending';
export interface SessionMatch { plannedSessionId: string; date: string; title: string;
  plannedDistanceM: number; status: SessionStatus; activityIds: readonly string[]; ratio: number | null; }
export function matchActivities(input: { plan: Plan | null; activities: readonly Activity[];
  today: string }): readonly SessionMatch[];
```

## Acceptance-to-Test Map

| Phase acceptance criterion (source) | Feature | Test or command |
|---|---|---|
| Manual form captures date/time, distance, duration, avg HR, RPE 1–10, pain flag, notes (v2 Phase 7) | F04 | `tests/phase-06/f04-*/**` manual-form suite; `pnpm test --project apps/web` |
| `.fit`/`.gpx`/`.tcx` accepted, max 10 MB, parsed in a Worker (v2 Phase 7) | F02, F03 | parser suite + `too-large` boundary + worker-adapter source pin |
| Each valid fixture parses within **1 %** of expected distance and time (v2 Phase 7 acceptance) | F02 | fixture-driven distance/time assertions (1 % band, never widened) |
| Corrupt file shows a clear error (v2 Phase 7 acceptance) | F02, F03 | truncated/ malformed fixtures → `ImportError`, bounded message, no file content |
| Extracted start time, distance, moving time, avg/max HR, cadence, elevation, laps or 1 km splits | F02 | per-format field assertions + split fallback tests |
| Preview is editable, then saved (v2 Phase 7) | F03 | preview edit → saved record deep-equal |
| Duplicate detection by SHA-256 plus (start time, distance) similarity (v2 Phase 7) | F01 | `findDuplicate` matrix + "same file twice = one activity" integration test |
| Match to the planned session on the same local date; `>= 70 %` done, `30–70 %` partial (v2 Phase 7) | F04 | `matchActivities` threshold matrix on both sides of 0.3/0.7 |
| Past planned runs with no activity marked `missed` on app open (v2 Phase 7) | F04 | `today` boundary tests + Plan page render |
| Backfill: activities dated before the app existed allowed and matched afterwards (roadmap row 6) | F01, F04 | pre-plan-date save test + match-after-backfill test |
| No Strava, no network, no new server surface | all | source scans (`fetch(`/XHR/WebSocket/`https://`), no `packages/api` change |
| 375 px usable, offline (roadmap M1; AGENTS) | F03, F04 | fluid-class + 44 px tap-target pins, no fixed width > 320 px, no network |
| Untrusted file/text handling (AGENTS) | F02, F03, F04 | XSS/control-char/truncation matrix, no `dangerouslySetInnerHTML`, bounded error messages |
| Privacy: no health data logged or sent (AGENTS) | all | no `console.`, no network sink, no request body; source scans + QA probe |

## Risks

- **Dependency risk.** `fit-file-parser` / `fast-xml-parser` are new (DR-74). If either fails in a
  browser/worker build (Node-only APIs, oversized bundle) the developer **stops and reports**; PM then
  records a fallback (hand-written FIT decoder / strict-subset XML reader) rather than smuggling in a
  second library.
- **Guard churn.** `apps/web` gains two workspace links and two runtime libraries, which reds the
  `DR-06` dependency arms and the dev-owned `pages.test.tsx` page pin. Both are pre-authorized in the
  cards with exact expected values (DR-76) and re-pinned once at phase end.
- **Binary fixtures.** A valid FIT fixture must be synthetic (no real health data, AGENTS) and
  byte-correct (header + definition/record messages + CRC). QA owns `tests/fixtures/phase-06/**` and
  a deterministic generator; if a valid FIT fixture cannot be produced, QA stops and reports rather
  than weakening the parse criterion.
- **jsdom has no IndexedDB and no Worker.** Mitigated by design: parse modules are pure and
  testable in `node`, the worker file is a thin adapter, and the UI receives `ActivityStore` /
  `ParseFile` through a context so tests inject fakes (DR-74 §C). No `fake-indexeddb` in `apps/web`.
- **Page-pin fragility.** `apps/web/src/routes/pages.test.tsx` pins paragraph/button counts; F03 and
  F04 each re-pin `PlanPage` exactly (before → after in the dev report). No link may be added
  (`tests/f03` `allHrefs` pin).
- **Time.** 4 h active target (8 h shared with Phase 7). Four cards, capped suites, one clone.
  Overrun is recorded, not hidden (Phase 05 standing rule).

## Owner Decisions Needed

- **None blocking.** Recorded defaults the owner may override at the phase review (all in DR-74/DR-75):
  the two MIT parser libraries and the workspace links; duplicate similarity = start time within
  `±300 s` **and** distance within `5 %`; `< 30 %` of planned distance counts as `missed`;
  multiple same-day activities sum for the ratio; manual entries may be backfilled but not
  future-dated (> 5 min ahead rejected); `localDate` uses the stored `settings.timezone` when present,
  else the runtime zone; no duplicate override in Phase 6; laps stay embedded only.
