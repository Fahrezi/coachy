/**
 * Cloudflare Worker bindings for `@coach/api`.
 *
 * `DB` is the D1 database declared in `wrangler.toml`. It is typed here for
 * later phases; `GET /api/health` must never touch it.
 */
export type Env = {
  DB: D1Database;
};
