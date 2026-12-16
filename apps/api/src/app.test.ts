import { describe, expect, it } from 'vitest';

import { app } from './app';
import type { Env } from './env';
import worker from './index';

describe('app route table', () => {
  it('registers only GET /api/health', () => {
    expect(app.routes.map((route) => `${route.method} ${route.path}`)).toStrictEqual([
      'GET /api/health',
    ]);
  });

  it('default-exports the app from index.ts', async () => {
    expect(worker).toBe(app);

    const res = await worker.request('/api/health');
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"status":"ok","service":"coach-api"}');
  });

  it('answers /api/health without reading the DB binding', async () => {
    // A getter that throws proves the health route never touches `env.DB`.
    const throwingEnv = Object.defineProperty({}, 'DB', {
      get() {
        throw new Error('/api/health must not read the DB binding');
      },
    }) as unknown as Env;

    const res = await app.request('/api/health', undefined, throwingEnv);

    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"status":"ok","service":"coach-api"}');
  });
});
