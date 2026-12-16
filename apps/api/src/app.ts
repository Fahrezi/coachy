import { Hono } from 'hono';

import type { Env } from './env';
import { healthRoutes } from './routes/health';

/**
 * Worker application. Mounts only the health route; unmatched paths and
 * non-GET methods fall through to Hono's default 404.
 */
export const app: Hono<{ Bindings: Env }> = new Hono<{ Bindings: Env }>();

app.route('/', healthRoutes);
