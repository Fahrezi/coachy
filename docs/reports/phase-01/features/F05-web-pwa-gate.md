# F05 Gate

- Result: ACCEPT
- Rework loop: 0
- Evidence checked: dev report (`features/F05-web-pwa-dev-report.md`), QA test report
  (`features/F05-web-pwa-test-report.md`, verdict **PASS WITH NOTES**), commands re-run by QA
  (`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck` with **8** `Done` lines,
  `pnpm test` 19 files / 177 tests, `NODE_ENV=production pnpm test` 19/177,
  `pnpm format:check`, `pnpm build` after `rm -rf apps/web/dist`, `node --test
  tests/f05/*.test.mjs` 89/89 ×3, `tests/f03` 75/75, `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f04` 119/119, plus a fail-first run against committed HEAD `123b0b4`, 6 negative
  mutations M1-M6 and a fresh `git clone` at the F04 commit)
- Open defects: 0 blocker, 0 major, 0 minor. 7 non-blocking QA notes triaged below
  (`B-01-12`, `B-01-13`, `B-01-14`, `B-01-10` update, `OA-03`)
- Next: F06 — dev-only "Load demo profile" stub (`features/F06-web-demo-profile-stub.md`)

## Gate Basis

QA verdict **PASS WITH NOTES**, 0 blocker, 0 major, 0 minor. Per `docs/workflow/WORKFLOW.md`
§2d that is an ACCEPT with the notes recorded in `docs/reports/backlog.md`. No acceptance
criterion, threshold, tolerance, guardrail, or test was weakened, and the F05 card was not
amended after the fact to suit the implementation (the only card note, the DR-10 note added
at the F04 gate, predicted no source-scan conflict — and the developer did **not** touch
`apps/web/src/source-scan.test.ts`: `git diff --stat` on it is empty, so DR-10 rule 1 was
followed and no PM escalation was needed).

Standing check from F01 (`B-01-01`) is satisfied: `pnpm typecheck` printed **8** `Done`
lines (6 `packages/*` + `apps/api` + `apps/web`).

All four QA suites are green: `tests/f01` 71/71, `tests/f02` 38/38, **`tests/f03` 75/75**
(after the three QA carryover adaptations confirmed below), `tests/f04` 119/119 — plus the
new `tests/f05` 89/89 on three consecutive runs. The suite is proven to fail without F05
(fail-first: 34 pass / 29 fail / 26 cancelled against the F04 state) and to fail on broken
behaviour (M1-M6: `devOptions.enabled: true`, `NetworkFirst`, wrong denylist, wrong icon
`sizes`, wrong `navigateFallback`, 1×1 icon — each caught).

