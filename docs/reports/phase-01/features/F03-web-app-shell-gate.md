# F03 Gate

- Result: ACCEPT
- Rework loop: 0
- Evidence checked: dev report (`features/F03-web-app-shell-dev-report.md`, rounds 1 + 2
  with DR-09 applied), QA test report (`features/F03-web-app-shell-test-report.md`),
  commands re-run by QA (`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`
  with **8** `Done` lines, `pnpm test` 14 files / 64 tests, `pnpm format:check`
  `NODE_ENV=production pnpm test`, `pnpm build`, `node --test --test-concurrency=1
  tests/f03/*.test.mjs` 72 tests / 71 pass / 1 deterministic fail 3x, `tests/f02` 38/38,
  `tests/f01` 69/71 in the working tree and 71/71 from a fresh `git clone` at `ae02775`,
  plus a fresh-clone re-run of all root commands at committed HEAD)
- Open defects: 0 blocker, 0 major, 2 minor — none blocking; `D-01-F03-1` -> backlog
  `B-01-06` (fix scheduled into the F04 card), `D-01-F03-2` -> backlog `B-01-07`
  (QA-only `tests/f01` allowlist adaptation, no developer defect)
- Next: F04 — web calls `/api/health` (zod client, dev proxy, Home status), with the
  `B-01-06` nav-active fix folded into the card. PM confirms the F04 card, then orchestrator
  delegates F04 to developer.

## Gate Basis

