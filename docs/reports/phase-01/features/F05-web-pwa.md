# F05 — PWA: manifest, icons, service worker, offline shell

## Goal
Make the web app installable and offline-capable for the app shell only: a web app manifest
with 192/512 icons, a generated service worker that precaches the shell and never caches
`/api/*`, registration in production builds only, and no external origins.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt ("PWA manifest + service worker").
- `COACH_APP_BUILD_PLAN_V2.md` Section 2: "Everything works offline" is the app's long-term
  contract; Phase 1 delivers the shell-level installability and shell cache.
- `AGENTS.md`: no paid or third-party hosted service; free tier only.
- `docs/reports/decisions.md` DR-06 (allowlist includes `vite-plugin-pwa`).
- `docs/reports/phase-01/plan.md` §PWA contract.

## Requirements
- REQ-F05-1: `apps/web/src/pwa/pwaConfig.ts` exports `pwaManifest` (object with
  `name: 'Running Coach'`, `short_name: 'Coach'`, `description`, `start_url: '/'`,
  `scope: '/'`, `display: 'standalone'`, `theme_color` and `background_color` as valid
  6-digit hex strings, `icons` array) and `runtimeCaching` (array of Workbox route objects),
  plus `pwaWorkboxOptions` if needed.
- REQ-F05-2: `apps/web/vite.config.ts` registers `VitePWA` using `pwaManifest` with
  `registerType: 'autoUpdate'`, `injectRegister` auto (registration injected in the
  production build only), `devOptions: { enabled: false }`, and Workbox options:
  `navigateFallback: '/index.html'`, `navigateFallbackDenylist: [/^\/api\//]`,
  `runtimeCaching`.
- REQ-F05-3: `runtimeCaching` contains a rule with `handler: 'NetworkOnly'` whose
  `urlPattern` matches same-origin requests under `/api/` (at minimum `/api/health`), so API
  responses are never cached or served offline.
- REQ-F05-4: Icons `apps/web/public/icons/icon-192.png` (192×192) and
  `apps/web/public/icons/icon-512.png` (512×512) exist, are valid PNG files with the exact
  pixel dimensions, are synthetic/simple artwork (no external assets, no third-party logos),
  and are listed in the manifest with `sizes`, `type: 'image/png'`, `purpose: 'any'`, and
  `src` paths `/icons/icon-192.png` and `/icons/icon-512.png`.
- REQ-F05-5: `apps/web/index.html` includes `<meta name="theme-color">` matching the
  manifest `theme_color`; the plugin links the manifest in the production build.
- REQ-F05-6: Production build (`pnpm build`) emits `dist/manifest.webmanifest`, `dist/sw.js`,
  and both icons; the generated precache manifest includes `index.html` and the built JS/CSS
  assets and excludes any `/api/` URL.
- REQ-F05-7: No external origin is requested at runtime: no CDN, no remote fonts, no
  analytics, no remote images. All icons and assets are local.
- REQ-F05-8: No service worker is registered in dev (`devOptions.enabled === false`), and no
  service worker registration code appears in the dev-served `index.html`.
- REQ-F05-9: The only new dependency is `vite-plugin-pwa` (devDependency, DR-06). No
  `workbox-*` packages are added directly to any `package.json`.
- REQ-F05-10: Existing routes, nav, health client, and 375 px layout keep working; the
  offline shell serves the SPA routes `/`, `/plan`, `/reviews`, `/settings` from cache with
  `navigateFallback`.
- REQ-F05-11: No caching of health or any API response; no background sync; no push
  notifications; no update prompt UI (autoUpdate only).

## Scope In
- `apps/web/src/pwa/pwaConfig.ts` (+ test), `apps/web/vite.config.ts` PWA plugin setup,
  `apps/web/public/icons/*.png`, `apps/web/index.html` theme-color meta, `apps/web/package.json`
  devDependency.

## Scope Out
- Offline data storage (IndexedDB/Dexie arrives in Phase 5).
- Real offline forms or queued writes (later phases).
- Update-available UI, push notifications, background sync.
- Deploy of static assets (owner-only, later phases).
- Any change to `/api` or the health contract.

## Interface Contract
```ts
// apps/web/src/pwa/pwaConfig.ts
export const pwaManifest: {
  name: 'Running Coach';
  short_name: 'Coach';
  description: string;
  start_url: '/';
  scope: '/';
  display: 'standalone';
  theme_color: string;      // 6-digit hex, e.g. '#0f172a'
  background_color: string; // 6-digit hex
  icons: Array<{ src: string; sizes: string; type: 'image/png'; purpose: 'any' }>;
};
export const runtimeCaching: Array<{
  urlPattern: RegExp | ((ctx: { url: URL; request?: Request; sameOrigin?: boolean }) => boolean);
  handler: 'NetworkOnly' | 'NetworkFirst' | 'CacheFirst' | 'StaleWhileRevalidate';
  options?: Record<string, unknown>;
}>;
```
- Manifest paths: `start_url: '/'`, `scope: '/'`, icons at `/icons/icon-192.png` and
  `/icons/icon-512.png`.
- Build outputs: `apps/web/dist/manifest.webmanifest`, `apps/web/dist/sw.js`,
  `apps/web/dist/icons/icon-192.png`, `apps/web/dist/icons/icon-512.png`.
- Precache: `index.html` + built JS/CSS; no `/api/` entries.

