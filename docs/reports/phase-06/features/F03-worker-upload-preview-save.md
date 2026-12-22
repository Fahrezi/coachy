# F03 — Web Worker boundary, upload/preview/save UI on `/plan`

## Goal

Make file import usable: pick a `.fit`/`.gpx`/`.tcx` file (max 10 MB), parse it **in a Web Worker** so
the UI stays responsive, show an editable preview of the extracted values, refuse a duplicate, and save
one `Activity` to the local database. Everything renders on the existing `/plan` route (no new route,
no new nav entry), works at 375 px, works offline, and treats every byte and every parsed string as
untrusted.

## Spec References

- `COACH_APP_BUILD_PLAN_V2.md` Phase 7 prompt: "client-side import (parse in a Web Worker so the UI
  stays responsive)", file upload `.fit/.gpx/.tcx` max 10 MB, "Show a preview with an editable form,
  then save", duplicate detection; test "the same file twice creates one activity; a fuzzed file does
  not crash the worker".
- `COACH_APP_ROADMAP.md` row 6 + §"2. Phase order" (M1: everything works offline; nothing leaves the
  device; no account/server).
- `AGENTS.md`: units formatted only in the UI; untrusted free text truncated and rendered as text;
  no health data in logs; no network for training data.
- Phase 05 `docs/reports/phase-05/phase-gate.md` (local DB is the only store; no server data).
- Phase 06 `plan.md` §Interface Contracts; **DR-74** (worker/test setup: pure parse modules, thin worker
  adapter, injected services, no Worker/IndexedDB in unit tests), **DR-75**, **DR-76**.

## Requirements

- REQ-F03-1: `apps/web/src/import/parse.worker.ts` is the **only** module that receives worker messages:
  `self.onmessage` → `parseActivityFile(fileName, bytes)` → post
  `{ ok: true, value }` or `{ ok: false, code, message }`. Every throwable path is converted to the
  failure shape; nothing is logged; no other logic lives in the worker file.
- REQ-F03-2: `apps/web/src/import/workerClient.ts` is the **only** `new Worker(` call site in
  `apps/web/src`. `createWorkerParseFile(options?)` returns `ParseFile`: each call posts the request,
  resolves on the first reply, rejects with `ImportError` on a failure reply, on a worker `error`
  event, or after a **10 s** timeout, and terminates the worker in every outcome (one-shot).
- REQ-F03-3: `ImportServicesProvider`/`useImportServices()` supply `{ store: ActivityStore;
  parseFile: ParseFile; now: () => string; timeZone: string }`. Components never construct a worker, the
  adapter or a clock themselves, so tests inject a fake store/`parseFile` (DR-74 §C).
- REQ-F03-4: `ImportPanel` states are exactly `idle | checking | parsing | preview | saving | saved |
  error`. The size gate (`> MAX_IMPORT_BYTES`) runs **before** `parseFile` is called. Errors render in a
  `role="alert"` region with a bounded message; a failed parse never renders a preview and never writes.
- REQ-F03-5: `PreviewForm` exposes exactly the editable fields `startTime` (local `datetime-local`,
  interpreted in `timeZone`), `distanceM` (km in the UI, meters in the model), `movingTimeS`
  (`mm:ss`/`h:mm:ss`), `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe` (1–10), `painFlag` and
  `note` (≤ 200 characters); laps are shown read-only. Values are validated with `activityDraftSchema`;
  invalid input blocks save and reports the field.
- REQ-F03-6: Save builds the record with `buildActivityRecord(draft, { id: createActivityId(nowMs,
  crypto.getRandomValues), now: now(), localDate: deriveLocalDate(startTime, timeZone) })` and calls
  `store.saveActivity` **once**. `source` is the detected format, `fileSha256` is `sha256Hex` of the file
  bytes, `plannedSessionId` is `null` in this card (F04 populates it).
- REQ-F03-7: Duplicate check uses `findDuplicate` against `store.listActivities()`, re-evaluated on every
  save attempt (including after edits). A duplicate writes **nothing** and shows "already imported for
  <local date> (<distance> km)" — no file content, no name echo beyond the local date/distance.
