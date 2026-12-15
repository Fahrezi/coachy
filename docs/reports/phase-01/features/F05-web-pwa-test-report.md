# F05 Test Report

## Scope
F05 — PWA: manifest, icons, service worker, offline shell (`REQ-F05-1 … REQ-F05-11`,
`AC-F05-1 … AC-F05-11`, `docs/reports/phase-01/plan.md` §PWA contract).

## Environment
- clean clone: **yes** — fresh `git clone` of `phase-01-scaffold` at committed HEAD
  `123b0b4 phase-01: web calls /api/health [F04]`, run in a scratch directory outside the repo.
- branch/commit: `phase-01-scaffold` @ `123b0b4` (F04). **F05 is uncommitted** (working-tree
  evidence, same class as `B-01-11`): `M apps/web/index.html`, `M apps/web/package.json`,
  `M apps/web/vite.config.ts`, `M pnpm-lock.yaml`, `?? apps/web/public/`, `?? apps/web/src/pwa/`,
  plus the dev report and this QA suite.
- node `v22.19.0`, pnpm `10.18.0`, macOS.
- QA-owned files added/changed: `tests/f05/**` (new: `helpers.mjs`, `fixtures/`, 2 probes,
  10 test files), `tests/f03/build.test.mjs` + `tests/f03/package-contract.test.mjs`
  (carryover adaptations, §Carryover), this report. No production/config/PM file edited by QA.
- `apps/web/src/source-scan.test.ts` is **unchanged** (`git diff --stat` → empty), as the card's
  PM note required (DR-10, no exception needed).