QA verdict: **PASS WITH NOTES**, 0 blocker, 0 major, 2 minor. Per `docs/workflow/WORKFLOW.md`
§2d that is an ACCEPT with the minors recorded in `docs/reports/backlog.md`. No acceptance
criterion, threshold, tolerance, guardrail, or test was weakened; the F03 card was not
amended to suit the implementation (the DR-09 dependency decision and the two scope
clarifications were settled **before** QA verified, in the card's `PM Update` section).

Standing check from F01 (`B-01-01`) is satisfied: `pnpm typecheck` printed **8** `Done`
lines (6 `packages/*` + `apps/api` + `apps/web`, including `apps/web typecheck: Done`).

| Criterion | Result | Evidence |
|---|---|---|
| AC-F03-1 | PASS (minor deviation filed as D-01-F03-1) | 4 canonical routes render their `<h1>` inside one `<main>` and mark exactly the matching nav link `aria-current="page"`; `tests/f03/routes.test.mjs` 8 route assertions pass |
| AC-F03-2 | PASS | `/nope` and `/nope/deeper` render `Not found`, `mainCount 1`, 4 nav links, none current |
| AC-F03-3 | PASS | nav links exactly `Home→/`, `Plan→/plan`, `Reviews→/reviews`, `Settings→/settings` in order on all 5 rendered routes; `navCount 1`; no other link in the document |
| AC-F03-4 | PASS | `h1` length 1 with exact titles `Home`/`Plan`/`Reviews`/`Settings`/`Not found`; header app name is a `<span>`, not a heading; `h1InMain true` |
| AC-F03-5 | PASS | `pnpm build` exit 0: `dist/index.html 0.40 kB`, `dist/assets/index-BRBo_7oC.css 6.49 kB`, `dist/assets/index-597YS5cp.js 263.85 kB`, `✓ built in 767ms`; built CSS has `.flex{`, `.flex-wrap`, `.min-h-11`, `.w-full` — **first real build evidence in Phase 1** |
| AC-F03-6 | PASS | `index.html`, built HTML and built CSS have zero `http(s)://` / `//cdn` / external `@import`; built JS carries only library-internal message/namespace strings (out of the AC's scope, never requested) |
| AC-F03-7 | PASS (structural); manual 375 px check = owner action `OA-02`, still pending | no fixed width > 320 px anywhere in `apps/web/src`; every nav link `min-h-11` (44 px measured from the class string); `w-viewport` unchanged, no `user-scalable=no`; `docs/reports/owner-actions.md` `OA-02` row exists and is `pending` |
| AC-F03-8 | PASS | static scan of all non-test `apps/web/src` files: 0 hits for `fetch(`, `XMLHttpRequest`, `localStorage`, `sessionStorage`, `indexedDB`, `sendBeacon`, `WebSocket`, `EventSource`, `document.cookie`; runtime spies across 12 rendered scenarios: no network, no storage |
| AC-F03-9 | PASS | `pnpm lint` 0; `pnpm typecheck` 0 with 8 `Done` lines; `pnpm test` 0 (`Test Files 14 passed (14)` / `Tests 64 passed (64)`, `|apps/web|` 4 files / 35 tests); `pnpm format:check` 0; `pnpm build` 0; `pnpm install --frozen-lockfile` 0 |
| AC-F03-10 | PASS | console spies installed before any render: `consoleCalls: []` for all 12 scenarios and for the whole probe; source scan finds no `console.` in production source |
| REQ-F03-1..11 | PASS | package/tsconfig/scripts contract 5/5; `index.html` meta/title/lang; Tailwind v4 via `@tailwindcss/vite` with semantic `@import 'tailwindcss'` (single quotes per root Prettier, PM clarification 2); `AppRoutes` + default `App`; five default-exported route files; `AppShell({ children })` header/nav/main contract; honest placeholder copy matching `/later phase/i` on all five pages; root vitest `apps/web` project with `environment: 'jsdom'` + `test.env.NODE_ENV === 'test'`; no network/storage |

### DR-09 dependency contract (verified by QA, `tests/f03/package-contract.test.mjs`)

- `apps/web` runtime deps: exactly `react ^19.3.1`, `react-dom ^19.3.1`,
  `react-router-dom ^7.18.7` (unchanged from round 1, all DR-06).
- `apps/web` dev deps: 10 entries, every one DR-06 or DR-09. The only additions are
  `@types/react ^19.3.4` (resolved 19.3.4), `@types/react-dom ^19.3.0` (resolved 19.3.0),
  `wrangler ^4.173.1` (resolved 4.173.1). No `@types/node`, `@types/react-router-dom`,
  `@types/jsdom`, `@testing-library/jest-dom`, no `typescript` declaration, no `workspace:`/
  `link:`/`file:` ranges.
- `pnpm-lock.yaml`: single resolved `wrangler@4.173.1` (base + one peer-variant snapshot of
  the same version), same range as `apps/api`; `apps/api` importer unchanged.
- Compile-time-only packages: round 2 rebuilt the bundle and got the **same** asset hashes as
  round 1 (`index-BRBo_7oC.css` 6 486 B, `index-597YS5cp.js` 263 852 B) — the type packages
  are erased, so the shipped app is unchanged.
- Guardrails held: `apps/web` `deploy` and root `deploy:web` script texts are byte-identical
  to round 1; **no wrangler command was run** by the developer or by QA in either round
  (`pnpm deploy:web` / `deploy:api` were never invoked).

### Notes accepted (no defect, no action)

- `index.css` single-quoted `@import 'tailwindcss';` — PM scope clarification 2 (semantic
  check); `pnpm format:check` requires it.
- `test.env: { NODE_ENV: 'test' }` in the root `vitest.config.ts` — PM scope clarification 1;
  QA confirmed `NODE_ENV=production pnpm test` also passes (14 files / 64 tests), so the
  setting is shell-independent and pins React's test build deterministically.
- Built **JS** contains React/React Router error-doc links, `w3.org` namespace URIs and
  `http://localhost` — library constants, never requested; AC-F03-6 scopes to `index.html`,
  built HTML and built CSS, which are clean. Nothing in `apps/web/src` issues a request.
- `/PLAN` renders the `Plan` page (react-router matching is case-insensitive) and
  `/plan/`, `/settings/` render their page with the matching link current — permissive
  boundary behavior accepted by the card.
- Pre-existing observations unchanged: `Ignored build scripts: esbuild, workerd` (`B-01-03`),
  unmet peer `vitest@"^4.1.0 || ^5.0.0"` from `@cloudflare/workers-utils` (`B-01-05`),
  `1 deprecated subdependencies found: node-domexception@1.0.0` (already in the F02 lockfile).

## Defect Triage

| Id | Severity | Decision |
|---|---|---|
| D-01-F03-1 | minor | **ACCEPTED with a scheduled fix — backlog `B-01-06`.** `AppShell` sets `end` only on `/`, so react-router 7's `NavLink` prefix rule (`isActive = locationPathname === toPathname \|\| (!end && startsWith(toPathname) && charAt(endSlashPosition) === '/')`, verified in `react-router@7.18.7` `dist/development/chunk-Z7SQORRT.mjs:10785-10786`) makes the `Plan` link current on `/plan/extra`, where the route tree renders `Not found`. AC-F03-1 is evidenced for the four contract routes and the card's nested-path boundary ("must not crash; renders either the page or Not found") is satisfied, so this does not fail the criterion; the cost is a contradictory accessibility signal. Not waived, not dropped: the fix is folded into the **next card (F04)** because F04 already edits `apps/web/src` — F04 now carries REQ-F04-10 / AC-F04-12 and `apps/web/src/components/AppShell.tsx` in its allowed files. Folding (rather than a rework loop on F03) keeps the rework loop at 0 per §2d (minors go to backlog) and avoids a whole dev/QA cycle for one behavior change. |
| D-01-F03-2 | minor (test-scope / process) | **QA-owned adaptation — backlog `B-01-07`.** `tests/f01/workspace-contract.test.mjs` / `tests/f01/lib.mjs` (`DR06_APP_DEPS.web`) still encode the pre-DR-09 `apps/web` allowlist, so `tests/f01` is 69/71 in the F03 working tree (`@types/react not allowlisted for apps/web`; lockfile importer `@types/react`). Not a developer defect: DR-09 (PM record) approved those three `apps/web` **dev** dependencies. PM confirms a scoping-only adaptation, exactly the class of adaptation accepted at the F02 gate: `apps/web` allowlist = DR-06 **as amended by DR-09** (add `@types/react`, `@types/react-dom`, `wrangler`; `typescript` stays permitted per DR-06 and is simply not declared), keep `packages/*` importers empty, keep the per-importer lockfile guard as a **membership** check (not exact equality). No developer action, no production change, no assertion lowered. |

## Conditions / Follow-ups

1. **Orchestrator commit** of F03: `phase-01: web app shell [F03]`, including `apps/web/**`,
   the root `vitest.config.ts` change (`jsdom` project + `test.env`), `pnpm-lock.yaml`,
   `tests/f03/**`, and the PM/QA report updates. F03 is currently uncommitted, so all F03
   evidence is working-tree evidence and the fresh-clone evidence in the QA report covers
   committed HEAD (`ae02775`, F02) only.
2. **Post-commit QA re-verification (folded into F04 verification):** from a fresh `git clone`
   at the F03 commit run `pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`
   (expect **8** `Done` lines), `pnpm test` (expect 14 files / 64 tests), `pnpm format:check`,
   `pnpm build` (expect `dist/index.html` + JS + CSS), and `node --test --test-concurrency=1
   tests/f03/*.test.mjs` (expect 72/72 once `B-01-06` lands). If any of these fails, F03
   reopens.
3. **`B-01-06` (D-01-F03-1) must be closed in F04** — the F04 card carries the PM addendum
   (REQ-F04-10 / AC-F04-12). The required outcome is that the primary nav's active state
   reflects the page actually rendered: canonical routes **and** their trailing-slash forms
   keep the matching link current (today's behavior), and any path that renders `Not found`
   leaves **no** link current. A bare `end` on all four links would drop the trailing-slash
   highlight, so the developer must satisfy both halves; implementation choice is theirs
   (`NavLink end`, or `Link` + explicit active computation from `useLocation()`), subject to
   the F03 nav contract (4 entries, labels, hrefs, active styling on the active link only).
   `tests/f03` must be **72/72** before the Phase 1 gate; the Phase 1 gate cannot claim
   regression PASS while a QA suite is red.
4. **`B-01-07` (D-01-F03-2) must be closed in the next QA pass** — QA-only adaptation of
   `tests/f01` (see triage). `tests/f01` must be **71/71** in the working tree and from a
   fresh clone before the Phase 1 gate.
5. **`OA-02` (375 px manual browser check) stays pending** — owner action, per DR-07 (no
   browser harness in Phase 1). AC-F03-7 is structurally evidenced; the Phase 1 owner review
   cannot claim "375 px usable" from visual evidence until `OA-02` is recorded in
   `docs/reports/owner-feedback.md`. `OA-01` (health visible in the browser) becomes
   actionable after F04.
6. **`B-01-01` standing check** remains satisfied (8 `Done` lines at F03) and still wants a
   later card (candidate F07 root-script work) if the owner wants a loud failure for a
   package without a `typecheck` script.
7. **Build evidence is now real** — `pnpm build` producing `apps/web/dist` with JS + CSS is
   F03's contribution; the Phase 1 gate can cite it. `pnpm test:e2e` is still the F01
   placeholder and fails at the root until F07.
8. **Observation only, no action:** `pnpm install` prints `Ignored build scripts: esbuild,
   workerd` (`B-01-03`) and the `@cloudflare/workers-utils` vitest peer warning (`B-01-05`);
   approving build scripts or bumping vitest would be a tooling change needing a PM record.

## Notes

- F03 acceptance is feature-level only. Phase 01 stays `in_progress`; **no
  `OWNER_APPROVED.md` is created here** — that file is written only after explicit owner
  approval at the phase gate.
- Backlog: `B-01-06` opened (D-01-F03-1, fix scheduled in F04), `B-01-07` opened (D-01-F03-2,
  QA-only adaptation). `B-01-01`, `B-01-03`, `B-01-05` remain open observations;
  `B-01-02` and `B-01-04` stay closed.
- Decision records: no new DR at this gate. DR-09 (already recorded before QA ran) is now
  evidenced in the committed-dependency contract; the nav-active behavior choice is captured
  as `B-01-06` + REQ-F04-10 rather than a dependency/default decision.
- Rework loop stays **0** for F03: round 1 was a PM dependency decision (DR-09), round 2 was
  the QA-verified implementation, and the one QA failure is a minor with a scheduled fix.
