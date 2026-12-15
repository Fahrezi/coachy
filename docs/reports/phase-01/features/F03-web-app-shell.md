# F03 — Web app baseline: Vite + React + Tailwind + router + nav shell

## Goal
Create `apps/web` as a Vite + React + TypeScript strict + Tailwind PWA shell with a
`react-router-dom` route tree for Home, Plan, Reviews, and Settings plus a not-found page, a
shared `AppShell` with a four-item navigation, honest placeholder page content, and a layout
usable at 375 px. No API calls, no PWA config, no demo stub yet.

## Spec References
- `COACH_APP_BUILD_PLAN_V2.md` "Phase 0: Scaffold" prompt (`apps/web` React + Vite +
  Tailwind).
- `docs/reports/decisions.md` DR-01: routing and navigation for Home, Plan, Reviews,
  Settings.
- `COACH_APP_CLINE_PLAYBOOK.md` Section 7.2 Step 1 (tester: shell routes render, 375 px
  checks live across the UI phases).
- `AGENTS.md`: TypeScript strict, no `any`, format only in UI, free text untrusted.
- `docs/reports/decisions.md` DR-06 (allowlist: `react`, `react-dom`, `vite`,
  `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`, `react-router-dom`,
  `@testing-library/react`, `jsdom`).
- `docs/reports/phase-01/plan.md` §Web contract.

## Requirements
- REQ-F03-1: `apps/web` package `@coach/web` (`private: true`, `type: module`),
  `tsconfig.json` extending `../../tsconfig.base.json` with `jsx: react-jsx`,
  `typecheck` script `tsc --noEmit`, `dev` script `vite`, `build` script `vite build`,
  `preview` script `vite preview`.
- REQ-F03-2: Vite React + TypeScript setup: `index.html` at the package root with
  `<html lang="en">`, a responsive viewport meta (`width=device-width, initial-scale=1`),
  and `<title>Running Coach</title>`; no external `<script>`, `<link>`, font, or CDN URLs.
- REQ-F03-3: Tailwind v4 wired through `@tailwindcss/vite` with `src/index.css` containing
  `@import "tailwindcss";`.
- REQ-F03-4: `apps/web/src/App.tsx` exports `AppRoutes` (route tree, usable inside
  `MemoryRouter`) and default-exports `App` rendering `<BrowserRouter><AppRoutes /></BrowserRouter>`.
- REQ-F03-5: Routes: `/` → `HomePage`, `/plan` → `PlanPage`, `/reviews` → `ReviewsPage`,
  `/settings` → `SettingsPage`, `*` → `NotFoundPage`. Page components live in
  `apps/web/src/routes/{HomePage,PlanPage,ReviewsPage,SettingsPage,NotFoundPage}.tsx` and
  are default-exported.
- REQ-F03-6: `apps/web/src/components/AppShell.tsx` exports `AppShell({ children })`. It
  renders a header with the app name `Running Coach`, a `<nav>` with exactly four
  `<NavLink>`/`<Link>` entries labeled `Home`, `Plan`, `Reviews`, `Settings` to `/`, `/plan`,
  `/reviews`, `/settings`, marks the active link `aria-current="page"`, and wraps the page
  content in `<main>`. The route tree renders pages inside `AppShell` (layout route or
  wrapper).
- REQ-F03-7: Each page renders exactly one `<h1>` (`Home`, `Plan`, `Reviews`, `Settings`,
  `Not found`) and placeholder text stating the feature arrives in a later phase. No fake
  data, no charts, no API calls.
- REQ-F03-8: 375 px usability: fluid layout classes only; no fixed width utility above
  320 px; nav tap targets at least 44 px high (`min-h-11` or `min-h-[44px]` or equivalent
  padding); no content clipped or requiring horizontal scroll at 375 px.
- REQ-F03-9: `apps/web/src/main.tsx` mounts `<App />` into `#root` and imports
  `src/index.css`. No service worker registration (F05), no analytics, no console output.
- REQ-F03-10: Root `vitest.config.ts` gains an `apps/web` project with `environment: 'jsdom'`
  and `@testing-library/react` available; `pnpm test` runs web tests from the root.
- REQ-F03-11: No `fetch` or `XMLHttpRequest` anywhere in `apps/web/src` in this feature;
  no `localStorage` use.

## Scope In
- `apps/web` package, Vite + Tailwind config, entry files, `AppShell`, five route pages,
  colocated tests, root vitest project entry.

