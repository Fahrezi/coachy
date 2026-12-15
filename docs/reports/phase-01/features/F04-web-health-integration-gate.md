# F04 Gate

- Result: ACCEPT
- Rework loop: 0
- Evidence checked: dev report (`features/F04-web-health-integration-dev-report.md`), QA test
  report (`features/F04-web-health-integration-test-report.md`, verdict **PASS WITH NOTES**),
  commands re-run by QA (`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`
  with **8** `Done` lines, `pnpm test` 17 files / 156 tests, `NODE_ENV=production pnpm test`
  17/156, `pnpm format:check`, `pnpm build`, `node --test tests/f04/*.test.mjs` 119/119 ×3,
  `tests/f03` 75/75 ×3, `tests/f01` 71/71 ×3, `tests/f02` 38/38, plus the QA mutation set
  M0-M8 and a fresh `git clone` at committed HEAD `3d9e26a` for the F03 baseline)
- Open defects: 0 blocker, 0 major, 1 minor — `D-01-F04-1` **accepted as a test-scope
  scoping adaptation** (backlog `B-01-08`, closed; rule recorded as DR-10 and the file added
  to the card's Allowed Files). Observations to backlog: `B-01-09` (health client does not
  check `content-type`), `B-01-10` (bundle size after adding full `zod`)
- Next: F05 — PWA: manifest, icons, service worker, offline shell

## Gate Basis

QA verdict **PASS WITH NOTES**, 0 blocker, 0 major, 1 minor. Per `docs/workflow/WORKFLOW.md`
§2d that is an ACCEPT with the minor recorded in `docs/reports/backlog.md`. No acceptance
criterion, threshold, tolerance, guardrail, or test was weakened; the F04 card was not
amended after the fact to suit the implementation (the only card change is the PM addendum
`REQ-F04-10` / `AC-F04-12` that existed **before** the developer built, plus the post-gate
Allowed Files record for `D-01-F04-1`).

Both QA-owned carryovers from the F03 gate are **CLOSED** (`B-01-06`, `B-01-07`), so no QA
suite is red and the Phase 1 gate can claim regression PASS.

Standing check from F01 (`B-01-01`) is satisfied: `pnpm typecheck` printed **8** `Done`
lines (6 `packages/*` + `apps/api` + `apps/web`).

| Criterion | Result | Evidence |
|---|---|---|
| AC-F04-1 valid response renders `API: ok` + `coach-api` | PASS | `tests/f04/home-page.test.mjs` rendered text ends `…yet.API: ok coach-api`; client result `{state:'ok',service:'coach-api'}` |
| AC-F04-2 pending renders `Checking API…` | PASS | deferred/never-settling fetch: `Checking API…` (U+2026), no `API: ok` / `unreachable` |
| AC-F04-3 non-2xx renders `(bad-status)` | PASS | 500 / 503 in Home; 503/404/401/302 client-side → `bad-status`; sentinel response body absent |
| AC-F04-4 rejected fetch renders `(network)` | PASS | rejection, non-Error rejection, synchronous `fetch` throw all settle to `network`, never throw; raw error text never rendered |
| AC-F04-5 5000 ms timeout renders `(timeout)`, resolves, never rejects | PASS | controlled clock: one timer with delay **exactly 5000**, request signal aborted, result `{state:'error',reason:'timeout'}`, no rejection; Home renders `API: unreachable (timeout)` |
| AC-F04-6 malformed JSON / schema mismatch renders `(invalid-response)` | PASS | schema rejects missing/non-string `service`, wrong `status`, **extra fields (strict, no passthrough)**, `__proto__` key, non-objects; client maps non-JSON/empty/`204` bodies; Home renders `(invalid-response)` |
| AC-F04-7 `<script>` payload renders as literal text | PASS | three payload shapes (`<script>`, `<img onerror>`, attribute-break) appear verbatim in `textContent`; 0 injected `script`/`img`/`iframe`/`object`/`embed`, 0 handler attributes |
| AC-F04-8 no `console.*`; no response body in rendered text | PASS | console spies `[]` over 28 client + 15 Home + 16 nav scenarios; source scan: no `console.` in `apps/web/src`; no sentinel/JSON/HTML body fragments in any rendered text |
| AC-F04-9 proxy `/api` → `http://127.0.0.1:8787` | PASS | `tests/f04/config-proxy.test.mjs` via Vite `loadConfigFromFile`: `server.proxy` keys exactly `['/api']`, `target` literal, `changeOrigin false`, no rewrite/bypass/router/ws, React + Tailwind plugins still registered; dev report records a real `wrangler dev` + `vite` same-origin 200 probe, both servers stopped |
| AC-F04-10 unmount aborts in-flight request, no post-unmount state, no timer leak | PASS | on unmount while pending: request signal `aborted === true`, `timers.leaked === 0`; no console output, no unhandled rejection |
| AC-F04-11 `lint`/`typecheck`/`test`/`build` pass from the root | PASS | all exit 0 (see Evidence checked); `pnpm build`: `dist/index.html 0.40 kB`, `index-*.css 6.91 kB`, `index-*.js 348.13 kB │ gzip: 108.18 kB` |
| AC-F04-12 REQ-F04-10 nav active state | PASS | 16-path matrix (canonical, trailing-slash, case variants → matching link current; `/nope`, `/nope/deeper`, `/plan/extra`, `/plan/deep/nested`, `/reviews/extra`, `/settings/a/b` → **no** link current, no active class) |
| REQ-F04-1..9 | PASS | exports/constants (`'/api/health'`, `5000`), mapping table, `AbortController` + cleared timer (no `AbortSignal.timeout`), single `fetch(` call site, zod confined to `src/api/**`, `apps/web` runtime deps = `react, react-dom, react-router-dom, zod ^4.6.7`, lockfile delta confined to the `apps/web` importer + `zod@4.6.7`, shell and 375 px structure unchanged (`tests/f03` viewport/shell guards green) |

