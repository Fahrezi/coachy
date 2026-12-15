import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { after, before, describe, test } from 'node:test';
import { loadAppModule, loadIndexModule } from './helpers.mjs';

const EXPECTED_BODY = '{"status":"ok","service":"coach-api"}';
const EXPECTED_CONTENT_TYPE = 'application/json; charset=UTF-8';

describe('F02 GET /api/health acceptance', () => {
  let app;
  let indexModule;

  before(async () => {
    const appModule = await loadAppModule();
    app = appModule.app;
    indexModule = await loadIndexModule();
  });

  test('AC-F02-1: GET /api/health returns 200 with byte-exact contract body', async () => {
    assert.ok(app, 'app.ts must export `app`');
    const res = await app.request('/api/health');
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.equal(text, EXPECTED_BODY);
    assert.equal(Buffer.byteLength(text, 'utf8'), 37);
    assert.deepEqual(JSON.parse(text), { status: 'ok', service: 'coach-api' });
  });

  test('AC-F02-2: content-type is exactly application/json; charset=UTF-8', async () => {
    const res = await app.request('/api/health');
    const contentType = res.headers.get('content-type');
    assert.ok(contentType, 'content-type header must be present');
    assert.ok(contentType.startsWith('application/json'));
    assert.equal(contentType, EXPECTED_CONTENT_TYPE);
  });

  test('boundaries: body has only status and service, no timestamp/extra fields', async () => {
    const res = await app.request('/api/health');
    const parsed = await res.json();
    assert.deepEqual(Object.keys(parsed).sort(), ['service', 'status']);
    assert.equal(parsed.status, 'ok');
    assert.equal(parsed.service, 'coach-api');
    assert.equal('timestamp' in parsed, false);
  });

  test('boundaries: repeated requests return identical status, header, and body', async () => {
    const first = await app.request('/api/health');
    const firstBody = await first.text();
    const firstType = first.headers.get('content-type');
    for (let i = 0; i < 5; i += 1) {
      const next = await app.request('/api/health');
      assert.equal(next.status, 200);
      assert.equal(await next.text(), firstBody);
      assert.equal(next.headers.get('content-type'), firstType);
    }
  });

  test('privacy: no CORS header, no request header echo, no body echo', async () => {
    const res = await app.request('/api/health', {
      headers: {
        'x-coach-secret': 'super-secret-token',
        authorization: 'Bearer secret',
        origin: 'https://evil.example',
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
    assert.equal(res.headers.get('access-control-allow-methods'), null);
    assert.equal(res.headers.get('access-control-allow-headers'), null);
    const text = await res.text();
    assert.equal(text, EXPECTED_BODY);
    for (const forbidden of ['super-secret-token', 'Bearer secret', 'evil.example', 'DB']) {
      assert.equal(text.includes(forbidden), false, `response must not contain "${forbidden}"`);
    }
  });

  test('AC-F02-3: unknown paths return 404 and never 5xx', async () => {
    for (const requestPath of [
      '/api/nope',
      '/api/health/extra',
      '/nope',
      '/',
      '/api',
      '/api/health/../nope',
      '/coach/token',
      '/api/me',
      '/api/templates',
      '/api/strava/callback',
    ]) {
      const res = await app.request(requestPath);
      assert.equal(res.status, 404, `GET ${requestPath} must be 404`);
      assert.ok(res.status < 500, `GET ${requestPath} must not be 5xx`);
    }
  });

  test('boundaries: query string and case variations do not change or leak into the body', async () => {
    const res = await app.request(
      '/api/health?token=secret-value&note=%3Cscript%3Ealert(1)%3C%2Fscript%3E',
    );
    assert.equal(res.status, 200);
    assert.equal(await res.text(), EXPECTED_BODY);
    assert.equal((await app.request('/API/HEALTH')).status, 404);
    assert.equal((await app.request('/api/health/')).status, 404);
  });

  test('security: oversized POST body is rejected with 404 and never echoed', async () => {
    const chunk = 'A'.repeat(1024);
    const oversized = `${chunk.repeat(256)}<script>alert(1)</script>`;
    const res = await app.request('/api/health', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: oversized,
    });
    assert.equal(res.status, 404);
    const text = await res.text();
    assert.equal(text.includes(chunk), false);
    assert.equal(text.includes('<script>'), false);
  });

  test('AC-F02-4: non-GET methods on /api/health return 404 (not 2xx/5xx)', async () => {
    for (const method of ['POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS']) {
      const res = await app.request('/api/health', { method });
      assert.equal(res.status, 404, `${method} /api/health must be 404`);
    }
  });

  test('security: POST script payload is never echoed back', async () => {
    const payload = JSON.stringify({ note: '<script>alert("xss")</script>' });
    const res = await app.request('/api/health', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: payload,
    });
    assert.equal(res.status, 404);
    const text = await res.text();
    assert.equal(text.includes('<script>'), false);
    assert.equal(text.includes('alert'), false);
  });

  test('AC-F02-5: request paths produce zero console calls', async () => {
    const methods = ['log', 'info', 'warn', 'error', 'debug'];
    const originals = new Map();
    const calls = [];
    for (const method of methods) {
      originals.set(method, globalThis.console[method]);
      globalThis.console[method] = (...args) => {
        calls.push({ method, args });
      };
    }
    try {
      await app.request('/api/health');
      await app.request('/api/nope');
      await app.request('/api/health', { method: 'POST', body: '{"x":1}' });
      await app.request('/api/health', { method: 'POST', body: '<script>alert(1)</script>' });
    } finally {
      for (const method of methods) {
        globalThis.console[method] = originals.get(method);
      }
    }
    assert.deepEqual(calls, []);
  });

  test('REQ-F02-6: health route never touches the DB binding', async () => {
    let dbAccessed = false;
    const env = {};
    Object.defineProperty(env, 'DB', {
      enumerable: true,
      get() {
        dbAccessed = true;
        throw new Error('DB binding must not be read by GET /api/health');
      },
    });
    const res = await app.request('/api/health', undefined, env);
    assert.equal(res.status, 200);
    assert.equal(await res.text(), EXPECTED_BODY);
    assert.equal(dbAccessed, false, 'health handler accessed env.DB');
  });

  test('REQ-F02-6: any Env property access is absent during health request', async () => {
    const touched = [];
    const env = new Proxy(
      {},
      {
        get(target, prop) {
          touched.push(String(prop));
          return undefined;
        },
        has(target, prop) {
          touched.push(`has:${String(prop)}`);
          return false;
        },
      },
    );
    const res = await app.request('/api/health', undefined, env);
    assert.equal(res.status, 200);
    assert.deepEqual(touched, [], `env was accessed: ${touched.join(', ')}`);
  });

  test('AC-F02-9 / REQ-F02-4: registered route table is exactly GET /api/health', async () => {
    assert.ok(Array.isArray(app.routes), 'Hono app must expose a routes table');
    const routes = app.routes.map((route) => ({ method: route.method, path: route.path }));
    assert.deepEqual(routes, [{ method: 'GET', path: '/api/health' }]);
  });

  test('REQ-F02-10: no forbidden routes exist in the route table', async () => {
    const paths = app.routes.map((route) => route.path);
    for (const forbidden of [
      '/api/me',
      '/api/templates',
      '/api/strava',
      '/coach/token',
      '/assets',
    ]) {
      assert.equal(
        paths.some((p) => p === forbidden || p.startsWith(`${forbidden}/`)),
        false,
        `forbidden route ${forbidden} is registered`,
      );
    }
    assert.equal(
      app.routes.every((route) => route.method === 'GET'),
      true,
    );
  });

  test('REQ-F02-2: index.ts default-exports the app', async () => {
    assert.ok(indexModule.default, 'index.ts must have a default export');
    assert.equal(indexModule.default, app);
    const res = await indexModule.default.request('/api/health');
    assert.equal(res.status, 200);
    assert.equal(await res.text(), EXPECTED_BODY);
  });
});

after(() => {
  // No timers/handles opened by these tests.
});
