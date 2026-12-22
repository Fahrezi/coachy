# F03 Developer Report

## Task
F03 — Web Worker boundary, upload/preview/save UI on `/plan` (`docs/reports/phase-06/features/F03-worker-upload-preview-save.md`).

## Files Changed
Added:
- `apps/web/src/import/parse.worker.ts` — REQ-F03-1 thin adapter: `self.onmessage` → `parseActivityFile(fileName, bytes)` → `{ ok: true, value }` / `{ ok: false, code, message }`; every throw becomes the failure shape; unknown request payload → `ImportError('corrupt')`; no logging, no DOM, no I/O.
- `apps/web/src/import/workerClient.ts` (+ `.test.ts`) — the only `new Worker(` site; `createWorkerParseFile(options?)` / `ParseFile` / `WorkerParseOptions`; one-shot (terminate in every outcome), 10 s default deadline (`DEFAULT_PARSE_TIMEOUT_MS = 10_000`), every failure → `ImportError`; the reply is validated with `validateParsedActivity` (worker answer is untrusted input).
- `apps/web/src/import/services.tsx` (+ `.test.tsx`) — `ImportServices`, `ImportServicesProvider`, `useImportServices` (fails closed without a provider), `createBrowserImportServices` / `getBrowserImportServices` (lazy browser wiring, never at module import time).
- `apps/web/src/import/PreviewForm.tsx` (+ `.test.tsx`) — REQ-F03-5 editable preview: `startTime` (`datetime-local` interpreted in `timeZone`), `distanceM` (km in UI, meters in model), `movingTimeS` (`mm:ss`/`h:mm:ss`), `avgHr`, `maxHr`, `cadence`, `elevationGainM`, `rpe` 1–10, `painFlag`, `note` ≤ 200; laps read-only; validated with `activityDraftSchema`, invalid input blocks save and names the field.
- `apps/web/src/import/ImportPanel.tsx` (+ `.test.tsx`) — REQ-F03-4/6/7 state machine `idle | checking | parsing | preview | saving | saved | error`, size gate before `parseFile`, `role="alert"` bounded errors, digest + `findDuplicate` re-checked on every save attempt, one `store.saveActivity` call per save.
- `docs/reports/phase-06/features/F03-worker-upload-preview-save-dev-report.md` (this file).

Modified:
- `apps/web/src/routes/PlanPage.tsx` — mounts `<ImportPanel />` inside `ImportServicesProvider`; kept the single `<h1>Plan</h1>` and the existing placeholder paragraph (`/later phase/`), no `<a>` added.
- `apps/web/src/routes/pages.test.tsx` — exact `PlanPage` re-pin (REQ-F03-10), other pages byte-identical.
- `apps/web/src/source-scan.test.ts` — additive pins only: required paths, single `new Worker(` site, one-shot/timeout/network pins, worker-file pins, component hygiene pins (single `crypto.subtle` site pin untouched).

No other file was touched: no `tests/**`, no `e2e/**`, no fixtures, no manifest/lockfile, no config, no root file, no PM doc.