### QA carryover closure (both closed — no QA suite is red)

- **`B-01-06` (F03 `D-01-F03-1`, nav active state) — CLOSED.** `REQ-F04-10` / `AC-F04-12`
  verified over the 16-path matrix; the F03 assertion
  `AC-F03-1 boundary: a nested unknown path that renders Not found marks no nav link current`
  flipped to PASS **with no edit to it**; `tests/f03` **75/75** (72 original + 3 QA additions,
  ×3 runs). F03 nav contract unchanged: 4 entries, labels, hrefs, `<nav aria-label="Primary">`,
  `<main>`, 44 px tap targets, 375 px classes; `App.tsx` and the page files untouched.
  Developer-owned F03 colocated tests were only **added to** (`App.test.tsx` +33/-0,
  `AppShell.test.tsx` +50/-0 — zero deleted lines).
- **`B-01-07` (`tests/f01` DR-06 allowlist predates DR-09) — CLOSED.** `tests/f01/lib.mjs`
  now expresses DR-06 as amended by DR-09; `tests/f01` **71/71** (was 69/71 at HEAD), ×3.
  Guard remains a per-importer **membership** check; `packages/*` importers still required
  empty; `apps/api` allowlist untouched; no assertion removed or loosened.

### QA adaptations of `tests/f03` (PM confirms: scoping-only, no weakening)

Six F03 point-in-time guards whose subject F04 legitimately introduces were adapted, and
three assertions were **added** (72 → 75). PM review of the QA report: every adaptation
narrows a *scope* rule and replaces it with a stricter, more specific assertion — the
`fetch(` exception is one named file plus a new "exactly one call site" pin; the
`zod` + `'/api/health'` literal are now *confined* to `src/api/**` instead of absent
everywhere; the network probe asserts the **exact** call list; the build guard moved from
"`/api/health` absent" to "present exactly once, no sibling endpoint". No F03/F01 test was
deleted, skipped, focused, or given a looser tolerance.

## Defect Triage

