# Decision Records

## DR-01: Phase 1 includes a minimal app shell

The roadmap puts onboarding in Phase 9, but the import screen (Phase 6) and review screens
(Phase 7) need something to live in. Phase 1 therefore adds routing and navigation
(Home, Plan, Reviews, Settings) and a development-only "Load demo profile" stub.

## DR-02: Review-spec Phase 7D runs after Phase 8

Phase 7D adds the rules R15-R22 and the strength adjustment types to the adjustment
pipeline (`validateAdjustment`, `applyAdjustment`), and that pipeline is built in Phase 8.
Order: 7A, 7B, 7C, then Phase 8, then 7D, then 7E (inside Phase 9).

## DR-03: Phase 7A is split

The enums, zod schemas, and `derivePainLevel` are built in Phase 2 (shared schemas). The
Dexie tables (`runReviews`, `strengthReviews`, `followUps`, `weeklyReviews`, `drafts`)
and their upgrade function are built in Phase 5 (local database).

## DR-04: Owner-gated phase workflow

The playbook fast-track relaxations are overridden by the owner's review gate. Each
roadmap phase is split into feature cards and run through PM -> developer -> QA -> PM gate.
The workflow stops after every phase. The next phase requires
`docs/reports/phase-<NN-1>/OWNER_APPROVED.md` and is triggered explicitly by the owner.

## DR-05: Command Code sub-agent runtime

The workflow runs on Command Code project sub-agents in `.commandcode/agents/`
(`pm`, `developer`, `qa`). The main session is the orchestrator and owns git writes.
Workflow instructions live in `.commandcode/skills/phase-workflow/SKILL.md` and are
triggered by `/phase <N>`.

## DR-06: Phase 1 dependency allowlist

Phase 1 may add only these dependencies (per `AGENTS.md`: no new dependency without a PM
record). Anything else needs a new record before it is installed.

| Scope | Allowed dependencies |
|---|---|
| Root (dev) | `typescript`, `eslint`, `@eslint/js`, `typescript-eslint`, `prettier`, `vitest` (`@vitest/coverage-v8` optional) |
| `apps/api` | `hono` (runtime); `wrangler`, `@cloudflare/workers-types`, `vitest` (dev) |
| `apps/web` | `react`, `react-dom`, `react-router-dom`, `zod` (runtime); `vite`, `@vitejs/plugin-react`, `typescript`, `tailwindcss`, `@tailwindcss/vite`, `vite-plugin-pwa`, `@testing-library/react`, `jsdom`, `vitest` (dev) |
| `packages/*` | none in Phase 1 |

Playwright, TanStack Query, Dexie, and any AI/LLM library are out of scope for Phase 1.
Package tooling (`pnpm` via corepack) is environment setup, not an added dependency.

## DR-07: Phase 1 defaults (PM choices where the spec is silent)

- `deploy:web` targets Cloudflare Pages via `wrangler pages deploy dist` with placeholder
  project name `coach-app-web` (free tier). Owner-only; agents never run deploy scripts.
  Pending owner confirmation at Phase 1 review; no code behavior depends on it.
- `apps/api/wrangler.toml` uses placeholder `database_id`
  `00000000-0000-0000-0000-000000000000`, valid for `wrangler deploy --dry-run` only. Owner
  replaces it when D1 is created (Phase 12).
- `GET /api/health` returns `{"status":"ok","service":"coach-api"}` with no timestamp, so the
  response is deterministic and carries no request or environment data.
- The dev-only "Load demo profile" stub (DR-01) writes only the marker
  `localStorage['coach.dev.demoProfileStub'] = '1'` and shows a placeholder message. It stores
  no profile, plan, or health data; the real data comes from the Phase 11 generator.
- Phase 1 `test:e2e` is a placeholder script that prints a notice and exits 0 (per playbook
  Step 1). Real e2e coverage (Playwright) arrives with the UI phases.
- 375 px and offline verification are structural tests plus a documented manual browser check
  in Phase 1, because no browser harness is installed yet.

