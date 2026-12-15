# Database migrations

This directory holds the Cloudflare D1 (SQLite) migrations for the owner's server
(`apps/api`).

## Allowed tables (hard rule)

Training data never reaches the owner's server. Migrations in this directory may only
create, alter, or drop these three tables:

- `users`
- `sessions`
- `public_templates`

Definitions come from `COACH_APP_BUILD_PLAN_V2.md` Section 2 ("What the owner's database
stores (and nothing else)").

Never add tables for activities, heart rate, plans, reviews, advice, profiles, settings,
or any other personal or health data. That data lives only on the user's device.

## Phase 1

Phase 1 contains no SQL migrations. There are no `.sql` files in this directory yet; the
first migration (`users`, `sessions`, `public_templates`) arrives with the account work in a
later phase (roadmap Phase 12 / build plan Phase 5).
