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

## DR-08: Phase 1 API worker dependency versions and the vitest peer warning

`hono` is a DR-06 allowlisted dependency without a pinned major. Developer selected
`hono@^4.13.27` (resolved 4.13.27, the maintained `latest-4` line) instead of the
five-day-old `5.0.3` major. PM record: accepted for Phase 1 — the 4.x line is the mature,
documented line for Workers, and the F02 contract (exact body bytes, explicit
`content-type`, route table `['GET /api/health']`, default 404 for unmatched methods) is
verified by tests. Migrating to Hono 5 is allowed only in a later card that re-verifies
those contracts.

`@cloudflare/workers-types` is pinned to `5.20261208.1` (the version `wrangler@4.173.1`
depends on) and `wrangler` to `4.173.1`. `vitest` stays at the root F01 version
(`^3.2.7`); `apps/api` declares no separate vitest version.

Known non-fatal side effect: pnpm reports
`@cloudflare/workers-utils@0.64.0 ── ✕ unmet peer vitest@"^4.1.0 || ^5.0.0": found 3.2.7`.
PM record: accepted as an observation only (backlog `B-01-05`). No Phase 1 action — bumping
`vitest` to 4/5 would change F01 root tooling fixed by DR-06 and would require re-verifying
all F01/F02 tests, with no functional gain (`lint`, `typecheck`, `test`, `format:check`,
`wrangler deploy --dry-run`, and a local `wrangler dev` probe all pass). Re-evaluate in a
later phase if a real peer conflict or vitest feature need appears.

`pnpm install` also prints `Ignored build scripts: workerd` (same class as `B-01-03`).
No build-script approval in Phase 1; both wrangler commands work with the binary resolved
from optional dependencies.

