# System Patterns

## Repo Layout (planned)

- `apps/web`: React + Vite + Tailwind PWA; all user logic in browser.
- `apps/api`: Cloudflare Worker (Hono, TypeScript strict, D1).
- `packages/shared`: zod schemas, units, dates, enums, demo generator.
- `packages/fitness`: VDOT, equivalent times, paces, feasibility.
- `packages/planner`: template parser/validator, plan generator, re-baseline.
- `packages/coach-engine`: pure rules R01-R22, readiness, adjustment pipeline.
- `packages/agent`: snapshot builder, prompt, output validator, LLM adapters, evals.
- `packages/storage`: StorageAdapter (Local Dexie, Drive, FileExport).
- `db/migrations`: `users`, `sessions`, `public_templates` only.
- `services/coach-gateway`: M3 owner VPS gateway.
- `templates/`: built-in plan templates.

## Architectural Rules

- Pure packages: no I/O, no `Date.now()`, no unseeded randomness.
- Units: meters, seconds, seconds per km. Format only in UI.
- Validate external input with zod.
- Free text untrusted: truncate, strip control chars, render as text.
- Thresholds in one config object per package.
- Every advice/adjustment carries plain-English why citing numbers.
- One adjustment pipeline for rule and AI sources.
- Data local first (IndexedDB) + user Drive appDataFolder; server account-only.