## Acceptance Evidence
| Criterion | Test or command | Result | Evidence |
|---|---|---|---|
| AC-F05-1 `pnpm build` emits `dist/manifest.webmanifest`; contract fields + valid hex colors | `tests/f05/build-artifacts.test.mjs` ("AC-F05-1", "AC-F05-3") + `pnpm build` | PASS | `dist/manifest.webmanifest` 0.43 kB parses to `{"name":"Running Coach","short_name":"Coach","description":"Personal running coach: training plans, reviews and an offline app shell.","start_url":"/","display":"standalone","background_color":"#f8fafc","theme_color":"#0f172a","lang":"en","scope":"/","icons":[…2…]}`; both colors match `/^#[0-9a-f]{6}$/` |
| AC-F05-2 both icons in `public/icons` and `dist/icons`, valid PNG, exactly 192×192 / 512×512 | `tests/f05/icons.test.mjs` (public) + `tests/f05/build-artifacts.test.mjs` ("AC-F05-2") | PASS | IHDR read from file bytes: `public/icons/icon-192.png` 192×192, 2014 B, 8-bit RGBA; `icon-512.png` 512×512, 5619 B, 8-bit RGBA; `dist/icons/*` byte-identical (sha256 short `aaa48b83…` / `e896a7bd…`); PNG signature + IHDR + IEND verified; icons viewed by QA — simple synthetic artwork (slate tile, ring + up-right arrow), no third-party logo |
| AC-F05-3 manifest `icons` entries carry `sizes`, `type: 'image/png'`, `purpose: 'any'` | `tests/f05/build-artifacts.test.mjs` ("AC-F05-3") + `tests/f05/pwa-config.test.mjs` ("AC-F05-3") | PASS | `{"src":"/icons/icon-192.png","sizes":"192x192","type":"image/png","purpose":"any"}` and `{"src":"/icons/icon-512.png","sizes":"512x512","type":"image/png","purpose":"any"}` — exactly two entries |
| AC-F05-4 `dist/sw.js` precache includes `index.html` + built JS/CSS, no `/api/` URL | `tests/f05/build-artifacts.test.mjs` ("AC-F05-4" ×2) | PASS | `sw.js` 1312 B precache (7 entries): `registerSW.js`, `index.html`, `assets/index-BrpBgQ4o.js`, `assets/index-BcGqAfFo.css`, `icons/icon-192.png`, `icons/icon-512.png`, `manifest.webmanifest`; every `url:"…"` scanned for `/api/` → none; no entry is cross-origin |
| AC-F05-5 NetworkOnly `urlPattern` matches `https://example.test/api/health`, not `…/plan` | `tests/f05/pwa-config.test.mjs` ("AC-F05-5", boundaries) + `tests/f05/plugin-options.test.mjs` ("the Workbox NetworkOnly rule…") | PASS | `runtimeCaching = [{urlPattern: /\/api\//, handler: 'NetworkOnly'}]`; evaluated with Workbox `RegExpRoute` semantics (`exec(url.href)`): `/api/health` true, `/api/health/` true, `/api/health?probe=1` true, `/plan` false, `/apiary` false; the rule installed in the built SW is `registerRoute(/\/api\//, new NetworkOnly, "GET")` |
| AC-F05-6 `devOptions.enabled === false`; dev-served HTML has no SW registration | `tests/f05/plugin-options.test.mjs` ("AC-F05-6") + `tests/f05/dev-server.test.mjs` | PASS | Config probe (real `vite.config.ts`, `vite-plugin-pwa` test double): `devOptions: { enabled: false }`, `registerType: 'autoUpdate'`, `injectRegister: 'auto'`, one `VitePWA` call, `manifest === pwaConfig.pwaManifest`, `workbox.runtimeCaching === pwaConfig.runtimeCaching`. Real Vite dev server in middleware mode: transformed `index.html` matches none of `/serviceWorker/i`, `/registerSW/i`, `/virtual:pwa-register/i`, and still has `#root`, module entry, `<title>Running Coach</title>`, viewport and `theme-color` |
| AC-F05-7 `index.html` `theme-color` equals manifest `theme_color` | `tests/f05/source-guards.test.mjs` ("REQ-F05-5") + `tests/f05/build-artifacts.test.mjs` ("REQ-F05-5") | PASS | `index.html`: exactly one `<meta name="theme-color" content="#0f172a">`; `pwaManifest.theme_color === '#0f172a'`; built `dist/index.html` keeps the meta and equals the built manifest value |
| AC-F05-8 no external-origin URL in `apps/web/src`, `index.html`, `public/`, built CSS/HTML | `tests/f05/source-guards.test.mjs`, `tests/f05/build-artifacts.test.mjs` ("REQ-F05-7"), `tests/f05/icons.test.mjs` | PASS | Zero `https?://` in every production source file, in `index.html`, in `dist/index.html`, in `dist/assets/*.css`, in `dist/manifest.webmanifest`, and in the PNG bytes; no `//cdn`, no hosted fonts, no analytics names; `sw.js` (comments stripped) has no `https?://`; `importScripts`/Workbox chunk references are same-origin files emitted next to `sw.js` (`workbox-abeb32eb.js` exists) |
| AC-F05-9 `navigateFallback` `/index.html` with denylist covering `/api/` | `tests/f05/pwa-config.test.mjs`, `tests/f05/plugin-options.test.mjs` ("AC-F05-9") , `tests/f05/build-artifacts.test.mjs` ("REQ-F05-10") | PASS | Config probe: `workbox.navigateFallback === '/index.html'`, `navigateFallbackDenylist = [/^\/api\//]` (denies `/api/health`, allows `/plan`). Built SW: `registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"),{denylist:[/^\/api\//]}))` |
| AC-F05-10 production build with a valid manifest still passes lint/typecheck/test | `tests/f05/root-commands.test.mjs` + manual runs (below) | PASS | `pnpm lint` exit 0; `pnpm typecheck` exit 0 with **8** `Done` lines (6 `packages/*` + `apps/api` + `apps/web`); `pnpm test` exit 0 — 19 files / 177 tests; `pnpm format:check` exit 0; `NODE_ENV=production pnpm test` 19 / 177 |
| AC-F05-11 manual offline check: four routes from cache offline, `/api/health` error state (not cached) | **manual / owner action** `OA-03` (recorded in `docs/reports/owner-actions.md`) + `tests/f05/offline-manual.test.mjs` | NOT AUTOMATED (owner) | Phase 1 has no browser harness (DR-07). `offline-manual.test.mjs` proves `OA-03` exists with the required steps (`pnpm build` → `preview` → devtools Offline → reload `/plan` → Home shows `API: unreachable`) and is still `pending`; QA did not fabricate a browser result. Structural evidence: precached shell + `navigateFallback` + `/api/` `NetworkOnly` + anchored navigation denylist |