- REQ-F03-8: `apps/web/src/routes/PlanPage.tsx` mounts `<ImportPanel />` and keeps its contract: exactly
  one `<h1>` with the text `Plan`, single `<main>` wrapper provided by the shell, **no** `<a>` element
  (the `tests/f03` `allHrefs` pin must stay byte-identical), and the existing placeholder text is either
  kept or replaced by panel copy — paragraph/button counts are re-pinned exactly in
  `apps/web/src/routes/pages.test.tsx` (REQ-F03-10).
- REQ-F03-9: 375 px and offline: fluid Tailwind classes only (no `w-[Npx]` above 320 px, no
  `overflow-x-hidden` masking, no `w-screen`), every interactive control ≥ 44 px tall (`min-h-11`),
  every input labelled, notes/hints rendered as text, no `dangerouslySetInnerHTML`, no network call of
  any kind, no `console.`.
- REQ-F03-10: `apps/web/src/routes/pages.test.tsx` (dev-owned) is re-pinned **exactly** for
  `PlanPage`: the button set becomes exactly the panel's buttons and the paragraph count becomes the
  measured value; `HomePage`, `ReviewsPage`, `SettingsPage` and `NotFoundPage` keep their current
  assertions (0 buttons except the DEV Settings stub, 1 paragraph). Before → after is recorded in the
  dev report. This is a point-in-time pin, not a weakened rule.

## Scope In

- The worker file, worker client, services provider, `ImportPanel`, `PreviewForm`, the `PlanPage` mount
  and their colocated tests.
- The dev-owned `pages.test.tsx` exact re-pin and the additive source-scan pins (below).

## Scope Out

- Manual entry form, matching, `plannedSessionId` population, missed marking (F04).
- Parsers (F02), duplicate primitives/write path (F01), any dependency change (F01).
- New route, nav entry, Activity detail screen, charts, progress bars with animation, drag-and-drop,
  batch/multi-file import, retry queues, i18n.
- Any network, any server route, any Strava surface.

## Interface Contract

```ts
// apps/web/src/import/services.tsx
export interface ImportServices {
  store: ActivityStore;
  parseFile: ParseFile;
  now: () => string;          // UTC ISO-8601 instant with milliseconds
  timeZone: string;           // IANA id used for localDate + the datetime-local field
}
export function ImportServicesProvider(props: { value: ImportServices; children: ReactNode }): JSX.Element;
export function useImportServices(): ImportServices;

// apps/web/src/import/workerClient.ts
export interface WorkerParseOptions { timeoutMs?: number; createWorker?: () => Worker; }
export function createWorkerParseFile(options?: WorkerParseOptions): ParseFile;

// apps/web/src/import/ImportPanel.tsx
export type ImportPanelState = 'idle' | 'checking' | 'parsing' | 'preview' | 'saving' | 'saved' | 'error';
export function ImportPanel(): JSX.Element;

// apps/web/src/import/PreviewForm.tsx
export interface PreviewFormProps {
  parsed: ParsedActivity;
  busy: boolean;
  onSubmit: (draft: ActivityDraft) => void;
  onCancel: () => void;
}
export function PreviewForm(props: PreviewFormProps): JSX.Element;
```

Exact user-visible strings pinned by QA: the size error, the corrupt-file error, the duplicate message
prefix (`Already imported for `), the save success text, and each field label. No URLs, no file names in
messages.

## Allowed Files

- `apps/web/src/import/parse.worker.ts`
- `apps/web/src/import/workerClient.ts` + `apps/web/src/import/workerClient.test.ts`
- `apps/web/src/import/services.tsx` + `apps/web/src/import/services.test.tsx`
- `apps/web/src/import/ImportPanel.tsx` + `apps/web/src/import/ImportPanel.test.tsx`
- `apps/web/src/import/PreviewForm.tsx` + `apps/web/src/import/PreviewForm.test.tsx`
- `apps/web/src/routes/PlanPage.tsx` + `apps/web/src/routes/PlanPage.test.tsx` (if created here)
- `apps/web/src/routes/pages.test.tsx` (exact `PlanPage` re-pin only, REQ-F03-10)
- `apps/web/src/source-scan.test.ts` (additive pins only: single `new Worker(` site, required paths)
- `docs/reports/phase-06/features/F03-worker-upload-preview-save-dev-report.md`

