# F02 Gate

- Result: ACCEPT
- Rework loop: 0
- Evidence checked: dev report (`features/F02-api-worker-health-dev-report.md`), QA test
  report (`features/F02-api-worker-health-test-report.md`), commands re-run by QA
  (`pnpm install --frozen-lockfile`, `pnpm lint`, `pnpm typecheck`, `pnpm test`,
  `pnpm format:check`, `pnpm build`, `pnpm --filter @coach/api exec wrangler deploy
  --dry-run`, local `wrangler dev` probe, `node --test tests/f02/*.test.mjs` 38/38,
  `node --test tests/f01/*.test.mjs` 71/71, plus a real `git clone` at `8fd2dcf` for the
  `B-01-02` recheck)
- Open defects: none blocking. 0 blocker, 0 major, 1 minor -> `D-01-F02-1` closed as
  accepted-as-is (see defect triage; no code change). New observations -> backlog `B-01-05`
  (pnpm peer warning).
- Next: F03 — web app shell (Vite + React + Tailwind + router + nav). PM confirms the F03
  card against this gate, then orchestrator delegates F03 to developer.

## Gate Basis

QA verdict: PASS WITH NOTES. No acceptance criterion was weakened and no threshold,
tolerance, guardrail, or test was lowered. Every AC has automated and/or reproduced-command
evidence; the F01 standing check (`B-01-01`) is satisfied: `pnpm typecheck` printed 7
`Done` lines (6 `packages/*` + `apps/api`).

| Criterion | Result | Evidence |
|---|---|---|
| AC-F02-1 | PASS | `GET /api/health` 200, body byte-exact `{"status":"ok","service":"coach-api"}` (37 bytes); live probe `HTTP/1.1 200 OK`, `Content-Length: 37` |
| AC-F02-2 | PASS | `content-type` exactly `application/json; charset=UTF-8` (starter test + live probe header) |
| AC-F02-3 | PASS | `/api/nope`, `/api/health/extra`, `/nope`, `/`, `/api`, `/coach/token`, `/api/me`, `/api/templates`, `/api/strava/callback` all 404, never 5xx; live probe `404 Not Found` |
| AC-F02-4 | PASS (with note D-01-F02-1) | `POST`/`PUT`/`DELETE`/`PATCH`/`OPTIONS /api/health` -> 404; `HEAD` -> 200 by Hono 4.13 default HEAD mapping (see triage) |
| AC-F02-5 | PASS | console recorders on 200 / 404 / POST paths -> zero calls; static no-`console.` scan clean; dev colocated spies pass |
| AC-F02-6 | PASS | `wrangler deploy --dry-run` exit 0: `Total Upload: 63.35 KiB / gzip: 16.08 KiB` ... `env.DB (coach-app-db)      D1 Database` ... `--dry-run: exiting now.` |
| AC-F02-7 | PASS | `wrangler.toml` contract 5/5: name/main/compatibility_date, single `[[d1_databases]]` `DB`/`coach-app-db`/all-zero placeholder id with inline owner-replace comment; no `account_id`, routes, vars, `env.`, observability, logpush, secret, assets, zone, token, password, api_key |
| AC-F02-8 | PASS | `pnpm lint` 0, `pnpm typecheck` 0 (7 `Done` lines), `pnpm test` 0 (`Test Files 10 passed (10)` / `Tests 29 passed (29)`, `\|apps/api\|` 4 files / 23 tests), `pnpm format:check` 0 |
| AC-F02-9 | PASS | route table exactly `['GET /api/health']`; no `any`, no `logger(`, no `console.`, no CORS/auth/assets/`fetch(` in `apps/api/src` non-test source; no body/header reads |
| REQ-F02-1 / 2 | PASS | package/tsconfig/scripts contract 7/7; `index.ts` default-exports the same `app`; `env.ts` `Env = { DB: D1Database }` |
| REQ-F02-3 | PASS | body keys exactly `service`,`status`; no timestamp/env data; query string, hostile headers (`x-coach-secret`, `authorization`, `origin`), and POST bodies never echoed; no CORS header |
| REQ-F02-6 | PASS | throwing-`DB`-getter env and `Proxy` env (`touched=[]`) both still 200 — health route never reads the binding |
| REQ-F02-8 | PASS | root `vitest.config.ts` (unchanged from F01) already registers `apps/api` with `environment: 'node'`; evaluated-config test + root `pnpm test` `\|apps/api\|` lines |
| REQ-F02-9 | PASS | runtime deps exactly `hono`; dev deps exactly `wrangler`, `@cloudflare/workers-types`, `vitest` (DR-06) |
| REQ-F02-10 | PASS | no assets binding, no CORS, no auth, no forbidden routes; all forbidden paths 404 |

