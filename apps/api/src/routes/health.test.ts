import { afterEach, describe, expect, it, vi } from 'vitest';

import { app } from '../app';

const HEALTH_BODY = '{"status":"ok","service":"coach-api"}';

describe('GET /api/health', () => {
  it('returns 200 with the exact contract body', async () => {
    const res = await app.request('/api/health');

    expect(res.status).toBe(200);
    expect(await res.text()).toBe(HEALTH_BODY);
  });

  it('returns the contract content-type', async () => {
    const res = await app.request('/api/health');

    expect(res.headers.get('content-type')).toBe('application/json; charset=UTF-8');
  });

  it('returns only the status and service fields', async () => {
    const res = await app.request('/api/health');
    const body = (await res.json()) as Record<string, unknown>;

    expect(body).toStrictEqual({ status: 'ok', service: 'coach-api' });
    expect(Object.keys(body).sort()).toStrictEqual(['service', 'status']);
  });

  it('returns the same body for repeated requests', async () => {
    const first = await app.request('/api/health');
    const firstBody = await first.text();
    const second = await app.request('/api/health');
    const secondBody = await second.text();

    expect(firstBody).toBe(secondBody);
    expect(firstBody).toBe(HEALTH_BODY);
  });
});

describe('routing fallthrough', () => {
  it.each([
    ['GET', '/api/nope'],
    ['GET', '/nope'],
    ['GET', '/'],
    ['GET', '/api/health/extra'],
    ['POST', '/api/health'],
    ['PUT', '/api/health'],
    ['DELETE', '/api/health'],
    ['PATCH', '/api/health'],
  ])('%s %s returns 404 and never 5xx', async (method, path) => {
    const res = await app.request(path, { method });

    expect(res.status).toBe(404);
    expect(res.status).toBeLessThan(500);
  });

  it('does not echo a request body back on a non-GET method', async () => {
    const res = await app.request('/api/health', {
      method: 'POST',
      body: 'secret-request-body',
      headers: { 'content-type': 'text/plain' },
    });

    expect(res.status).toBe(404);
    expect(await res.text()).not.toContain('secret-request-body');
  });
});

describe('response privacy', () => {
  it('never echoes request headers and sets no CORS headers', async () => {
    const res = await app.request('http://localhost/api/health', {
      headers: { 'x-coach-secret': 'do-not-echo', origin: 'https://evil.example' },
    });
    const text = await res.text();

    expect(res.status).toBe(200);
    expect(text).toBe(HEALTH_BODY);
    expect(text).not.toContain('do-not-echo');
    expect(res.headers.get('access-control-allow-origin')).toBeNull();
  });
});

describe('request path logging', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('writes nothing to the console on 200 and 404 paths', async () => {
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    await app.request('/api/health');
    await app.request('/api/nope');
    await app.request('/api/health', { method: 'POST' });

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