| Criterion | Result | Evidence |
|---|---|---|
| AC-F05-1 build emits `dist/manifest.webmanifest` with contract fields + valid hex colors | PASS | manifest 0.43 kB parses to `name 'Running Coach'`, `short_name 'Coach'`, `start_url '/'`, `scope '/'`, `display 'standalone'`, `theme_color '#0f172a'`, `background_color '#f8fafc'`, 2 icons; both colors match `/^#[0-9a-f]{6}$/` |
| AC-F05-2 both icons valid PNGs, exactly 192×192 / 512×512, in `public/icons` and `dist/icons` | PASS | IHDR from file bytes: 192×192 (2014 B) and 512×512 (5619 B), 8-bit RGBA, signature + IHDR + IEND; `dist/icons/*` byte-identical; QA viewed them (synthetic slate tile + ring/arrow, no third-party logo) |
| AC-F05-3 manifest `icons` carry `sizes`, `type: 'image/png'`, `purpose: 'any'` | PASS | exactly two entries, `/icons/icon-192.png` `192x192` and `/icons/icon-512.png` `512x512` |
| AC-F05-4 `dist/sw.js` precache includes `index.html` + built JS/CSS, no `/api/` | PASS | 7 entries (`registerSW.js`, `index.html`, JS, CSS, 2 icons, manifest); every `url:"…"` scanned → no `/api/`, no cross-origin entry |
| AC-F05-5 NetworkOnly `urlPattern` matches `/api/health`, not `/plan` | PASS | evaluated with Workbox `RegExpRoute` semantics: `/api/health`, `/api/health/`, `/api/health?probe=1` true; `/plan`, `/apiary` false; built SW installs `registerRoute(/\/api\//, new NetworkOnly, "GET")` |
| AC-F05-6 `devOptions.enabled === false`; dev-served HTML has no SW registration | PASS | config probe `devOptions: { enabled: false }`, `registerType: 'autoUpdate'`, `injectRegister: 'auto'`, one `VitePWA` call; real Vite dev server `transformIndexHtml` matches none of `serviceWorker`/`registerSW`/`virtual:pwa-register` while keeping `#root`, module entry, title, viewport |
| AC-F05-7 `index.html` `theme-color` equals manifest `theme_color` | PASS | exactly one meta `#0f172a`; equals `pwaManifest.theme_color` and the built manifest value |
| AC-F05-8 no external-origin URL in `src`, `index.html`, `public/`, built CSS/HTML | PASS | zero `https?://` in every production source file, `index.html`, `dist/index.html`, `dist/assets/*.css`, `dist/manifest.webmanifest`, PNG bytes; `sw.js` clean after comment stripping; no CDN/font/analytics names in `dist` |
| AC-F05-9 `navigateFallback` `/index.html` with denylist covering `/api/` | PASS | config: `navigateFallback === '/index.html'`, `navigateFallbackDenylist = [/^\/api\//]` (denies `/api/health`, allows `/plan`); built SW: `new NavigationRoute(createHandlerBoundToURL("/index.html"),{denylist:[/^\/api\//]})` |
| AC-F05-10 build with a valid manifest still passes `lint`/`typecheck`/`test` | PASS | `lint` 0, `typecheck` 0 (8 `Done`), `test` 0 (19 files / 177 tests), `NODE_ENV=production test` 19/177, `format:check` 0, `build` 0 |
| AC-F05-11 manual offline check (four routes from cache; `/api/health` error state) | NOT AUTOMATED — owner action `OA-03` (pending) | Phase 1 has no browser harness (DR-07). `tests/f05/offline-manual.test.mjs` proves `OA-03` exists with the required steps and is still `pending`; QA did not fabricate a browser result. Structural evidence: 7-entry precache (shell + JS + CSS + icons + manifest), `navigateFallback` + anchored denylist, `/api/` `NetworkOnly` (no cache read/write), no `/api/` URL in the precache |
| REQ-F05-1..11 | PASS | exports/constants, plugin wiring, NetworkOnly rule, icons, theme-color + production-only manifest link, precache shell, no external origin, no SW in dev, only `vite-plugin-pwa` added (no direct `workbox-*`), routes/nav/375 px unchanged (`tests/f03` 75/75), no caching/background-sync/push/update-prompt |

**AC-F05-11 disposition (same class as `AC-F03-7` at the F03 gate):** accepted as structural
PASS with the manual half tracked as owner action `OA-03`. This is the DR-07 default
recorded before F05 was planned, not a gap discovered at the gate. `OA-03` **must** be
executed by the owner before the Phase 1 owner review, and the Phase 1 gate may not claim
offline behaviour was observed in a browser until it is. Automated offline coverage
(Playwright) stays out of Phase 1 per DR-06; candidate for a later phase.

## Note Triage (7 QA notes — none is a defect)