Build evidence: still none. Root `pnpm build` exits 0 with no package defining `build`
(F01 gate note 3 stands); real build evidence starts with F03 (`apps/web` `vite build`).
`wrangler deploy --dry-run` is the API bundling evidence for F02.

## Defect Triage

| Id | Severity | Decision |
|---|---|---|
| D-01-F02-1 | minor | ACCEPTED AS-IS — clarified, no code change, no rework. `HEAD /api/health` returns 200 (contract `content-type`, empty body) because Hono 4.13 maps `HEAD` onto the registered `GET` handler. This is standard HTTP (RFC 9110 GET implies HEAD), not an extra route: `app.routes` is only `GET /api/health`; `HEAD /api/nope` -> 404; the body is empty so nothing beyond the header set is exposed, and the health response carries only `status`/`service` (no request, env, or binding data). REQ-F02-4/AC-F02-4 are read as "non-GET application methods (`POST`/`PUT`/`DELETE`/`PATCH`/`OPTIONS`) use Hono's default 404", which is verified. Requiring a hard 404 for `HEAD` would mean adding a custom handler to defeat a framework default and a standard HTTP semantic, and would carry no privacy or safety gain. Recorded in the card as a post-gate clarification and in `backlog.md` as `B-01-04` (closed, accepted-as-is). Not a weakening of AC-F02-4: the tested set (5 methods) is unchanged. |

## Conditions / Follow-ups

1. **Orchestrator commit** of F02 as `phase-01: api worker health [F02]`, including the QA
   test files (`tests/f02/**`) and the F01 test adaptations (`tests/f01/**`) in the same
   commit set so the committed tree matches what QA verified.
2. Post-commit, QA re-runs `node --test tests/f01/*.test.mjs` and
   `node --test tests/f02/*.test.mjs` from a fresh `git clone` at the F02 commit, folded into
   F03 verification (same pattern as the `B-01-02` closure). If that fails, F02 reopens.
3. `B-01-05` (new, observation): pnpm reports unmet peer
   `@cloudflare/workers-utils@0.64.0 -> vitest@^4.1.0 || ^5.0.0`, found 3.2.7 (root vitest
   from F01/DR-06). All F02 checks pass. No bump in Phase 1 (DR-06 pins root tooling; a
   vitest 4/5 bump would change F01 tooling and is out of F02 scope). PM record: DR-08.
4. `B-01-01` standing check remains satisfied (7 `Done` lines at F02); it still needs a later
   card (candidate F07 root-script work) if the owner wants a loud failure.
5. `B-01-03` class repeats as `Ignored build scripts: workerd`; no action (observation only,
   `wrangler dev` and `deploy --dry-run` both work).
6. `wrangler dev`/`deploy` print a Cloudflare telemetry notice (the CLI's own behavior, not
   application logging); owner can silence it with `WRANGLER_SEND_METRICS=false`. No
   `wrangler.toml` observability/logpush config exists.
7. `pnpm test:e2e` still fails at the root (`scripts/test-e2e-placeholder.mjs` arrives in
   F07) — pre-existing F01 root-script placeholder, not an F02 defect.

## F01 Test Adaptation Review (no weakening confirmed)

QA adapted F01-owned tests in `tests/f01/**` for the sanctioned F02 workspace growth. PM
review of the described changes plus the re-run evidence:

- `apps/` boundary now asserts the contracted app dirs (`api`, `web`) instead of "no
  `apps/`" — expected growth, and the set is asserted, not merely relaxed.
- `typecheck` / `test` package and file counts are derived from the workspace instead of
  hard-coded 6, so the assertions still fail when a package is missing or extra; the
  committed F01 suite at `8fd2dcf` (hard-coded counts) also still passes 71/71.
- The `apps/*` vitest probe now removes only its own probe dir instead of the real `apps/`
  tree; the zero-project boundary test hides all project dirs. Same assertion, less
  destructive fixture.
- Lockfile DR-06 allowlist now parses per-importer blocks and allows DR-06 app deps
  (`hono`, `wrangler`, `@cloudflare/workers-types`, `vitest`) **only** in `apps/api`, with
  `packages/*` importers still required to be empty. The dependency guard is stricter in
  scoping, not weaker.

Result: no acceptance criterion, threshold, or guardrail was lowered; the changes are
scoping adaptations for approved Phase 1 workspace growth. Accepted.

## Notes

- F02 acceptance is feature-level only. Phase 01 stays `in_progress`; no `OWNER_APPROVED.md`
  is created here. Owner approval happens at the phase gate.
- Backlog: `B-01-02` CLOSED (real `git clone` at `8fd2dcf`), `B-01-04` opened and closed
  (D-01-F02-1 clarification), `B-01-05` opened (peer warning, observation).
- Decision records added: DR-08 (`hono` 4.x line and the `vitest` peer-warning disposition).