### Requirement-to-test map (supporting REQs)
| Requirement | Evidence | Result |
|---|---|---|
| REQ-F05-1 `pwaConfig.ts` exports `pwaManifest`, `runtimeCaching` (+ `pwaWorkboxOptions`) | `pwa-config.test.mjs` bundles the real module (esbuild) — exports `pwaManifest`, `runtimeCaching`, `pwaWorkboxOptions`, constants, types | PASS |
| REQ-F05-2 `vite.config.ts` registers `VitePWA` with the contract options | `plugin-options.test.mjs` (config probe) — one call, react + tailwind plugins kept, `registerType: 'autoUpdate'`, `injectRegister: 'auto'`, `devOptions.enabled: false`, default `generateSW` (no `srcDir`/`filename`), no backgroundSync/push keys | PASS |
| REQ-F05-3 same-origin `/api/` NetworkOnly rule | `pwa-config.test.mjs` + built SW inspection | PASS |
| REQ-F05-4 icons exist, exact dimensions, synthetic, manifest entries | `icons.test.mjs`, `build-artifacts.test.mjs`, visual inspection | PASS |
| REQ-F05-5 theme-color meta; plugin links manifest in production build | `source-guards.test.mjs`, `build-artifacts.test.mjs` (`<link rel="manifest" href="/manifest.webmanifest">` in `dist/index.html` only) | PASS |
| REQ-F05-6 build emits manifest/SW/icons; precache = shell; no `/api/` | `build-artifacts.test.mjs`; `find apps/web/dist -type f` → 9 files | PASS |
| REQ-F05-7 no external origin at runtime | `source-guards.test.mjs`, `build-artifacts.test.mjs`, `icons.test.mjs` | PASS |
| REQ-F05-8 no SW in dev; no registration in dev HTML | `dev-server.test.mjs`, `plugin-options.test.mjs`, `source-guards.test.mjs` (`main.tsx` untouched, no source file registers a SW) | PASS |
| REQ-F05-9 only new dependency is `vite-plugin-pwa` (dev), no direct `workbox-*` | `dependency-contract.test.mjs`; root lint/typecheck; lockfile importer check | PASS |
| REQ-F05-10 existing routes/nav/health/375 px unaffected | `shell-regression.test.mjs` (f03 jsdom probe: 4 routes, 4 nav links, one `<main>`, one same-origin `/api/health` fetch per mount, no storage, no console) + `tests/f03` 75/75 (incl. 375 px viewport suite) | PASS |
| REQ-F05-11 no API caching, no background sync, no push, no update prompt | `build-artifacts.test.mjs` (no `CacheFirst`/`NetworkFirst`/`StaleWhileRevalidate`/`ExpirationPlugin`/`CacheableResponsePlugin`/`backgroundSync`/`pushManager`/`showNotification` in `sw.js`; `skipWaiting` + `clientsClaim` only), `pwa-config.test.mjs` (no caching handler matches an API URL) | PASS |

## Extra Checks
- **security/XSS:** F05 adds no user input and no HTML sink. Production source scan: no
  `console.*`, no `any`, no `eval`/`new Function`, no `innerHTML`/`dangerouslySetInnerHTML`, no
  `fetch`/storage/network API in `pwaConfig.ts`. `pwaConfig.ts` reads no env/secret
  (`import.meta.env`, `process.env`, `SECRET|TOKEN|DATABASE` absent), uses no clock/randomness/I/O
  (pure module). Manifest, precache list and `registerSW.js` contain no external origin and no
  user/health/session/secret keys. `dist/registerSW.js` registers only same-origin `/sw.js` at
  scope `/` (asserted in `tests/f03/build.test.mjs`).