| Id | Note | Decision |
|---|---|---|
| N-01-F05 | Built manifest carries an extra `"lang":"en"` (plugin default) beyond the card's field list | **Accepted as-is.** Valid Web App Manifest, additive, no AC impact, no data. Recorded in `B-01-14` |
| N-02-F05 | Runtime rule `urlPattern: /\/api\//` is unanchored while the navigation denylist is anchored `/^\/api\//`; a same-origin `/plan/api/x` would match the rule | **Accepted as-is for Phase 1.** The rule is `NetworkOnly` (no cache write or read) and the `NavigationRoute` is registered first, so SPA navigations still serve the shell; no app route contains `/api/`. Recorded in `B-01-14` — revisit if an app route ever contains an `/api/` segment or if a caching handler is introduced |
| N-03-F05 | Workbox runtime emitted as a separate same-origin chunk `dist/workbox-*.js`, not in the precache list | **Accepted.** Standard plugin behaviour (worker-imported scripts are fetched at install); QA pinned that every referenced chunk exists. No action |
| N-04-F05 | Icon generator is a throwaway script outside the repo, so the PNGs cannot be regenerated from the repo | **Accepted (no AC requires it).** Recorded as `B-01-13`; the clean fix is a later card with `apps/web/scripts/**` in Allowed Files (candidate: F07 root-script work or a later phase) |
| N-05-F05 | `AC-F05-11` remains owner action `OA-03` (`pending`) | **Accepted**; see disposition above. Due before the Phase 1 owner review |
| N-06-F05 | F05 is uncommitted, so all evidence is working-tree evidence | **Accepted** (same class as `B-01-02`/`B-01-11`). Recorded as `B-01-12`: orchestrator commits F05, then QA re-runs from a fresh `git clone` at that commit as part of F06 verification |
| N-07-F05 | QA-owned `tests/f03` carryover adaptations need PM written confirmation per DR-10 | **CONFIRMED in writing** — see below and DR-11 B |

## F03 test adaptations — PM confirmation (DR-10, written)

PM confirms the three `tests/f03` carryover adaptations as **scoping-only, no weakening**
(same class as the F02 adaptation and the F04 `B-01-08` adaptation). Each replaced a
point-in-time scope guard whose subject F05 legitimately ships (`REQ-F05-2/5/6`, card Scope
In) with a **positive, tighter** assertion plus a pin:

1. `tests/f03/build.test.mjs` — `AC-F03-5` script assertion: the single injected
   `<script id="vite-plugin-pwa:register-sw" src="/registerSW.js">` is split out; **every
   other** script keeps the original `type="module"` + `assets/*.js` assertions. Pin: exactly
   **one** registration script, same-origin `src`, `dist/registerSW.js` exists.
2. `tests/f03/build.test.mjs` — "F05/F06 artifacts are not in the build" → "F05 PWA
   artifacts are in the build and the F06 demo stub is still absent": all five artifacts must
   now **exist**, F06 strings (`Load demo profile`, `coach.dev.demoProfileStub`) stay
   forbidden, app bundle still must not register a SW. Pin: `dist/registerSW.js` calls
   `serviceWorker.register` exactly **once**, same-origin `/sw.js`, `scope: '/'`, no external
   origin.
3. `tests/f03/package-contract.test.mjs` — "no PWA assets before F05" → "`public/icons` and
   `src/pwa` must exist; F06 `src/dev` still absent; F04 `src/api` scope pin unchanged". Pin:
   `public/icons` is **exactly** `['icon-192.png','icon-512.png']`; `src/pwa` may hold only
   `pwaConfig.ts` and colocated `*.test.ts(x)`.

