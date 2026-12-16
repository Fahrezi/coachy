# F06 — Dev-only "Load demo profile" stub (DR-01)

## Goal
Add the development-only "Load demo profile" control required by DR-01 as a clearly labeled
placeholder: it is visible only in dev builds, writes a single marker to `localStorage`,
shows an honest placeholder message, sends no network requests, and is fully eliminated from
the production build. Real demo data arrives with the Phase 11 generator.

## Spec References
- `docs/reports/decisions.md` DR-01: Phase 1 adds routing and navigation (Home, Plan,
  Reviews, Settings) and a development-only "Load demo profile" stub.
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 Step 1 (DR-01 referenced).
- `COACH_APP_ROADMAP.md` Phase 11 prompt (the real demo generator; not Phase 1).
- `AGENTS.md`: no fake health data committed; mock/stub data must be clearly labeled and
  easy to remove.
- `docs/reports/phase-01/plan.md` §Dev-only demo stub contract.

## Requirements
- REQ-F06-1: `apps/web/src/dev/LoadDemoProfileStub.tsx` default-exports a component that
  renders one button with the exact label `Load demo profile`.
- REQ-F06-2: On click it writes `localStorage.setItem('coach.dev.demoProfileStub', '1')` and
  renders the exact text `Demo profile stub loaded — placeholder only, no training data`.
  A second click is idempotent (same value, same text, no duplicates).
- REQ-F06-3: The component is mounted in `apps/web/src/routes/SettingsPage.tsx` inside an
  `import.meta.env.DEV` guard only. In a production build, the built assets contain neither
  the string `Load demo profile` nor the string `coach.dev.demoProfileStub`.
- REQ-F06-4: If a static import leaks the strings into `dist`, the developer must use the
  dynamic-import form guarded by `import.meta.env.DEV` (for example
  `import.meta.env.DEV ? lazy(() => import('../dev/LoadDemoProfileStub')) : null`) so the
  strings are removed from the production bundle.
- REQ-F06-5: The component performs no fetch/XHR, no `console.*`, and writes nothing to
  `localStorage` other than the single marker key on click. It does not create profile,
  training, health, or plan records and does not read the health API.
- REQ-F06-6: The stub renders below the Settings page placeholder text; the Settings `<h1>`,
  nav, other routes, and the 375 px layout are unchanged. The stub markup is fluid (no fixed
  width above 320 px).
- REQ-F06-7: The stub is removable in two edits: delete the component file and the guarded
  import line in `SettingsPage.tsx`. No other file references it.
- REQ-F06-8: No new dependency; no server or API change.
- REQ-F06-9 (**added at rework 1**, fixes `D-01-F06-1`): `pnpm test` from the repo root passes
  in every normal environment — `NODE_ENV` unset, `development`, `test`, and `production` —
  and the F03 colocated page contract (`apps/web/src/routes/pages.test.tsx`) is
  **env-independent**: it pins the dev-only Settings button explicitly per DEV branch instead
  of relying on the ambient `import.meta.env.DEV`. No product behaviour changes.

## Scope In
- `apps/web/src/dev/LoadDemoProfileStub.tsx` (+ colocated test) and the guarded mount in
  `apps/web/src/routes/SettingsPage.tsx` (+ its test).
- **(rework 1)** `apps/web/src/routes/pages.test.tsx` — the F03 colocated page contract, made
  DEV-aware and env-independent (`REQ-F06-9` / `AC-F06-10`). Test-only; no product change.

## Scope Out
- Any real demo profile data or seeded generator (Phase 11).
- Storage/Dexie writes (Phase 5).
- Wiring the stub to plans, activities, or reviews.
- A production-visible flag, settings toggle, or environment variable.

## Interface Contract
```tsx
// apps/web/src/dev/LoadDemoProfileStub.tsx
export default function LoadDemoProfileStub(): React.ReactElement;
```
- Button label (exact): `Load demo profile`.
- Storage key (exact): `coach.dev.demoProfileStub`, value `'1'`.
- Confirmation text (exact): `Demo profile stub loaded — placeholder only, no training data`.
- Visibility rule: `import.meta.env.DEV` must be `true`.

## Allowed Files
- `apps/web/src/dev/**`
- `apps/web/src/routes/SettingsPage.tsx` (guarded mount only)
- `apps/web/src/routes/SettingsPage.test.tsx` (colocated test for the Settings mount, if added)
- `apps/web/src/source-scan.test.ts` (**PM pre-authorization**, DR-10: scoping only — see the
  note below; the file is listed here so the developer does not have to widen scope mid-build)
- `apps/web/src/routes/pages.test.tsx` (**added at rework 1**, fixes `D-01-F06-1`) — the F03
  colocated page contract. DEV-aware buttons assertion only; see the PM note below.

### PM note — F03 page contract vs. the dev-only stub button (rework 1)

`apps/web/src/routes/pages.test.tsx` asserts, for every route page, "no links, no images, no
tables, no buttons". `REQ-F06-3` / `AC-F06-1` legitimately render one dev-only button on
Settings, so that F03 assertion is a point-in-time scope guard F06 invalidates — and the
file's absence from the round-0 Allowed Files is why `D-01-F06-1` escaped the build. The file
is now in scope for one narrow purpose (full detail in
`features/F06-web-demo-profile-stub-rework-1.md`):

- Stub `DEV` explicitly per case (`vi.stubEnv('DEV', …)` + `vi.unstubAllEnvs()`), so the test
  is independent of the ambient `NODE_ENV` (Vitest resolves `import.meta.env.DEV` from the
  ambient shell at Vite config-resolution time; the root `test.env.NODE_ENV` is applied after
  that).