| Id | Severity | Decision |
|---|---|---|
| D-01-F04-1 | minor (test-scope / process) | **ACCEPTED as a scoping adaptation — backlog `B-01-08` (closed).** The developer edited `apps/web/src/source-scan.test.ts` (a developer-owned F03 colocated test, not in the card's Allowed Files) while making F04's required `fetch`-based client: one assertion was re-scoped (`contains no network access` → `… outside the health client`, identical regex over every non-test source file except `./api/health.ts`) and one **new** assertion was added (the health client is the only `fetch(` call site, no `XMLHttpRequest`/`WebSocket`/`sendBeacon`, the endpoint literal present). QA verified by diff: nothing deleted, no assertion lowered, coverage strictly greater; behaviour, config, and dependencies unaffected. Disclosed in the dev report (Assumptions 1 / Known Gaps 1) with an explicit request for PM confirmation. PM decision: **accept, not a rework defect** — this is the same class as the `B-01-07` scoping adaptation (`tests/f01` allowlist) and the F02 adaptation: a point-in-time guard of an earlier feature is contradicted by the next feature's own requirement, and the correct outcome is a narrowed guard with an added pin, not a weakened one. The process miss is that the card named `apps/web/src/api/**` but not this scan file, so the developer had to make a judgment call mid-build; that is a PM card defect, not a developer defect. Actions: (1) `apps/web/src/source-scan.test.ts` is added to the F04 card's Allowed Files for the record; (2) DR-10 records the standing rule — a feature card that deliberately introduces a new capability covered by the colocated scan must either list that file in Allowed Files or the developer stops and reports instead of widening scope; (3) the F06 card is pre-authorized now (its `localStorage` marker collides with the scan's storage rule). No rework loop spent. |

**Blocker: 0 · Major: 0 · Minor: 1 (accepted, closed).**

## Conditions / Follow-ups

1. **Orchestrator commit of F04** — `phase-01: web calls /api/health [F04]`: `apps/web/src/api/**`,
   `apps/web/src/routes/HomePage.tsx` (+ colocated test), `apps/web/src/components/AppShell.tsx`
   (+ colocated test), `apps/web/src/App.test.tsx`, `apps/web/src/source-scan.test.ts`,
   `apps/web/vite.config.ts`, `apps/web/package.json`, `pnpm-lock.yaml`, `tests/f01/**`,
   `tests/f03/**`, `tests/f04/**`, and the F04 dev/test/gate + backlog/state/status/memory-bank
   and card updates. `apps/web/dist` is gitignored — do not add it. F04 evidence in the QA
   report is working-tree evidence (HEAD is still `3d9e26a`, the F03 commit).
2. **Post-commit fresh-clone re-verification (folded into F05 QA)** — from a fresh `git clone`
   at the F04 commit, expect: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0, `pnpm typecheck`
   **8** `Done`, `pnpm test` 17 files / 156 tests, `pnpm format:check` 0, `pnpm build` 0,
   `node --test tests/f01/*.test.mjs` **71/71**, `tests/f02` **38/38**, `tests/f03` **75/75**,
   `tests/f04` **119/119**. If any number differs, F04 reopens. Tracked as backlog `B-01-11`
   (`B-01-02` precedent).
3. **Owner action `OA-01` is now actionable** (non-blocking): `pnpm dev`, open
   `http://localhost:5173`, confirm Home shows `API: ok` with service `coach-api`. Agents
   cannot do this — Phase 1 has no browser harness. `OA-02` (375 px manual check) is still
   pending; both are due before the Phase 1 owner review.
4. **F05 is the next feature** (`features/F05-web-pwa.md`). It touches `apps/web/vite.config.ts`
   (already in its Allowed Files), `apps/web/index.html`, `apps/web/public/**`,
   `apps/web/src/pwa/**`, `apps/web/package.json`, `pnpm-lock.yaml`. Per DR-10, if the
   colocated `apps/web/src/source-scan.test.ts` scan conflicts with a developer-deliberate F05
   capability, the card must be amended before the build — the developer stops and reports
   rather than editing out-of-Allowed-Files.
5. **Backlog items opened at this gate:** `B-01-09` (health client accepts a 200 with a valid
   JSON body and a non-JSON `content-type`; not required by F02/F04 contracts — decide when an
   API route starts returning another content type), `B-01-10` (bundle grew `263.85 kB →
   348.13 kB` minified, `83.73 → 108.18 kB` gzip, from importing full `zod`; no Phase 1 size
   budget — candidate for a later size review, e.g. `zod/mini` or a narrower import, which
   would be a PM record + card), `B-01-11` (F04 uncommitted, fresh-clone re-check).
6. **`B-01-01` standing check** stays satisfied at 8 `Done` lines; still wants a later card
   (candidate F07 root-script work) if the owner wants a loud failure for a package without a
   `typecheck` script. `B-01-03` and `B-01-05` remain observations only (no Phase 1 action per
   DR-08).
7. **Decision records:** DR-10 added (colocated web source-scan scoping rule). `zod ^4.6.7`
   was already inside the DR-06 allowlist, so no new dependency record was needed; the
   resolved version and the `zod@4.6.6` transitive under `miniflare` are recorded in the dev
   report and were verified by QA (`apps/web` importer + `zod@4.6.7` entries only).

## Notes

- F04 acceptance is feature-level only. Phase 01 stays `in_progress`; **no
  `OWNER_APPROVED.md` is created here** — that file is written only after explicit owner
  approval at the phase gate.
- Rework loop stays **0** for F04.
- Regression state after F04 (working tree): `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f03` 75/75, `tests/f04` 119/119 — **all four suites green for the first time in
  Phase 1**. Root `pnpm test`: 17 files / 156 tests.
- Evidence quality note for the phase report: QA ran a negative mutation set (M1-M8: schema
  strictness, timeout reason, missing `clearTimeout`, nav matching, missing unmount abort,
  `dangerouslySetInnerHTML`, proxy target, deleted client) and every mutation produced
  failures in the new tests, so the F04 suite is proven to fail on broken behaviour rather
  than passing vacuously.