## How To Run
```sh
cd apps/web
pnpm exec vitest run src/import            # F03 unit suites
cd ../..
node --test --test-concurrency=1 tests/f03/*.test.mjs   # QA shell/375 px/source probes
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

## Tests Added
Colocated Vitest (dev-owned, 40 tests):
- `workerClient.test.ts` (10): success reply resolves + posts `{fileName, bytes}` + terminates + removes listeners; failure reply code/message; hostile reply (unknown code, non-string message) → `corrupt` + documented message; `error` event; 10 s deadline (and no termination before it); injected `timeoutMs`; schema-invalid value; non-object reply; worker construction failure; settles once.
- `services.test.tsx` (3): provider passes the value unchanged; `useImportServices` fails closed without a provider; `createBrowserImportServices` exposes the four seams and a millisecond UTC clock.
- `PreviewForm.test.tsx` (11): all ten labelled controls + read-only laps; `datetime-local` → UTC instant in an injected zone; UTC zone renders the instant unchanged; edited values reported exactly; invalid distance / moving time / RPE / note-201 / DST-gap start time each block save and name the field (`aria-invalid`); busy disables save/cancel; cancel calls back.
- `ImportPanel.test.tsx` (16): idle (no buttons, no links, labelled file control); 10 MiB + 1 rejected with the parse layer's too-large message and `parseFile` never called; exactly 10 MiB accepted; corrupt parse → error, no preview, no write; retryable after an unexpected failure; preview values; one schema-valid record (source, digest, `localDate`, `plannedSessionId: null`, `startTime`); edited draft → saved record; duplicate by digest refused, no write; same file twice = one activity; similarity re-check after an edit into the ±300 s / 5 % window refused, no write; adapter rejection reported and retryable; note 201 chars blocked; no `fetch`/`console` during the whole flow; script payload stays text; every control ≥ 44 px (`min-h-11`/`h-11`), labelled, no fixed pixel width.
- `source-scan.test.ts` +4 additive pins (paths, single `new Worker(`, one-shot/10 s/no-network/no-console, worker file purity, components construct no worker/adapter/clock and import no `@coach/*`).

Page pin before → after (REQ-F03-10, measured):

| Pin | Before | After |
|---|---|---|
| `PlanPage` paragraphs | 1 | **2** (placeholder + panel hint) |
| `PlanPage` buttons (idle) | 0 | **0** |
| `HomePage` / `ReviewsPage` / `SettingsPage` / `NotFoundPage` | 1 paragraph, 0 buttons (Settings DEV: 1) | unchanged |

Pinned user-visible strings: `This file is larger than the 10 MB import limit.` (parse-layer `too-large`), `This file could not be read. It is corrupt or not an activity file.` (parse-layer `corrupt`), duplicate `Already imported for <localDate> (<distance> km)` (prefix exactly `Already imported for `), success `Activity saved.`, adapter failure `The activity could not be saved. Try again.`, progress `Parsing the file on this device…` / `Checking for duplicates…`, buttons `Save activity`, `Cancel`, `Start over`, `Import another`, field labels `Start time`, `Distance (km)`, `Moving time (mm:ss or h:mm:ss)`, `Average heart rate (bpm)`, `Max heart rate (bpm)`, `Cadence (steps per minute)`, `Elevation gain (m)`, `RPE (1-10)`, `Pain flag`, `Notes`.

## Commands Run
| Command | Result | Last output lines |
|---|---|---|
| `pnpm install --frozen-lockfile` | PASS | `Lockfile is up to date, resolution step is skipped` / `Already up to date` / `Done in 490ms using pnpm v10.18.0` |
| `pnpm lint` | PASS | `> eslint .` (no findings) |
| `pnpm typecheck` | PASS, **8** `Done` | `apps/web typecheck: Done` (+ api, shared, storage, fitness, planner, coach-engine, agent = 8) |
| `env -u NODE_ENV pnpm test` | PASS | `Test Files  86 passed (86)` / `Tests  2295 passed (2295)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files  86 passed (86)` / `Tests  2295 passed (2295)` |
| `pnpm format:check` | FAIL — **not my files** | `[warn] tests/phase-06/f03-import-ui/f03-dom.tsx`, `[warn] .../f03-import-panel.acceptance.test.tsx`, `[warn] .../f03-preview-form.acceptance.test.tsx` — QA-owned **untracked** files created in this workspace while F03 was being built (`git status`: `?? tests/phase-06/f03-import-ui/`). Scoped check `pnpm exec prettier --check apps/web/src` → `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/assets/parse.worker-BP9TrwTQ.js  362.21 kB` / `dist/assets/index-CuMWcRl0.css  8.01 kB │ gzip: 2.51 kB` / `dist/assets/index-B0uYwfpP.js  540.90 kB │ gzip: 170.73 kB` / `dist/sw.js` / `Done` |
| `node --test --test-concurrency=1 tests/f03/{routes,viewport,source-guards}.test.mjs` | 49 pass / 2 fail — **pre-existing** | Before F03 (same command, same workspace): `# pass 49`, `# fail 2`, offenders `@coach/* package found in apps/web/src/import/activity.ts`, `zod found in apps/web/src/import/parse/schema.ts`. After F03: **identical** 49/2 and the **same two offender files** — F03 adds no new offender (`tests/f03/**` byte-identical; DR-76 item 3 leaves these two stale pins to the phase-end re-pin pass). |

Baseline deltas: `pnpm test` 82 files / 2251 tests (DR-79) → 86 files / 2295 tests (+4 files, +44 tests: 40 colocated + 4 source pins).

## Assumptions
1. **`ReactElement` instead of `JSX.Element`** for `ImportPanel`/`PreviewForm`/provider returns: `@types/react` 19 removed the global `JSX` namespace, and every existing `apps/web` component returns `ReactElement`. Names, props and signatures are otherwise exactly the card's contract.
2. `ParseFile` is declared in `workerClient.ts` (plan §Interface Contracts) and imported by `services.tsx`; the card names the type without a home.
3. `createActivityId(nowMs, crypto.getRandomValues)` is wired as `(count) => globalThis.crypto.getRandomValues(new Uint8Array(count))` — `createActivityId` takes a byte-count factory, `getRandomValues` takes a view; still 16 CSPRNG bytes, still the shared `createUlid`.
4. A timeout, an `error`/`messageerror` event, a construction failure and a malformed reply all reject with `ImportError('corrupt')` (plan contract: “10 s timeout → `ImportError`”); a failure **reply** keeps its own code and bounded message.
5. `checking` is the duplicate-check phase (digest + `listActivities` + `findDuplicate`) between `parsing` and `preview`; the save path re-runs the same check.
6. The route is the composition root: `PlanPage` mounts the provider with the lazy `getBrowserImportServices()` singleton (a Dexie adapter is only constructed, never opened, until a call). `ImportPanel`/`PreviewForm` construct no store, worker, clock or zone.
7. The digest is computed once from exactly the parsed bytes and reused at save, so `fileSha256` always matches the bytes that produced the preview.
8. `datetime-local` → UTC uses `Intl` wall-clock parts with a second offset pass and a verification pass; a DST gap, an impossible date or an unknown zone fails closed (`null` → field error), nothing is guessed.
9. `note` maps `''` → `null`; control-character stripping/`≤200` is the shared `activityDraftSchema`'s job.
10. The size gate uses `file.size` before any byte is read; exactly 10 MiB (10 × 1024 × 1024) is accepted. `elapsedTimeS` is carried from the file (not an editable field, per REQ-F03-5's exact field list).

## Known Gaps
- **Bundle re-pin due at phase end (DR-76 item 5):** CSS `7.40 kB` → `8.01 kB`, new worker chunk `parse.worker-*.js` `362.21 kB`, main `index-*.js` `540.90 kB` (Vite's >500 kB advisory appears for the main chunk). Not re-pinned here; PM/QA own the one phase-end pass.
- **`pnpm format:check` is red only on QA-owned untracked files** (`tests/phase-06/f03-import-ui/**`, created concurrently in this workspace). My scope is Prettier-clean; I did not touch `tests/**`.
- **Two pre-existing `tests/f03` reds** (F05 scope `@coach/*`, F04 scoping `zod`) are unchanged in count and offenders; they are the stale pins listed for the phase-end re-pin pass, not F03 defects.
- Duplicate has no override path in Phase 6 (DR-75 item 2); the error state offers `Start over` only.
- A start time more than 5 minutes in the future is **not** rejected here (DR-75 item 5 is the F04 manual-form rule); F03 only carries the file's own start time.
- jsdom hosts neither `Worker` nor IndexedDB, so the real worker + real adapter are covered by the emitted worker chunk in `pnpm build` plus the source pins; behaviour is covered through the injected `ImportServices`/`createWorker` seams (DR-74 §C).
- The real provider reads the runtime zone only; `settings.timezone` first (DR-75 item 6) needs the settings read that the shell does not do yet — flagged, not invented.

## Safety-Critical Code To Review
- **Worker boundary** (`parse.worker.ts`, `workerClient.ts`): untrusted message in *and* untrusted reply out — request shape checked, reply shape checked, value re-validated by `parsedActivitySchema`; no transfer of the caller's bytes; one-shot termination; no logging of any message or byte.
- **Duplicate refusal** (`ImportPanel.save`): `findDuplicate` runs against a fresh `listActivities()` on **every** save attempt (including after edits); a duplicate performs zero writes and the message names only the matched local date and distance.
- **Timezone conversion** (`PreviewForm.toInstant`): fail-closed on DST gaps, impossible dates and unknown zones; a wrong `localDate` is the failure mode being prevented (DR-75 item 5/6).
- **Identity/digest**: `createActivityId(Date.parse(now()), crypto.getRandomValues)` and `sha256Hex(bytes)` stay in the existing approved call sites (single `crypto.subtle` site pin unchanged).
- **Privacy/untrusted text**: no `fetch`/XHR/WebSocket/beacon, no `console.`, no `dangerouslySetInnerHTML`, no browser-storage API in the import modules; note text is rendered as text and stored verbatim (control chars stripped by the shared schema); every error/duplicate message is a bounded, value-free constant sourced from `IMPORT_ERROR_MESSAGES` where one exists.