- Keep the one-`h1`, one-paragraph `/later phase/`, no-link, no-image, no-table contract for
  all five pages in **both** DEV branches.
- Buttons: `0` on `HomePage`, `PlanPage`, `ReviewsPage`, `NotFoundPage` (DEV true and false);
  `0` on `SettingsPage` with DEV false; **exactly 1**, accessible name exactly
  `Load demo profile`, on `SettingsPage` with DEV true.
- No assertion deleted, skipped, focused or lowered; no product file change
  (`SettingsPage.tsx`, `apps/web/src/dev/**` stay as built); no edit to the root
  `vitest.config.ts`; no new dependency.

### PM note — colocated source scan vs. the dev marker (DR-10, added at the F04 gate)

`apps/web/src/source-scan.test.ts` currently asserts that **no** non-test file under
`apps/web/src` touches `localStorage`, while `REQ-F06-2` requires
`localStorage.setItem('coach.dev.demoProfileStub', '1')` in `App`-dev-only code. That is a
deliberate, approved exception, and the file is in Allowed Files so the developer can scope
it — under the standing rule DR-10 (`docs/reports/decisions.md`):

- **Scoping only.** The storage assertion must keep applying to **every** other non-test file
  (including `apps/web/src/pwa/**` and `apps/web/src/api/**`), with exactly
  `./dev/LoadDemoProfileStub.tsx` exempt — and only for `localStorage` (the
  `sessionStorage`/`indexedDB`/`document.cookie` bans stay in force everywhere, in that file
  too).
- **Add a pinning assertion** so the exception cannot drift: the exempt file is the only
  `localStorage` call site in `apps/web/src`, it uses exactly the key
  `coach.dev.demoProfileStub`, and it calls `setItem` only (no `getItem`/`removeItem`/`clear`,
  no other key).
- **No assertion deleted, skipped, or lowered.** If satisfying the feature needs anything
  more than that scoping, stop and report to PM instead of editing further.
- Corollary for AC-F06-5 (production bundle): the exemption is about *source*; the built
  assets must still contain neither `Load demo profile` nor `coach.dev.demoProfileStub`.

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F06-1 | With `DEV` true, the Settings page renders a button labelled `Load demo profile` and no confirmation text before the click | Vitest + jsdom (`MemoryRouter` at `/settings`) |
| AC-F06-2 | Clicking the button sets `localStorage['coach.dev.demoProfileStub']` to `'1'` and shows the exact confirmation text | Vitest click + `localStorage` assertion |
| AC-F06-3 | Clicking twice keeps the value `'1'` and shows the confirmation text once | Vitest |
| AC-F06-4 | With `DEV` false the stub is not rendered (no button, no marker, no confirmation text) | Vitest with `import.meta.env.DEV` stubbed to `false` |
| AC-F06-5 | Production build assets contain neither `Load demo profile` nor `coach.dev.demoProfileStub` | `pnpm build` then assertion over `dist/**` |
| AC-F06-6 | Render + click produce no `console.*` calls and no `fetch` calls | console and fetch spies |
| AC-F06-7 | The Settings page keeps its `<h1>Settings</h1>`, exactly one `h1`, and nav/active state unchanged | Vitest |
| AC-F06-8 | `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` pass from the root | commands |
| AC-F06-9 | Only `LoadDemoProfileStub.tsx` and the guarded import line reference the stub | grep assertion |
| AC-F06-10 (**added at rework 1**, `D-01-F06-1`) | `pnpm test` from the repo root exits 0 with `NODE_ENV` unset, `development`, `test` and `production`; test count does not drop below 197 with nothing skipped/focused/todo. `pages.test.tsx` keeps the F03 contract for all five pages in both DEV branches and pins buttons DEV-aware: 0 on the four non-Settings pages (DEV true and false), 0 on Settings with DEV false, exactly 1 named `Load demo profile` on Settings with DEV true | `env -u NODE_ENV pnpm test`, `NODE_ENV=development pnpm test`, `NODE_ENV=test pnpm test`, `NODE_ENV=production pnpm test`; QA diff review of `apps/web/src/routes/pages.test.tsx` |

## Required Test Coverage
- happy path: dev-mode Settings shows the button; click writes the marker and shows the
  confirmation.
- boundaries: repeated clicks are idempotent; `localStorage` already holding `'1'` still
  behaves the same; marker key/value are exact.
- invalid input: not applicable (no input); confirm the stub never reads or parses storage.
- failure modes: `localStorage.setItem` throwing (quota/privacy mode) must not crash the
  page; the component catches and shows no raw error text.
- security/XSS: no dynamic HTML, no `dangerouslySetInnerHTML`, no user-controlled strings.
- offline / 375 px: no network calls (spies); stub markup adds no fixed widths above 320 px;
  Settings 375 px layout unchanged (regression on F03 structure tests).
- privacy invariants: no training, health, or profile data written; only the single dev
  marker key; nothing sent to any server; no production-build residue.

## Risks / Notes
- Dead-code elimination of the dev-only component is bundler-dependent. Verify on the built
  artifact (`dist/**`), not on source. If a static import keeps the strings, switch to the
  guarded dynamic import described in REQ-F06-4.
- `import.meta.env.DEV` stubbing in Vitest needs care; QA may instead assert the guard
  behavior through the production-build string check (AC-F06-5) plus a `vi.stubEnv`-style
  test.
- Keep the stub obviously temporary: no styling beyond the page's existing Tailwind classes,
  no fake numbers, no health-related fields.