No other `apps/web` file, no `tests/**`, no manifest/lockfile change in this card.

## Pre-authorized QA guard re-pins (DR-76 item 2)

1. `apps/web/src/routes/pages.test.tsx` — exact `PlanPage` button/paragraph re-pin (REQ-F03-10), before →
   after reported. Other pages byte-identical.
2. `apps/web/src/source-scan.test.ts` — additive only: `new Worker(` has exactly one call site
   (`./import/workerClient.ts`), new modules join the required-path list if it enumerates them,
   `crypto.subtle` stays a single call site.
3. `tests/f03/**` (`routes`, `viewport`, `source-guards`), `tests/f06/**`, `tests/f07/**` must stay
   **byte-identical**. A red there is a defect in the panel (extra `<a>`, fixed width, tap target,
   console, network), **not** a re-pin: fix the code.
4. Any other red → **QA stops and reports**.

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | A file larger than 10 MiB is rejected before parsing (`parseFile` never called) with the pinned size error | size boundary + spy on `parseFile` |
| AC-F03-2 | A successful parse renders the preview with the parsed distance, moving time, avg/max HR, cadence, elevation and laps in labelled, editable controls | fixture-driven render assertions |
| AC-F03-3 | Editing distance/time/HR/RPE/pain/notes in the preview changes exactly what is saved | edited-draft → saved record deep-equal |
| AC-F03-4 | Saving writes exactly one `activities` record: detected `source`, `fileSha256` of the bytes, `localDate` from `startTime` + `timeZone`, `plannedSessionId: null`, schema-valid | saved record assertions |
| AC-F03-5 | Importing the same file twice creates exactly one activity; the second attempt shows the duplicate message and performs no write | two-save integration test |
| AC-F03-6 | A near-duplicate (different bytes, `±300 s` / `5 %`) is refused by the similarity rule | similarity integration test |
| AC-F03-7 | A corrupt file shows the bounded corrupt-file error, no preview and no write | corrupt fixture through the component |
| AC-F03-8 | A worker failure, an `error` event and a 10 s timeout each reject with `ImportError` and leave the UI in `error` (not stuck, retryable) | injected failing `ParseFile`/worker double |
| AC-F03-9 | Accessibility/375 px: every field labelled, errors in `role="alert"`, all controls ≥ 44 px tall, no fixed width > 320 px, no overflow masking | render + source assertions |
| AC-F03-10 | Hygiene/security: no network, no browser-storage API outside the adapter, no `console.`, no HTML injection, exactly one `new Worker(` site, script payload and control characters stay text | source scans |
| AC-F03-11 | The `/plan` contract is unchanged: one `h1` "Plan", one `<main>`, nav still exactly 4 links, **no new `<a>`**; the page pin is re-pinned exactly and reported before → after | `tests/f03` probe + `pages.test.tsx` diff |
| AC-F03-12 | Offline: the whole save path runs with no network access (no `fetch`/XHR/WebSocket/sendBeacon in the import modules) | source scan + injected-fetch spy proof |

## Required Test Coverage

- happy path; boundaries (10 MiB + 1, exactly 10 MiB, empty selection, cancellation); invalid input
  (unsupported extension, edited invalid field, note 201 chars); failure modes (corrupt file, worker
  error, timeout, adapter write rejection); security/XSS (script payload in a field stays text, error
  message bounded); offline (no network sink); 375 px (tap targets, fluid classes, no fixed widths);
  privacy (no `console.`, no file content in messages or DOM beyond the local date/distance).
- **Cap:** ≤ **34** Vitest acceptance tests and ≤ **8** `node --test` guards (execution rules §2).

## Risks / Notes

- jsdom cannot host a real `Worker` or IndexedDB: this is why `ImportServices` is injected. The real
  provider is exercised only by build + source pins, and the worker adapter is covered by a fake worker
  double (`createWorker` option).
- The preview's `datetime-local` value is interpreted in the configured `timeZone` (DR-75 item 6); a
  value that cannot be converted to a UTC instant blocks save with a field error.
- A duplicate has no override path in Phase 6 (DR-75 item 4); recorded as a backlog observation.
- Paragraph/button counts in `pages.test.tsx` are point-in-time pins: F04 will change them once more,
  with its own exact before → after.
