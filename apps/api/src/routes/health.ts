import { Hono } from 'hono';

import type { Env } from '../env';

/** Path of the only route this Worker serves in Phase 1. */
export const HEALTH_PATH = '/api/health';

/** Contract body: fixed fields, no timestamp and no request or environment data. */
const HEALTH_BODY = JSON.stringify({ status: 'ok', service: 'coach-api' });

/**
 * Health route. Sets the contract `content-type` explicitly (Hono's `c.json()`
 * omits the charset parameter) and never reads the `DB` binding.
 */
export const healthRoutes = new Hono<{ Bindings: Env }>();

healthRoutes.get(HEALTH_PATH, (c) =>
  c.body(HEALTH_BODY, 200, { 'content-type': 'application/json; charset=UTF-8' }),
);