## Scope Out
- `/api/health` fetch, dev proxy, zod client (F04).
- PWA manifest, icons, service worker, offline behaviour (F05).
- "Load demo profile" stub (F06).
- TanStack Query, Dexie, or any state library.
- Real content for Plan/Reviews/Settings (Phases 5-9).

## Interface Contract
```tsx
// apps/web/src/App.tsx
export function AppRoutes(): React.ReactElement;   // <Routes> tree, needs a Router above it
export default function App(): React.ReactElement; // <BrowserRouter><AppRoutes /></BrowserRouter>

// apps/web/src/components/AppShell.tsx
export function AppShell(props: { children: React.ReactNode }): React.ReactElement;

// apps/web/src/routes/*.tsx
export default function HomePage(): React.ReactElement;     // same pattern for Plan, Reviews, Settings, NotFound
```
- Route/label map: `/` Home, `/plan` Plan, `/reviews` Reviews, `/settings` Settings,
  `*` Not found.
- Nav link text is exactly `Home`, `Plan`, `Reviews`, `Settings`; active link carries
  `aria-current="page"`.
- Dev port 5173 (Vite default).

## Allowed Files
- `apps/web/package.json`
- `apps/web/tsconfig.json`
- `apps/web/index.html`
- `apps/web/vite.config.ts`
- `apps/web/src/**` (including colocated `*.test.ts` / `*.test.tsx`)
- `apps/web/vitest.config.ts` (only if the root project wiring needs it)
- `vitest.config.ts` (root, project registration only)
- `package.json` (root, script wiring only)
- `pnpm-lock.yaml`

## Acceptance Criteria
| Id | Criterion | Planned test |
|---|---|---|
| AC-F03-1 | Each of `/`, `/plan`, `/reviews`, `/settings` renders its `<h1>` and the nav marks the matching link `aria-current="page"` | Vitest + jsdom: `<MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>` for all four paths |
| AC-F03-2 | An unknown path renders `Not found` and still shows the nav | Vitest `MemoryRouter initialEntries={['/nope']}` |
| AC-F03-3 | Nav has exactly four links with labels and `href`s from the contract | Vitest role/link query (`getAllByRole('link')`) |
| AC-F03-4 | Each page renders exactly one `<h1>` and `<main>` is present | Vitest `getAllByRole('heading', { level: 1 })`, `getByRole('main')` |
| AC-F03-5 | `pnpm build` succeeds and emits `dist/index.html` plus a JS and a CSS asset; the CSS contains Tailwind utility classes used by the shell (e.g. `.flex`) | `pnpm build` + dist asset assertions |
| AC-F03-6 | `index.html`, built HTML, and built CSS contain no external-origin URL (`http://`, `https://`, `//cdn`) | static assertions on source and built artifacts |
| AC-F03-7 | 375 px structure: source uses no fixed width above 320 px and nav links carry ≥ 44 px tap-target classes; documented manual browser check at 375 px | static assertion test + recorded manual check (owner action) |
| AC-F03-8 | No `fetch(`/`XMLHttpRequest`/`localStorage` usage in `apps/web/src` | grep assertion |
| AC-F03-9 | `pnpm lint`, `pnpm typecheck`, `pnpm test` pass from the root | commands |
| AC-F03-10 | Rendered shell produces no `console.*` output | console spy during render |

## Required Test Coverage
- happy path: all four routes render their page and active nav state.
- boundaries: unknown route; trailing-slash or nested path under a known route (must not
  crash; renders either the page or Not found without a 5xx-equivalent error).
- invalid input: not applicable beyond unknown route; no data input in this feature.
- failure modes: no console errors/warnings during render (console spy).
- security/XSS: nav renders static labels only; placeholder text rendered as text; no
  `dangerouslySetInnerHTML` anywhere in `apps/web/src`.
- offline / 375 px: structural 375 px checks per AC-F03-7; documented manual browser check at
  375 px (devtools device toolbar), since a browser harness is not part of Phase 1.
- privacy invariants: no network calls, no storage writes, no third-party origins (AC-F03-6,
  AC-F03-8).

## Risks / Notes
- Tailwind v4 uses the `@tailwindcss/vite` plugin and CSS-first config; do not pull in a
  Tailwind v3 PostCSS setup. If the installed Node or registry prevents Tailwind v4, stop and
  report instead of swapping libraries.
- True 375 px visual verification is manual in Phase 1. QA records the manual result and
  files a note if it cannot be performed; PM tracks it as an owner action and backlog item.
- jsdom does not apply CSS, so spacing/scroll checks are structural plus manual, not
  computed-layout proofs.
- Keep page content honest: no invented numbers, no sample data.