## Allowed Files
- `apps/web/public/**`
- `apps/web/src/pwa/**`
- `apps/web/vite.config.ts`
- `apps/web/index.html`
- `apps/web/package.json`
- `apps/web/src/main.tsx` (only if a registration import is required)
- `pnpm-lock.yaml`

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F05-1 | `pnpm build` emits `dist/manifest.webmanifest`; parsing it gives the contract fields and valid hex colors | build + JSON assertions |
| AC-F05-2 | Both icons exist in `public/icons` and `dist/icons`, are valid PNGs, and have exactly 192×192 and 512×512 pixels | build + PNG header/dimension assertions |
| AC-F05-3 | Manifest `icons` entries reference the two icon paths with `sizes`, `type: 'image/png'`, `purpose: 'any'` | JSON assertions |
| AC-F05-4 | `dist/sw.js` exists; its precache manifest includes `index.html` and the built JS and CSS assets and contains no `/api/` URL | build + assertions on the generated `sw.js` |
| AC-F05-5 | The `runtimeCaching` NetworkOnly rule's `urlPattern` matches `new URL('https://example.test/api/health')` and does not match `new URL('https://example.test/plan')` | Vitest unit test on `pwaConfig.ts` |
| AC-F05-6 | `devOptions.enabled` is `false` and the dev-served `index.html` contains no service worker registration | unit test on config + dev-server HTML assertion |
| AC-F05-7 | `index.html` has a `theme-color` meta equal to the manifest `theme_color` | static assertion |
| AC-F05-8 | No external-origin URL in `apps/web/src`, `index.html`, `public/`, or built CSS/HTML | static assertions |
| AC-F05-9 | `navigateFallback` is `/index.html` with denylist covering `/api/` | unit test on the exported Workbox options |
| AC-F05-10 | Production build with a valid manifest still passes `pnpm lint`, `pnpm typecheck`, `pnpm test` | commands |
| AC-F05-11 | Manual offline check: built app loads `/`, `/plan`, `/reviews`, `/settings` from cache while offline; `/api/health` shows the error state instead of a cached body | documented manual check (owner action) |

## Required Test Coverage
- happy path: manifest fields, icons, precache contents, config wiring.
- boundaries: icon pixel dimensions exactly 192 and 512; manifest colors are valid 6-digit
  hex; a non-`/api` same-origin URL (`/plan`) is not matched by the NetworkOnly rule.
- invalid input: not applicable (no user input); config-shape assertions cover malformed
  manifest values.
- failure modes: build must still succeed if the API is unreachable (no network at build
  time); service worker must not intercept and cache `/api/` responses (rule test).
- security: no external origins; no eval-like patterns in generated `sw.js`; precache list
  contains only same-origin assets; no secrets or env values in the manifest.
- offline / 375 px: precache covers the app shell and `navigateFallback` serves the four
  routes; 375 px layout unchanged (regression check on F03 structure tests).
- privacy invariants: nothing from `/api/` is persisted to the cache; no analytics or
  third-party requests; no user data in the precache or manifest.

## Risks / Notes
- `vite-plugin-pwa` pulls the Workbox toolchain; install needs network. If the registry or
  Node version blocks it, stop and report rather than hand-rolling a service worker without
  a PM record.
- The generated `sw.js` must be inspected on the built artifact, not on source, because the
  precache list is produced at build time.
- Offline verification is manual in Phase 1 (no browser harness). QA records the manual
  result; PM files an owner action and a backlog note for automated offline coverage in a
  later phase.
- Icons must be generated locally (simple synthetic PNG); never download artwork.
- PM note (DR-10, added at the F04 gate): `apps/web/src/pwa/**` is scanned by the colocated
  `apps/web/src/source-scan.test.ts` (no external origin, no console, no storage, no fixed
  width > 320 px). `apps/web/src/source-scan.test.ts` is **not** in this card's Allowed
  Files: F05's contract needs no exception there (all icon/manifest paths are same-origin and
  the `/api/` denylist is a regex, not a URL). If the build does hit a scan conflict the
  developer stops and reports to PM (card amended first), rather than editing the scan
  out of scope or weakening any assertion.

## Post-gate PM note (F05 gate, ACCEPT)

- The prediction above held: `apps/web/src/source-scan.test.ts` was **not** edited
  (`git diff --stat` empty) and `src/pwa/pwaConfig.ts` passes all 10 scans unchanged, because
  the module imports nothing (no `vite-plugin-pwa` type import). DR-10 rule 1 followed, no PM
  escalation needed. No Allowed-Files change to this card.
- QA adapted three `tests/f03` point-in-time guards that F05 legitimately invalidates
  (built-HTML script split-out for the injected `/registerSW.js`, "F05 artifacts present /
  F06 stub absent" build guard, "`public/icons` + `src/pwa` present, `src/dev` absent"
  package guard). **PM confirms them in writing as scoping-only, no weakening** per DR-10 —
  each replaced by a stricter positive assertion plus a pin, nothing deleted/skipped/lowered,
  `tests/f03` 72/75 → 75/75. Recorded in **DR-11 B** and in
  `features/F05-web-pwa-gate.md` §F03 test adaptations.
- `vite-plugin-pwa ^2.0.0` (resolved 2.0.0, dev-only, already DR-06-allowlisted) is recorded
  in **DR-11 A**, with the dev-only Workbox 7.4.1 tree, the "no direct `workbox-*`
  declaration" rule (REQ-F05-9) and the bump/re-verification rule.
- `AC-F05-11` was accepted as structural PASS with the manual half tracked as owner action
  `OA-03` (DR-07: no browser harness in Phase 1) — the owner must execute it before the
  Phase 1 owner review. Notes from QA are triaged in the gate report; the open ones are
  backlog `B-01-12` (F05 commit + fresh-clone re-check), `B-01-13` (icon generator not
  committed), `B-01-14` (accepted as-is: unanchored runtime `urlPattern`, additive manifest
  `lang`, separate Workbox chunk).
