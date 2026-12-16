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

Amended by **DR-09** (F03): the `apps/web` dev allowlist also includes `@types/react`,
`@types/react-dom` (type declarations for `react@19.x`) and `wrangler` (`^4.173.1`, same
range as `apps/api`, for the owner-only `deploy` script). No other additions.

Version/tree records for allowlisted packages: `hono` → DR-08; `vite-plugin-pwa` (listed
above since F01, dev-only) → **DR-11 A** (`^2.0.0`, resolved 2.0.0, Workbox 7.4.1
transitively, no direct `workbox-*` declaration).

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

## DR-09: `apps/web` React type packages and the `deploy:web` wrangler resolution

Raised by the F03 developer report (blocker on AC-F03-9 typecheck; `deploy:web` script
resolution gap). This record amends the DR-06 allowlist for `apps/web` **dev** dependencies
only, and nothing else. Both parts were decided before F03 was gated; F03 stays the current
feature and the rework loop stays 0 (a dependency question, not a failed QA round).

### A. `@types/react` and `@types/react-dom` allowed in `apps/web` (dev only)

Facts: `react@19.3.1` / `react-dom@19.3.1` ship no type declarations; `apps/web` typecheck
fails with 67 `error TS7016`/`TS7026` and DR-06 did not list the type packages. They are
declared *optional* peers of `@testing-library/react`, so pnpm does not install them
automatically.

Decision: add `@types/react` and `@types/react-dom` to the `apps/web` **dev** allowlist.
Nothing else is added — no other `@types/*`, no `typescript` declaration in `apps/web`
(root `tsc` resolution, unchanged since F02), no root or `packages/*` additions, no new
runtime dependency.

- License/cost: both are MIT (DefinitelyTyped). Free/open, no paid service, no account.
  They are compile-time only and erased from the bundle, so the shipped app is unchanged.
- Versions: major 19, matching `react@^19.3.1`. The developer's approved probe ranges are
  `@types/react` `^19.3.4` and `@types/react-dom` `^19.3.0`. If the registry does not serve
  those ranges, the developer uses the latest published 19.x of each and records the exact
  resolved versions and the reason in the dev report. Never a 18.x or 20.x line while
  `react` is 19.x.
- Evidence this is the only missing piece (developer probe in a throwaway copy outside the
  repo, repo untouched): with only those two devDependencies added, all 8 typechecking
  projects print `Done`, `pnpm typecheck` exits 0, and `pnpm lint`, `pnpm format:check`,
  `pnpm test` (14 files, 64 tests) and `pnpm build` still pass. No source change is
  required.
- Explicitly not approved in Phase 1: `@types/node`, `@types/react-router-dom`
  (react-router-dom 7 ships its own types), `@types/jsdom`, `@testing-library/jest-dom`,
  or any other `@types/*` package.

### B. `wrangler` declared in `apps/web` (dev only) so `deploy:web` resolves