- **offline / 375 px:** offline behaviour proven structurally (precache + `navigateFallback` +
  `/api/` `NetworkOnly` + navigation denylist in the built SW); real offline reload stays owner
  action `OA-03`. 375 px: `tests/f03/viewport.test.mjs` green inside the 75/75 run; F05 changes no
  layout file.
- **privacy invariants:** API responses are never cached (`NetworkOnly`, no caching handler
  matches `/api/health`, no `/api/` entry in the precache, `/api/` denied the SPA fallback); the
  manifest is static and carries no data; no analytics/third-party request anywhere; precache
  holds only same-origin shell assets.
- **dependency/diff audit (independent):** `git diff` of `apps/web/index.html` (+1 theme-color
  meta), `package.json` (+1 devDependency), `vite.config.ts` (+16 lines PWA plugin, F04 proxy
  byte-identical), `pnpm-lock.yaml`. Lockfile audit by QA: 443 removed / 771 added package keys;
  only **8** keys are truly removed and each is re-added with the same version plus the
  `(terser@5.51.4)` peer suffix (`vite@7.3.8`, `vitest@3.2.7`, `wrangler@4.173.1`,
  `vite-node@3.2.4`, `@vitest/mocker@3.2.7`, `@vitejs/plugin-react@5.2.0`,
  `@tailwindcss/vite@4.3.5`, `@cloudflare/workers-utils@0.64.0`) — 0 version changes, consistent
  with the dev report. `grep -rn workbox --include=package.json` → no direct declaration.
