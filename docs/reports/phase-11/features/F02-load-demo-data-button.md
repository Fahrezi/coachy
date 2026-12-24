# F02 — "Load demo data" button

## Goal

A clearly labelled, easily removable button on `/settings` that writes the 12-week demo dataset
(F01) into the local database so the owner (and QA) can see the whole M1 app with realistic data —
no network, no AI, no new dependency.

## Spec References

- `COACH_APP_ROADMAP.md` §"Phase 11 prompt (new)": "Add a 'Load demo data' button (clearly labeled,
  easily removed) and use the generator in the tests".
- `COACH_APP_CLINE_PLAYBOOK.md` Step 8 (M1 acceptance).
- DR-109 (no Playwright), DR-131 (generator contract), DR-132 (this card's defaults), DR-133 (pins).

## Requirements

- **REQ-F02-1 Section and label.** `/settings` renders a new `<h2>` section whose heading and
  button are exactly: heading **"Demo data"**, button **"Load demo data"** (accessible name contains
  exactly those words). The section states honestly what it does: 12 weeks of synthetic sample
  training data on this device; nothing leaves the device. All copy is in the Phase 9 translation
  file.
- **REQ-F02-2 Ships in the production build.** The button is **not** behind `import.meta.env.DEV`
  and is not a dev stub: the owner loads the sample in the installed PWA. The Phase 01 F06
  "Load demo profile" stub (`apps/web/src/dev/LoadDemoProfileStub.tsx`) stays exactly as it is and
  stays pinned by `tests/f06`, `tests/f03`, `tests/f04`; the two never share a file, an id or a
  label.
- **REQ-F02-3 Easily removed.** The whole feature lives in `apps/web/src/demoData/**`, one import
  line and one JSX line in `SettingsPage.tsx`, and the `settings.demoData*` translation keys.
  No other production module references it. Removing the directory + the import line + the JSX
  line + the keys removes the feature (documented as a 4-step list in the dev report) with no other
  feature's test broken — pinned by QA.
- **REQ-F02-4 Loader.** `apps/web/src/demoData/loadDemoData.ts`:
  `loadDemoData(services: AppServices): Promise<DemoDataCounts>` — computes `startDate` (the Monday
  12 weeks before the local date of `services.now()` in `services.timeZone`, through the shared
  date helpers), calls `generateDemoData({ seed: DEMO_SEED, startDate, weeks: 12 })`, and writes
  every collection through `services.adapter` only: `profile`, `plans`, `activities`, `laps`,
  `strength`, `settings`, `runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`
  (collection names from `COLLECTION_NAMES`). Ids and record timestamps are the generator's
  (deterministic); the loader reads no clock for records. Writing the same ids again updates them
  (`put`), so a second load does not duplicate records.
- **REQ-F02-5 Non-destructive guard.** Before writing, the loader checks whether any record already
  exists in the collections it writes (`adapter.list({ limit: 1 })`). Empty store → first click
  loads. Non-empty store → the first click only reveals a confirmation (message: existing records
  are kept, the sample records are added) with **"Load anyway"** and **"Cancel"**; only a second
  click writes. Nothing is ever deleted, and no existing record is overwritten except a record id
  the loader wrote itself.
- **REQ-F02-6 Status and failure.** A `role="status"` line reports the loaded counts
  (`demoDatasetCounts`, e.g. "Loaded 12 weeks: 22 activities, 20 run reviews, 24 strength
  sessions."). A failing read or write shows one fixed error line ("Demo data was not loaded. Try
  again.") — no raw error text, no stack, no `console.*`, nothing logged.
- **REQ-F02-7 No network, no AI, no storage shortcut.** No `fetch`, `XMLHttpRequest`, `WebSocket`,
  `EventSource`, `sendBeacon`, `importScripts` in `apps/web/src/demoData/**`; no `localStorage`,
  `sessionStorage`, `document.cookie`, `indexedDB` direct call; no `dexie` reference; no
  `LocalAdapter`/`createLocalAdapter` name (the loader uses the injected `StorageAdapter` only);
  no `@coach/*` deep import (the generator comes from the `@coach/shared` barrel); no HTML sink
  (`dangerouslySetInnerHTML`, `innerHTML`), no dynamic code (`eval`, `new Function`), no console
  output; no URL string anywhere in the feature.
- **REQ-F02-8 UI contract.** Button is a real `<button type="button">`; `min-h-11` (44 px), works at
  375 px with no horizontal scroll, keyboard reachable, `dark:` classes on every new element, no
  theme toggle, no stored preference. Every value renders as React text. While a load is in
  progress the button is disabled and the status line says so; after success the counts stay
  visible.
- **REQ-F02-9 Translation keys (exactly 8, additive, in the existing `settings` group):**
  `demoDataHeading` ("Demo data"), `demoDataIntro` (one honest sentence: 12 weeks of synthetic
  sample data on this device, nothing leaves the device), `demoDataButton` ("Load demo data"),
  `demoDataConfirm` (existing records are kept, the sample is added), `demoDataConfirmButton`
  ("Load anyway"), `demoDataCancel` ("Cancel"), `demoDataStatus` (counts template),
  `demoDataError` ("Demo data was not loaded. Try again."). No new translation group; no existing
  key changes.
- **REQ-F02-10 Anonymous-safe.** The demo data is synthetic; no identifier is stored; the loader
  writes nothing outside the ten collections named in REQ-F02-4 (in particular nothing to
  `advice`, `adjustments`, `drafts`, `syncQueue`).

## Scope In

- `apps/web/src/demoData/loadDemoData.ts`, `apps/web/src/demoData/LoadDemoDataButton.tsx` and their
  colocated tests (`loadDemoData.test.ts`, `LoadDemoDataButton.test.tsx`).
- `apps/web/src/routes/SettingsPage.tsx` (one import line + one section), `SettingsPage.test.tsx`.
- `apps/web/src/ui/translation.ts` (the 8 `settings.demoData*` keys) + `translation.test.ts`.

## Scope Out

- No change to the Phase 01 F06 dev stub, to `apps/web/src/dev/**`, to the other Settings sections
  (storage, export, import, delete-all, units, timezone, calendar, AI line), to the onboarding
  wizard, or to any Phase 09 fixture.
- No advice/adjustment writes (the dashboard's own `evaluate` run produces them), no network, no
  new dependency, no new collection, no migration, no schema change.

## Interface Contract

```ts
// apps/web/src/demoData/loadDemoData.ts
export async function loadDemoData(services: AppServices): Promise<DemoDataCounts>;
export async function hasExistingData(services: AppServices): Promise<boolean>;

// apps/web/src/demoData/LoadDemoDataButton.tsx
export default function LoadDemoDataButton(props: { services?: AppServices }): ReactElement;
```

`services` follows the Settings page pattern for tests (`DR-110 A`); the browser wiring is the
default. The component never imports `LocalAdapter` or `dexie`.

## Allowed Files

- `apps/web/src/demoData/**`
- `apps/web/src/routes/SettingsPage.tsx`, `apps/web/src/routes/SettingsPage.test.tsx`
- `apps/web/src/ui/translation.ts`, `apps/web/src/ui/translation.test.ts`
- `docs/reports/phase-11/features/F02-load-demo-data-button-dev-report.md`

## Acceptance Criteria

| Id | Criterion | Planned test |
|---|---|---|
| AC-F02-1 | `/settings` shows the "Demo data" section with a button whose accessible name is "Load demo data", plus the honest intro | Colocated jsdom test + QA jsdom acceptance (role/name queries) |
| AC-F02-2 | It ships in the production build (no `import.meta.env.DEV` gate) and the F06 stub label/key stay untouched | QA source pin + `tests/f06/**` and `tests/f03`/`tests/f04` guards green unedited |
| AC-F02-3 | Easy removal: only `SettingsPage.tsx` imports `../demoData/…`; no other production module names it; the removal steps are correct | QA removal-surface pin (import-site count, directory scan, documented steps) |
| AC-F02-4 | On an empty store one click writes the whole 12-week dataset into the ten collections through `services.adapter` only | QA jsdom test against a fake adapter (`fake-indexeddb` not needed; an in-memory adapter) |
| AC-F02-5 | On a non-empty store the first click only shows the confirmation; "Cancel" writes nothing; "Load anyway" writes | QA two-step test (records unchanged after Cancel) |
| AC-F02-6 | A second load does not duplicate records (same ids, upsert) | QA idempotence test (counts equal after two loads) |
| AC-F02-7 | Status line reports the counts after success; a failing adapter shows the fixed error line and logs nothing | QA + colocated tests (throwing adapter; console spy) |
| AC-F02-8 | No network, no browser storage shortcut, no `dexie`, no `LocalAdapter` name, no deep `@coach/*` import, no HTML sink, no console output, no URL string in `apps/web/src/demoData/**` | QA source scan |
| AC-F02-9 | 375 px, 44 px target, keyboard reachable, `dark:` classes, text-only render, no horizontal scroll | QA jsdom + class pins (Phase 09 pattern) |
| AC-F02-10 | Exactly 8 additive `settings.demoData*` translation keys with the contracted English text; no group added; no existing key changed | `translation.test.ts` + QA translation pin |
| AC-F02-11 | Nothing written outside the ten collections; `advice`/`adjustments`/`drafts`/`syncQueue` untouched | QA adapter-call recorder |

## Required Test Coverage

- happy path (fresh store, one click, counts); boundaries (exactly one existing record → confirm
  path; a store holding only `settings` → confirm path; a store holding only `advice` → **loads
  directly, no confirm path** — REQ-F02-5 governs: the guard reads the ten written collections
  only; corrected at the F02 gate, DR-136 C);
- invalid input (adapter read rejects, adapter write rejects, generator `RangeError` rethrown by a
  bad clock — each shows the fixed error line and writes nothing);
- failure modes (partial write: the error line shows, no duplicate on retry);
- security/XSS (no sink, all text rendered as text, a hostile string in a record would render as
  text — the demo data itself is synthetic ASCII);
- offline / 375 px (works with the network off; jsdom width classes; 44 px target);
- privacy invariants (only local adapter writes; no identifier; no network; nothing logged).

## Pins (pre-authorized in DR-133)

- `tests/phase-05/f01-dexie-local-adapter/f01-source-scan.test.mjs`,
  `tests/phase-05/f02-review-tables-migrations-persist/f02-source-scan.test.mjs`,
  `tests/phase-05/f03-file-export-import/f03-source-scan.test.mjs`: exact `storageImporters` array
  **20 → 20 + k** (the new `apps/web/src/demoData/**` files that import `@coach/storage`, as
  measured). The `LocalAdapter|createLocalAdapter` allowlist must **not** grow (REQ-F02-7).
- `tests/phase-09/f01-app-foundation/f01-source-pins.test.mjs` (any exact module/section
  enumeration that names the new files or the new Settings section) — exact, additive; the
  AI-copy, no-URL, no-console, no-`localStorage` and barrel-import arms stay byte-identical.
- `tests/phase-09/f01-app-foundation/f01-ui-primitives.acceptance.test.tsx` — only an exact
  translation-key count if it pins one (8 additive keys under `settings`); the group list must not
  change.
- Any Phase 09/10 QA pin that enumerates `SettingsPage` sections/headings or the `apps/web/src`
  module list — exact, additive, as measured.
- Not pre-authorized: `tests/f06/**`, `tests/f03/**`, `tests/f04/**`, `tests/f07/**`,
  `tests/f02/**`, any no-network/no-AI/privacy guard, `apps/web/package.json`, the lockfile.
  Anything else red: **QA stops and reports**.
- **DR-135 (F01 gate) amendment:** the one phase-end pass owns a QA-only, exact/stricter re-pin of
  any pin outside the list above that is a **point-in-time or single-definition** guard the demo
  generator or the `apps/web/src/demoData/**` loader legitimately invalidates (6 older guards are
  already authorized, `B-11-02`). At **F02** QA therefore still **stops and reports** such a red —
  it is not edited in the F02 pass; QA names it in the report with before → after, and the phase-end
  pass applies it. A red that is not that class: PM rules. Production code, assertions, ACs and
  thresholds stay out.

## Risks / Notes

- The Settings page is a large pinned screen (Phase 05 delete-all shape, Phase 09 units/timezone,
  Phase 10 calendar section). The card keeps the edit to one import line and one JSX block, so any
  pin that moves is an additive enumeration, not a behavioural change.
- The label strings are distinct from the F06 stub's ("Load demo data" vs "Load demo profile") so
  the `dist/**` F06 scan stays green without an edit.
- **PM note (F02 gate, DR-136 B):** the new `<h2>` "Demo data" moves the point-in-time heading
  count in `tests/f06/component.test.mjs:442` (`headingCount` 3 → 4). `tests/f06/**` is never
  pre-authorized, so QA stopped and reported; the exact re-pin is **AUTHORIZED QA-only in the one
  phase-end pass** (`B-11-04`), not in the F02 pass.