No assertion was deleted, skipped, focused, or loosened; `tests/f03` moved 72/75 → **75/75**
with no test count lost. `tests/f03/source-guards.test.mjs` (including its "no PWA, state
library or placeholder package imports" guard) needed **no** edit, because
`apps/web/src/pwa/pwaConfig.ts` imports nothing (dev Assumption 2) — that guard therefore
stays as strict as at F03. Recorded in DR-11 B.

## Defect Triage

No blocker, major, or minor defects were reported. Nothing went to rework; the rework loop
stays **0** for F05.

## Conditions / Follow-ups

1. **Orchestrator commit of F05** — `phase-01: PWA manifest, icons, service worker, offline
   shell [F05]`: `apps/web/index.html`, `apps/web/package.json`, `apps/web/vite.config.ts`,
   `apps/web/public/icons/{icon-192.png,icon-512.png}`, `apps/web/src/pwa/**`,
   `pnpm-lock.yaml`, `tests/f05/**`, the two adapted `tests/f03` files
   (`build.test.mjs`, `package-contract.test.mjs`), the F05 dev/test/gate reports and the
   PM doc updates (card note, backlog, decisions, state, status, memory-bank).
   `apps/web/dist` is gitignored — do not add it. F05 evidence is working-tree evidence
   (`B-01-12`).
2. **Post-commit fresh-clone re-verification (folded into F06 QA)** — from a fresh
   `git clone` at the F05 commit, expect: `pnpm install --frozen-lockfile` 0, `pnpm lint` 0,
   `pnpm typecheck` **8** `Done`, `pnpm test` **19 files / 177 tests**, `pnpm format:check` 0,
   `pnpm build` 0 with `dist/manifest.webmanifest`, `dist/sw.js`, `dist/registerSW.js`,
   `dist/icons/icon-{192,512}.png`, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75,
   `tests/f04` 119/119, `tests/f05` 89/89. If any number differs, F05 reopens.
3. **Owner action `OA-03`** (offline app shell) is now **actionable** and is the only
   acceptance criterion not evidenced by automation; `OA-01` (health in the browser) is also
   actionable, `OA-02` (375 px) still pending. All three are due **before** the Phase 1 owner
   review; `OA-04` (hosting target / D1 id) is due at the Phase 1 review.
4. **Backlog opened/updated at this gate:** `B-01-12` (F05 uncommitted → commit + fresh-clone
   re-check), `B-01-13` (icon generator not committed — candidate later card with
   `apps/web/scripts/**`), `B-01-14` (unanchored runtime `urlPattern` vs anchored navigation
   denylist + additive manifest `lang` key; accepted as-is), `B-01-10` updated (the precache
   now holds 347.43 KiB, of which the 348.13 kB JS bundle is the bulk — size review still a
   later-phase decision). **`B-01-11` closed** (fresh `git clone` at the F04 commit `123b0b4`
   matched every expected number: install/lint/typecheck 8/test 17-156/format/build 0,
   `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75, `tests/f04` 119/119). `B-01-01`,
   `B-01-03`, `B-01-05`, `B-01-09` unchanged.
5. **Decision record added: DR-11** — (A) `vite-plugin-pwa ^2.0.0` dependency record (the
   package was already DR-06-allowlisted; the version pin, the dev-only transitive Workbox
   tree, the "no direct `workbox-*` declaration" rule and the bump/re-verification rule are
   now recorded); (B) written confirmation of the three `tests/f03` DR-10 adaptations.
6. **F06 is next** (`features/F06-web-demo-profile-stub.md`, already pre-authorized at the
   F04 gate for the `localStorage` marker scoping in `apps/web/src/source-scan.test.ts`,
   DR-10 rule 1 + the card's PM note). F06 needs no card change from this gate. Note for the
   developer: the F05-adapted F03 guards still forbid the F06 strings in `dist`, which is
   exactly `REQ-F06-3` / `AC-F06-5`.

## Notes

- F05 acceptance is feature-level only. Phase 01 stays `in_progress`; **no
  `OWNER_APPROVED.md` is created here** — that file is written only after explicit owner
  approval at the phase gate.
- Rework loop stays **0** for F05.
- Dependency boundary (verified independently by QA): the only new dependency is
  `vite-plugin-pwa ^2.0.0` (dev, DR-06-allowlisted, MIT, no paid service); no `workbox-*`
  package is declared in any `package.json` (`REQ-F05-9`); `tests/f01` allowlist guard 71/71;
  lockfile audit shows **0** existing package version changes (8 keys re-added only with the
  `(terser@5.51.4)` peer suffix). No deploy/secret/config change; no wrangler command run;
  `deploy:web`/`deploy:api` remain owner-only.
- Safety/privacy postures accepted: `/api/` is `NetworkOnly` with no cache options (no API
  response is ever written to Cache Storage), `/api/` is denied the SPA navigation fallback,
  the precache contains only same-origin shell assets, no `eval(`/`new Function` in `sw.js`,
  no analytics or third-party request in `dist`, and no secret/user data in the manifest.
- Regression state after F05 (working tree): `tests/f01` 71/71, `tests/f02` 38/38,
  `tests/f03` 75/75, `tests/f04` 119/119, `tests/f05` 89/89. Root `pnpm test`: 19 files /
  177 tests (was 17 / 156). Build output now also emits `dist/manifest.webmanifest` (0.43 kB),
  `dist/registerSW.js` (0.13 kB), `dist/sw.js` (1312 B), `dist/workbox-*.js` and both icons.
- Evidence-quality note for the phase report: QA ran a fail-first run against the F04 state
  plus 6 negative mutations (M1-M6) and every mutation failed a named test, so the F05 suite
  is proven to fail on broken behaviour rather than pass vacuously.