- **regression:** working tree `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75 (after the
  adaptations below), `tests/f04` 119/119, `tests/f05` 89/89 (×3). No regression.
- **F05 suite runs (flakiness):** `node --test --test-concurrency=1 tests/f05/*.test.mjs` →
  17 suites, **89 tests / 89 pass / 0 fail / 0 skipped / 0 cancelled** on three consecutive runs.
- **fail-first evidence (missing behaviour):** the suite was written from the card and ACs before
  reading the implementation, then run against a copy of committed HEAD (`123b0b4`, F04 state)
  with `tests/f05/` dropped in and `node_modules` symlinked:
  `# tests 89 / pass 34 / fail 29 / cancelled 26`, exit 1. Examples: esbuild
  `ERROR: Could not resolve "../../../apps/web/src/pwa/pwaConfig.ts"`; `/icons/icon-192.png exists
  under apps/web/public` fail (`ENOENT`); `AC-F05-1 emits dist/manifest.webmanifest` fail;
  `apps/web declares vite-plugin-pwa as a devDependency` fail; `AC-F05-6 devOptions.enabled is the
  literal false` (probe cannot load the config). So the suite fails without F05 and passes with it.
- **negative mutations (proven to fail on broken behaviour, run in a throwaway copy, repo
  untouched):**

  | Id | Mutation | Failed test(s) |
  |---|---|---|
  | M1 | `devOptions: { enabled: true }` | `AC-F05-6: devOptions.enabled is the literal false` |
  | M2 | `handler: 'NetworkOnly'` → `'NetworkFirst'` | `there is a runtimeCaching rule with handler NetworkOnly`, `AC-F05-5 does not match /plan`, `no cache-handling rule matches an API URL`, Workbox rule test |
  | M3 | `PWA_API_NAVIGATE_DENYLIST = [/^\/health\//]` | `pwaWorkboxOptions` denylist test, `AC-F05-9: navigateFallbackDenylist covers /api/` |
  | M4 | manifest `sizes: '192x192'` → `'180x180'` | `AC-F05-3: the built manifest lists both icons with sizes/type/purpose` |
  | M5 | `PWA_NAVIGATE_FALLBACK = '/home.html'` | `REQ-F05-10: the SW serves the SPA shell with navigateFallback…` |
  | M6 | `public/icons/icon-192.png` replaced with a 1×1 RGBA PNG | `AC-F05-2: /icons/icon-192.png is a valid PNG of exactly 192x192` |

## Commands Run (working tree, QA independent runs)
| Command | Result | Evidence (last output lines) |
|---|---|---|
| `node --test --test-concurrency=1 tests/f05/*.test.mjs` (×3) | PASS | `# tests 89 # pass 89 # fail 0 # cancelled 0` each run |
| `node --test --test-concurrency=1 tests/f03/*.test.mjs` | PASS | `# tests 75 # pass 75 # fail 0` (was 72/75 before the QA adaptations below) |
| `node --test --test-concurrency=1 tests/f01/*.test.mjs` | PASS | `# tests 71 # pass 71 # fail 0` |
| `node --test --test-concurrency=1 tests/f02/*.test.mjs` | PASS | `# tests 38 # pass 38 # fail 0` |
| `node --test --test-concurrency=1 tests/f04/*.test.mjs` | PASS | `# tests 119 # pass 119 # fail 0` |
| `pnpm install --frozen-lockfile` | PASS | `Done in 486ms using pnpm v10.18.0` (only the known `Ignored build scripts: workerd` notice, `B-01-03`) |
| `pnpm lint` | PASS | `> eslint .` — no findings, exit 0 |
| `pnpm typecheck` | PASS | `grep -c "typecheck: Done"` → `8` (`apps/api`, `apps/web`, 6 `packages/*`), exit 0 |
| `pnpm test` | PASS | `Test Files 19 passed (19)` / `Tests 177 passed (177)` |
| `NODE_ENV=production pnpm test` | PASS | `Test Files 19 passed (19)` / `Tests 177 passed (177)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` (after `rm -rf apps/web/dist`) | PASS | `dist/registerSW.js 0.13 kB`, `dist/manifest.webmanifest 0.43 kB`, `dist/index.html 0.57 kB`, `dist/assets/index-BcGqAfFo.css 6.94 kB`, `dist/assets/index-BrpBgQ4o.js 348.13 kB │ gzip 108.18 kB`; `PWA v2.0.0 / mode generateSW / precache 7 entries (347.43 KiB) / files generated: dist/sw.js, dist/workbox-abeb32eb.js`; exit 0 |

### Fresh clone at committed HEAD `123b0b4` (F04 commit)
| Step | Result | Evidence |
|---|---|---|
| `git clone` → `git log --oneline -1` | — | `123b0b4 phase-01: web calls /api/health [F04]`; tree has no `apps/web/public`, no `apps/web/src/pwa`, no `tests/f05` (F05 is uncommitted) |
| `pnpm install --frozen-lockfile` | PASS | `Done in 3.3s` |
| `pnpm lint` | PASS | exit 0 |
| `pnpm typecheck` | PASS | `8` `Done` lines, exit 0 |
| `pnpm test` | PASS | `Test Files 17 passed (17)` / `Tests 156 passed (156)` |
| `pnpm format:check` | PASS | `All matched files use Prettier code style!` |
| `pnpm build` | PASS | `dist/index.html 0.40 kB`, `dist/assets/index-Yc_-zIe-.css 6.91 kB`, `dist/assets/index-Dc4oUmX1.js 348.13 kB`; `find apps/web/dist -type f` → only `index.html` + 2 assets (no manifest/sw → F04 baseline, confirms F05 uncommitted) |
| `tests/f01` (committed suite) | PASS | 71/71 |
| `tests/f02` (committed suite) | PASS | 38/38 |
| `tests/f03` (committed suite) | PASS | 75/75 |
| `tests/f04` (committed suite) | PASS | 119/119 |
| Expected numbers from `state.md` (`B-01-11`: f01 71, f02 38, f03 75, f04 119; install/lint/typecheck 8/test 17-156/format/build green) | MATCH | F04 does **not** reopen; `B-01-11` closed |

> Note: in the fresh clone the committed (pre-F05) QA suites were run, because the F05-adapted
> `tests/f03` files and `tests/f05/` exist only in the uncommitted working tree. The F05-adapted
> `tests/f03` are working-tree evidence and must be committed together with F05.

### Build artifact inspection (QA)
- `find apps/web/dist -type f`: `assets/index-BcGqAfFo.css`, `assets/index-BrpBgQ4o.js`,
  `icons/icon-192.png`, `icons/icon-512.png`, `index.html`, `manifest.webmanifest`,
  `registerSW.js`, `sw.js`, `workbox-abeb32eb.js`.
- `dist/index.html`: keeps `lang="en"`, viewport, `theme-color #0f172a`, `<title>Running Coach</title>`;
  adds `<link rel="manifest" href="/manifest.webmanifest">` and
  `<script id="vite-plugin-pwa:register-sw" src="/registerSW.js"></script>`; module entry and CSS
  still local. No `http(s)://`.
- `dist/registerSW.js` (131 B): `if('serviceWorker' in navigator) {window.addEventListener('load', () => {navigator.serviceWorker.register('/sw.js', { scope: '/' })})}`.
- `dist/sw.js` (1312 B): `precacheAndRoute([7 entries],{})`, `cleanupOutdatedCaches()`,
  `self.skipWaiting()`, `clientsClaim()`,
  `registerRoute(new NavigationRoute(createHandlerBoundToURL("/index.html"),{denylist:[/^\/api\//]}))`,
  `registerRoute(/\/api\//, new NetworkOnly, "GET")`; no `eval`/`new Function`, no external origin
  after stripping comments; only same-origin `importScripts`/`define(["./workbox-abeb32eb"])`.
- Icons in `dist/icons` are byte-identical to `apps/web/public/icons`.
- No `google-analytics`, `gtag`, `plausible`, `posthog`, `segment`, hosted fonts or CDN strings in
  `dist`.

## Carryover — F03 point-in-time failures adapted to the F05 state
Three F03 assertions failed in the F05 working tree (72/75). All three were **scope guards whose
subject F05 legitimately introduces**; each was replaced by positive, tighter assertions with
pinning checks (same class as the F04 adaptations `B-01-07` / `B-01-08`; per DR-10 QA never
deletes or lowers an assertion — PM to confirm this adaptation in writing). **`tests/f03` is now
75/75.**

| # | File / assertion (before) | Why legitimately invalidated | Adaptation (after) | Pinning added |
|---|---|---|---|---|
| 1 | `tests/f03/build.test.mjs` — `AC-F03-5: built index.html keeps lang, viewport, title, #root and local assets`: required every built `<script>` to be `type="module"` pointing at `assets/*.js` | `REQ-F05-2`/`REQ-F05-5` make `vite-plugin-pwa` (`injectRegister: 'auto'`) inject `<script id="vite-plugin-pwa:register-sw" src="/registerSW.js">` — a classic, non-bundled script in the production build | The single injected registration script (`id="vite-plugin-pwa:register-sw"` or `src="/registerSW.js"`) is split out; **all other** script tags keep the original module + `assets/*.js` assertions unchanged | Exactly **one** registration script; its `src` is the same-origin `/registerSW.js`; `dist/registerSW.js` exists |
| 2 | `tests/f03/build.test.mjs` — `scope guard: F05/F06 artifacts are not in the build`: asserted `dist/manifest.webmanifest`, `dist/sw.js`, `dist/icons` **must not exist** | F05 is the feature that ships them (`REQ-F05-6`) | Renamed `F05 PWA artifacts are in the build and the F06 demo stub is still absent`: all five artifacts must **exist**; F06 strings (`Load demo profile`, `coach.dev.demoProfileStub`) still forbidden; app bundle still must not register a SW | `dist/registerSW.js` calls `serviceWorker.register` exactly **once**, with the same-origin `/sw.js` and `scope: '/'`, and no external origin; so the exception cannot drift into a hand-rolled registration |
| 3 | `tests/f03/package-contract.test.mjs` — `scope guard: no PWA assets (public/, manifest, service worker) before F05`: asserted `apps/web/public` and `apps/web/src/pwa` **must not exist** | F05 card Scope In: `apps/web/public/**` (icons) and `apps/web/src/pwa/**` (options module) | Renamed `F05 PWA module and icons are the only additions; the F06 demo stub stays absent`: `public/icons` and `src/pwa` must exist; F06 `src/dev` still absent; F04 `src/api` scope pin unchanged | `public/icons` must be **exactly** `['icon-192.png','icon-512.png']`; `src/pwa` may hold only `pwaConfig.ts` and colocated `*.test.ts(x)` files |

Not adapted / still green without edits: `tests/f03/source-guards.test.mjs` (including its
`no PWA, state library or placeholder package imports` guard — `pwaConfig.ts` imports nothing, so
no exception was needed), `tests/f03/routes.test.mjs`, `tests/f03/viewport.test.mjs`,
`tests/f03/root-commands.test.mjs`, `tests/f01` 71/71, `tests/f02` 38/38, `tests/f04` 119/119.

## Defects
| Id | Severity | Spec ref | Repro | Expected vs actual |
|---|---|---|---|---|
| — | — | — | — | **No blocker, major or minor defects found.** |

### Notes / observations for PM triage (not defects)
| Id | Severity | Note |
|---|---|---|
| N-01-F05 | note | Built manifest carries an extra `"lang":"en"` key (plugin default) beyond the card's field list. Valid Web App Manifest, additive only, no AC impact. |
| N-02-F05 | note | The runtime rule `urlPattern: /\/api\//` is unanchored while the navigation denylist is anchored `/^\/api\//`. A same-origin path such as `/plan/api/x` would be treated as API; the handler is `NetworkOnly` (no cache write/read) so there is no privacy or caching risk today. Documented as dev Assumption 5/6. |
| N-03-F05 | note | `vite-plugin-pwa` emits the Workbox runtime as a separate same-origin chunk `dist/workbox-abeb32eb.js`, referenced by `sw.js`; it is not in the precache list (standard plugin behaviour — the browser caches scripts imported by the worker at install). QA added an assertion that every referenced `workbox-*.js` chunk exists. |
| N-04-F05 | note | Icon generator is a throwaway script outside the repo (dev Known Gap 3), so the binary PNGs cannot be regenerated from the repo. No AC requires it; if PM wants reproducibility, a later card with `apps/web/scripts/**` in Allowed Files is the clean route (candidate backlog item). |
| N-05-F05 | note | `AC-F05-11` remains owner action `OA-03` (`pending`) — the only acceptance criterion not evidenced by automation (Phase 1 has no browser harness, DR-07). Due before the Phase 1 owner review. |
| N-06-F05 | note | F05 is uncommitted: orchestrator commit must include `apps/web/{index.html,package.json,vite.config.ts}`, `apps/web/public/**`, `apps/web/src/pwa/**`, `pnpm-lock.yaml`, `tests/f05/**`, the two adapted `tests/f03` files and the reports. Post-commit, re-run: `tests/f05` 89/89, `tests/f03` 75/75 (adapted), `tests/f04` 119/119, `tests/f01` 71/71, `tests/f02` 38/38, `pnpm test` 19 files / 177 tests. |
| N-07-F05 | note | QA-owned carryover adaptations (§Carryover) need PM written confirmation per DR-10. No assertion was deleted, skipped, focused or loosened. |

## Verdict
**PASS WITH NOTES**

- 11/11 acceptance criteria evidenced: 10 verified by automated tests and independent command runs;
  `AC-F05-11` is the documented owner manual check (`OA-03` recorded in
  `docs/reports/owner-actions.md`, pending owner execution).
- 0 blocker, 0 major, 0 minor defects; 7 non-blocking notes (two additive observations, lockfile
  and dependency audit verified, scope/PM follow-ups).
- QA suite: `tests/f05` 89/89 on three consecutive runs; fail-first proven against the F04 state
  (29 fail / 26 cancelled) and 6 negative mutations all caught.
- Regression: `tests/f01` 71/71, `tests/f02` 38/38, `tests/f03` 75/75 (after the 3 documented
  carryover adaptations), `tests/f04` 119/119; root `install --frozen-lockfile`, `lint`,
  `typecheck` (8 `Done`), `test` (19 files / 177 tests), `format:check`, `build` all exit 0;
  fresh clone at committed HEAD `123b0b4` matches the expected F04 numbers (`B-01-11` closed).
