# Tech Context

## Stack

- pnpm workspace, TypeScript `strict: true`, no `any` unless commented.
- Web: React + Vite + Tailwind, PWA manifest + service worker, TanStack Query, Dexie.
- API: Cloudflare Worker + Hono, D1, zod.
- Tests: Vitest; Playwright for UI smoke/e2e; fake-indexeddb for storage.
- Lint/format: eslint, prettier.
- Calendar: `.ics` (RFC 5545); optional browser Google Calendar sync.
- Storage: IndexedDB via Dexie; Google Drive `appDataFolder` browser-only tokens.
- Auth: Google Sign-In only; session cookie 256-bit token hash.
- M3: llama.cpp server or Ollama on owner VPS bound `127.0.0.1`; Ed25519 JWT gateway.

## Environment

- Owner timezone: `Asia/Jakarta`. Store UTC ISO-8601, display local.
- No paid services for owner. No new dependency without PM decision record.
- Test data synthetic only. No real health data or secrets in repo.
- Commands expected later: `pnpm install --frozen-lockfile`, `pnpm lint`,
  `pnpm typecheck`, `pnpm test`, `pnpm build`, `pnpm test:e2e`.

## Spec Precedence

Roadmap > Review Spec > Build Plan V2 > AI Addendum > Playbook.