Facts: root `deploy:web` is `pnpm --filter @coach/web deploy` and `apps/web` `deploy` is
`wrangler pages deploy dist` (both fixed by `docs/reports/phase-01/plan.md` §Root scripts);
`wrangler` is declared only in `apps/api` (DR-06/DR-08). Under pnpm's isolated
`node_modules` layout, an `apps/web` script only sees its own `node_modules/.bin`, so
`wrangler` would not resolve and `pnpm deploy:web` would fail. Workspace hoisting cannot be
assumed (pnpm's default `publicHoistPattern` covers only eslint/prettier patterns), and
adding `shamefully-hoist` / `publicHoistPattern` to root config would be a broader tooling
change for one owner-only command.

Options considered:
1. **Add `wrangler` to `apps/web` devDependencies at the same pin as `apps/api`**
   (`^4.173.1`, DR-08). Keeps both script texts exactly as the plan fixed them.
2. Re-point the scripts at `apps/api`'s wrangler
   (`pnpm --filter @coach/api exec wrangler pages deploy ../../apps/web/dist`). Changes the
   plan's fixed script text in two places, couples web deploy to the api package path, and
   breaks the root script contract F07 documents and QA checks.
3. Hoist `wrangler` at the root workspace. Widens the allowlist and root tooling for a
   command agents never run.

Decision: option 1. DR-06 amendment: add `wrangler` to the `apps/web` **dev** allowlist,
version `^4.173.1` — the same range as `apps/api`, so pnpm resolves one copy in the store
and `pnpm-lock.yaml` shows a single resolved wrangler version. This is a second declaration
of an already-approved tool, not a new tool: MIT-licensed, already allowed in Phase 1 for
`apps/api`, no paid service, no runtime dependency. `apps/web` `deploy` stays
`wrangler pages deploy dist` and root `deploy:web` stays `pnpm --filter @coach/web deploy`.

Guardrails unchanged: `deploy:web` and `deploy:api` remain owner-only and are never run by
agents; the only wrangler subcommand agents may run is `wrangler deploy --dry-run` (an
`apps/api` command, unchanged). F03 must not run any wrangler command, and
`pnpm install` must not trigger a deploy. If a later card bumps wrangler, it must bump both
packages together.

Owner note (non-blocking, DR-07 pending confirmation, OA-04): `wrangler pages deploy dist`
without `--project-name` may prompt or fail non-interactively, so the owner may need
`--project-name coach-app-web` when actually deploying. The script text is left exactly as
the plan fixed it until the owner confirms the hosting target at the Phase 1 review.

## DR-10: Colocated web source-scan scoping (dev/test-owned guards on feature boundaries)

Raised by the F04 gate (minor `D-01-F04-1`, backlog `B-01-08`). `apps/web/src/source-scan.test.ts`
is a developer-owned, feature-colocated guard that asserts tree-wide invariants over every
non-test file in `apps/web/src` (no `fetch(`/`XMLHttpRequest`/`WebSocket`/`sendBeacon`, no
`localStorage`/`sessionStorage`/`indexedDB`/`document.cookie`, no `console.`, no HTML
injection sink, no external origin, no fixed width > 320 px). It is written at one feature
and scanned tree-wide, so a later feature that deliberately introduces one of those
capabilities (F04's `fetch`-based health client; F06's dev-only `localStorage` marker)
necessarily invalidates the literal assertion. QA's `tests/**` suites have the same
point-in-time property and were handled the same way (`B-01-07` for `tests/f01`, the six
`tests/f03` scope adaptations at F04).

Rule, decided before the F04 gate closed and applying to every later feature:

1. **The card decides.** A feature card whose requirement introduces a capability covered by
   the scan must list `apps/web/src/source-scan.test.ts` in **Allowed Files**, with the exact
   exception spelled out. F04 (`apps/web/src/api/health.ts`, `fetch`) was added to the card
   post-gate; F06 (`apps/web/src/dev/LoadDemoProfileStub.tsx`, `localStorage`) was
   pre-authorized at the F04 gate. If a card does not list it, the developer **stops and
   reports** — editing the scan anyway is the process miss this record prevents.
2. **Scoping only, never weakening.** The exemption is one named file and one named pattern;
   the identical regex keeps applying to every other non-test file, and all other rules in
   the scan (and all other patterns within the exempt file) stay in force.
3. **Every exception carries a new pinning assertion** so the exception cannot drift: the
   exempt capability appears at exactly one call site in `apps/web/src`, in the named file
   only, and does only what the contract allows (F04: single `fetch(` call site, no other
   transport, endpoint literal present; F06: `localStorage.setItem` with the single key
   `coach.dev.demoProfileStub`, no `getItem`/`removeItem`/`clear`, no other key).
4. **No assertion may be deleted, skipped, focused, or given a looser tolerance.** If a
   feature needs more than a scoping exception, that is a PM escalation, not an edit.
5. QA verifies the diff (`git diff` on the scan file) at the feature's gate and reports any
   exception as a minor defect for PM triage, as it did for `D-01-F04-1`.

Reviewer note: the same class of adaptation applies to QA-owned `tests/**` guards, where PM
confirms the adaptation in writing (as at the F02 and F04 gates); QA never weakens an
assertion to make a suite green.

## DR-11: F05 dependency record (`vite-plugin-pwa` 2.x) and confirmation of the F03 test adaptations

Raised at the F05 gate. Two parts: the dependency record written down at QA's request, and the
DR-10 written confirmation for the QA-owned carryover adaptations.

### A. `vite-plugin-pwa ^2.0.0` (dev, `apps/web`) — recorded

The package itself was already in the DR-06 `apps/web` dev allowlist (no new allowlist entry).
This part records the version choice, the transitive tree, and the rules that follow, the same
way DR-08 recorded `hono`.

- **Decision:** `apps/web` devDependency `"vite-plugin-pwa": "^2.0.0"`, resolved **2.0.0**
  (registry `latest`). MIT, free, no account, no paid service. Dev-only: it generates
  `dist/sw.js`, `dist/registerSW.js` and `dist/workbox-*.js` at build time; the shipped
  runtime dependency set is unchanged (`react`, `react-dom`, `react-router-dom`, `zod`).
- **Transitive tree:** `workbox-build` / `workbox-*` **7.4.1**, `@babel/*`, `terser`, `ajv`,
  plus the deprecated `glob@11.1.0` / `node-domexception@1.0.0` notices (dev-only, never
  shipped). Lockfile audit by QA: **0** existing package versions changed; the 8 keys the diff
  appears to remove are re-added at the same version plus the `(terser@5.51.4)` peer suffix;
  the rest of the large diff is pnpm re-sorting.
- **REQ-F05-9 stays in force:** no `workbox-*` package may be declared directly in any
  `package.json` (verified: `grep -rn workbox --include=package.json` → none; `tests/f01`
  DR-06 + DR-09 allowlist guard 71/71). A future need to import a Workbox module directly is a
  new card + PM record, not a follow-on of this one.
- **Bump rule:** any later bump (`vite-plugin-pwa` 3.x or a Workbox major) must re-verify the
  F05 contracts — manifest fields and colors, the two icon entries, the 7-entry precache with
  no `/api/` URL, the `NetworkOnly` rule for `/api/`, `navigateFallback` + `/^\/api\//`
  denylist, `devOptions.enabled: false`, and no SW registration in the dev-served HTML.
  Migrating is allowed only in a card that re-verifies those.
- **Existing warnings, unchanged:** `Ignored build scripts: workerd` (`B-01-03`) and the unmet
  peer `vitest@"^4.1.0 || ^5.0.0": found 3.2.7` (`B-01-05`, now printed for both `apps/api`
  and `apps/web` because both declare `wrangler`). No Phase 1 action (DR-08).
- **Guardrails unchanged:** no wrangler command was run in F05; `deploy:web`/`deploy:api`
  remain owner-only; `apps/web` `deploy` and root `deploy:web` script texts are untouched;
  `pnpm install` must never trigger a deploy.

### B. F03 test adaptations for F05 — PM confirmation in writing (DR-10)

QA adapted three `tests/f03` assertions that the F05 artifacts legitimately invalidate. PM
confirms the adaptation as **scoping-only, no weakening** (same class as `B-01-07` and
`B-01-08`), and QA verified the diff. Summary (detail in `features/F05-web-pwa-gate.md`
§F03 test adaptations):

1. `tests/f03/build.test.mjs` `AC-F03-5`: the single injected
   `<script id="vite-plugin-pwa:register-sw" src="/registerSW.js">` is split out; every other
   script keeps the original `type="module"` + `assets/*.js` assertions. Pin: exactly one
   registration script, same-origin `src`, `dist/registerSW.js` exists.
2. `tests/f03/build.test.mjs` scope guard: now requires the five F05 PWA artifacts to
   **exist**, while the F06 strings (`Load demo profile`, `coach.dev.demoProfileStub`) stay
   forbidden and the app bundle still must not register a SW. Pin: `dist/registerSW.js` calls
   `serviceWorker.register` exactly once, same-origin `/sw.js`, `scope: '/'`, no external
   origin.
3. `tests/f03/package-contract.test.mjs` scope guard: `public/icons` and `src/pwa` must
   exist, F06 `src/dev` stays absent, F04 `src/api` pin unchanged. Pin: `public/icons` is
   exactly `['icon-192.png','icon-512.png']`; `src/pwa` may hold only `pwaConfig.ts` and
   colocated `*.test.ts(x)`.

No assertion was deleted, skipped, focused, or loosened; `tests/f03` is **75/75** (was 72/75)
with no test lost. `tests/f03/source-guards.test.mjs` needed no edit at all (the new
`apps/web/src/pwa/pwaConfig.ts` imports nothing, so its "no PWA/state-library imports" guard
stays as strict as at F03). Separately, the developer did **not** edit
`apps/web/src/source-scan.test.ts` (`git diff --stat` empty) — DR-10 rule 1 was followed
exactly: the card predicted no exception and none was needed.

## DR-12: F06 QA carryover adaptations confirmed; colocated page-contract tests are DEV-aware

Raised at the F06 gate (`D-01-F06-1`, rework 1). Two parts: the DR-10 written confirmation for
the QA-owned adaptations QA made at F06, and the rule that follows from the developer-owned
colocated page contract that the round-0 F06 card forgot to authorize.

### A. F06 QA `tests/f03` / `tests/f04` adaptations — PM confirmation in writing (DR-10)

QA adapted three point-in-time guards that F06 legitimately invalidates (`REQ-F06-1`,
`REQ-F06-2`, `REQ-F06-3`). PM confirms them as **scoping-only, no weakening** (same class as
the F02 adaptation, `B-01-07`, `B-01-08` and DR-11 B):

1. `tests/f03/package-contract.test.mjs` — "`apps/web/src/dev` must not exist" → "`src/dev` and
   `LoadDemoProfileStub.tsx` must exist", plus the directory-content scope regex
   `^LoadDemoProfileStub(?:\.test)?\.tsx$`. Pin: unexpected files under `src/dev` still fail.
2. `tests/f03/source-guards.test.mjs` — the `localStorage` ban skips **only**
   `apps/web/src/dev/LoadDemoProfileStub.tsx`. Pin: single `localStorage` call site, that file
   only, `setItem` only, exact key/value `coach.dev.demoProfileStub` = `'1'`, no bracket
   access, no `getItem`/`removeItem`/`clear`; `sessionStorage`/`indexedDB`/`document.cookie`
   still banned in every file **including** the stub.
3. `tests/f04/source-guards.test.mjs` — the same one-file exemption and the same DR-10 pin.

No assertion was deleted, skipped, focused or loosened; each adaptation added a stricter pin
(`tests/f03` 75 → **76/76**, `tests/f04` 119 → **120/120**); `tests/f05` stayed 89/89; and
`tests/f03/build.test.mjs` needed no change — the F06 strings stay forbidden in `dist`, which
is exactly `REQ-F06-3` / `AC-F06-5`. The developer's own `apps/web/src/source-scan.test.ts`
scoping was pre-authorized in the card (DR-10 rules 1-4 followed) and QA verified the diff.

### B. Colocated page-contract test (`apps/web/src/routes/pages.test.tsx`) — DEV-aware rule

`D-01-F06-1` was caused by a PM card omission: `apps/web/src/routes/pages.test.tsx` (F03)
asserts "no links, no images, no tables, no buttons" for every route page, and the F06 card
did not list it in Allowed Files even though `REQ-F06-3` legitimately puts one dev-only button
on Settings. The developer correctly stopped and reported it (Known Gaps 1) rather than
editing outside scope — the behaviour DR-10 rule 1 asks for.

Rules from F06 on:

1. **Card rule.** A feature card whose requirement makes a route page render anything the F03
   page contract forbids (button, link, image, table, extra paragraph) must list
   `apps/web/src/routes/pages.test.tsx` in **Allowed Files** with the exact, narrow exception.
   F06 round 1 authorizes it for that purpose only
   (`features/F06-web-demo-profile-stub-rework-1.md`).
2. **DEV-aware, never DEV-false-only.** The dev-only branch must stay asserted with the exact
   accessible name (Settings: exactly one button named `Load demo profile` when `DEV` is
   true); the guard must not be narrowed to the production branch, its assertion list, or a
   placeholder-element scope.
3. **Env-independent.** Vitest resolves `import.meta.env.DEV` from the **ambient shell
   `NODE_ENV` at Vite config-resolution time** (the root `test.env: { NODE_ENV: 'test' }` is
   applied after that), so a test that reads `DEV` implicitly is environment-dependent. Tests
   covering a DEV-guarded branch must stub it explicitly (`vi.stubEnv('DEV', …)` +
   `vi.unstubAllEnvs()`), which QA proved env-independent at F06.
4. **No global pin.** The root `vitest.config.ts` must not be edited to force `DEV` — that
   would delete dev-mode coverage of `REQ-F06-3`. A feature needing such a change is a PM
   escalation, not an edit.
5. **Gate check (also `B-01-15`).** From F06 on, every gate requires `pnpm test` from the repo
   root to be run with `NODE_ENV` unset **and** with `NODE_ENV=production`; a red run in
   either is a real defect, not an environment quirk.

**Addendum (F06 ACCEPT gate, rework loop 1):** the standing check is widened to the
**four-environment matrix** — `NODE_ENV` unset, `development`, `test` and `production` — since
rework 1 proved all four are meaningful (`202/202` each) and QA added
`tests/f06/node-env-invariance.test.mjs` as the machine guard for the page-contract
invariance. Rule 2 was exercised exactly as written in rework 1: the `DEV=true` Settings branch
keeps the exact accessible name `Load demo profile` (one button) and the `DEV=false` branch
keeps zero buttons, so the guard was made DEV-aware, never DEV-false-only.

## DR-13: F07 QA adaptation confirmed (DR-10); the `.env` rule for docs; real e2e starts in Phase 9

Raised at the F07 gate (QA verdict PASS WITH NOTES, 0 blocker, 0 major, 0 minor). Three
rulings; no requirement, acceptance criterion or threshold was changed.

### A. `tests/f01/scope-boundary.test.mjs` — PM confirmation in writing (DR-10)

F01 asserted "no `scripts/` directory exists yet" (`scripts/ belongs to F07`); the file's own
header names F07 as the feature that retires it. QA replaced the assertion with **positive
pinning** (verified by PM reading the file, not just the report):

- `scripts/` must exist;
- `scripts/` must contain exactly one entry — regular file `test-e2e-placeholder.mjs`
  (`assert.deepStrictEqual` on `{name, isFile}`, so any extra or nested entry fails);
- a recursive listing must contain no `*.test.*` / `*.spec.*` file (no fake e2e coverage);
- no other F01 assertion changed.

Classified **scoping-only, no weakening** (same class as the F02 adaptation, `B-01-07`,
`B-01-08`, DR-11 B, DR-12 A) — the guard is narrower than before, not looser. `tests/f01`
**71/71** in the working tree and 71/71 from the fresh clone at `a663a76`. The developer did
not edit `tests/**` (DR-10 rule 1 followed; disclosed as dev report Known Gaps 1).

### B. `.env` mentions in documentation — ruling for AC-F07-7 and later doc cards

The F07 card's AC-F07-7 forbids "`.env` references" while REQ-F07-3 requires stating that no
secrets or `.env` files are needed in Phase 1. Ruling: the AC bans `.env` **instructions,
assignments, and files**, not the required negative prerequisite sentence. A README or doc
card may therefore say that no `.env`/secrets are needed, provided that:

1. every `.env` mention is negated ("not needed", "do not commit") and appears only in the
   prerequisite/security context;
2. there is no instruction to create, read, edit or commit `.env`/`.env.*`/`.dev.vars`;
3. there is no env-var assignment sample, token placeholder or `.env.example` file;
4. QA keeps the strictness it used at F07: only negated `.env` lines are allowed, everything
   else fails.

### C. "Which later phase adds real e2e" = **Phase 9** — confirmed

The F07 card required the placeholder notice to name the later phase without fixing a number.
`COACH_APP_CLINE_PLAYBOOK.md` Step 7 (roadmap Phase 9) requires Playwright end-to-end tests and
`COACH_APP_BUILD_PLAN_V2.md` Phase 9 says "add Playwright smoke tests"; Phase 11 reuses the
demo generator inside Playwright tests. Phase 9 is therefore the first phase that installs
real browser e2e, which is what the F07 script and README say. No change; the README and the
script are updated by the Phase 9 card that installs Playwright.

