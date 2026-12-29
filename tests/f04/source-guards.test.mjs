/**
 * F04 — Static source guards (REQ-F04-4, REQ-F04-8, AGENTS.md invariants).
 *
 *   - no `console.*` in the health client or Home page
 *   - no explicit `any`, no `@ts-ignore`/`eslint-disable`
 *   - no HTML injection sink (`dangerouslySetInnerHTML`, `innerHTML`, `eval`)
 *   - exactly one network call site in the whole web app: `fetch` in
 *     `apps/web/src/api/health.ts`, relative `/api/health`
 *   - zod is imported only by the health client
 *   - no storage, no other network API, no external origin in production source
 *   - the 5 s timeout uses AbortController + a cleared timer (not AbortSignal.timeout)
 *
 * Run: node --test tests/f04/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { readText, relativeToRepo, sourceFiles, stripComments, webSrcDir } from './helpers.mjs';

const HEALTH_CLIENT = path.join(webSrcDir, 'api/health.ts');
const HOME_PAGE = path.join(webSrcDir, 'routes/HomePage.tsx');

/**
 * QA adaptation (F06 verification, DR-10): REQ-F06-2 requires
 * `localStorage.setItem('coach.dev.demoProfileStub', '1')` in the dev-only
 * demo stub. The storage ban below is skipped for exactly that one file and
 * ONLY for `localStorage`; `sessionStorage`, `indexedDB` and `document.cookie`
 * stay banned there and everywhere else. The dedicated DR-10 test below pins
 * the single exception (one file, one key, `setItem` only).
 */
const ALLOWED_LOCAL_STORAGE_SITE = 'apps/web/src/dev/LoadDemoProfileStub.tsx';

const production = sourceFiles().map((file) => {
  const raw = readText(file);
  return { file, relative: relativeToRepo(file), raw, text: stripComments(raw) };
});

const newFiles = production.filter(
  (source) =>
    source.relative === 'apps/web/src/api/health.ts' ||
    source.relative.startsWith('apps/web/src/api/') ||
    source.relative === 'apps/web/src/routes/HomePage.tsx',
);

function find(relative) {
  const found = production.find((source) => source.relative === relative);
  assert.ok(found, `${relative} must exist`);
  return found;
}

describe('F04 required files', () => {
  it('the health client and the Home page exist at the contract paths', () => {
    assert.equal(existsSync(HEALTH_CLIENT), true, 'apps/web/src/api/health.ts must exist');
    assert.equal(existsSync(HOME_PAGE), true, 'apps/web/src/routes/HomePage.tsx must exist');
  });

  it('there is production source to scan', () => {
    assert.ok(production.length > 0, 'expected production source files under apps/web/src');
  });
});

describe('REQ-F04-4 no console output in the health client or Home page', () => {
  it('no console.* anywhere in apps/web/src production source', () => {
    for (const source of production) {
      assert.equal(/console\./.test(source.text), false, `console.* found in ${source.relative}`);
    }
  });

  it('the health client and Home page never reference the response body in a log call', () => {
    for (const source of newFiles) {
      for (const pattern of [/process\.stdout/, /process\.stderr/, /\bdebugger\b/]) {
        assert.equal(pattern.test(source.text), false, `${pattern} found in ${source.relative}`);
      }
    }
  });
});

describe('security: no HTML injection sink and no type escape hatches', () => {
  it('no dangerouslySetInnerHTML, innerHTML, outerHTML, eval, new Function or document.write', () => {
    const patterns = [
      /\bdangerouslySetInnerHTML\b/,
      /\.innerHTML\b/,
      /\.outerHTML\b/,
      /\bdocument\.write\s*\(/,
      /\binsertAdjacentHTML\b/,
      /(^|[^.\w])eval\s*\(/,
      /\bnew\s+Function\s*\(/,
    ];
    for (const source of production) {
      for (const pattern of patterns) {
        assert.equal(pattern.test(source.text), false, `${pattern} found in ${source.relative}`);
      }
    }
  });

  it('AGENTS.md: no explicit any in production source', () => {
    const patterns = [/:\s*any\b/, /\bas\s+any\b/, /<any>/, /\bany\[\]/];
    for (const source of production) {
      for (const pattern of patterns) {
        assert.equal(pattern.test(source.text), false, `\`any\` usage in ${source.relative}`);
      }
    }
  });

  it('no @ts-ignore, @ts-expect-error or eslint-disable in the F04 files', () => {
    for (const source of newFiles) {
      for (const pattern of [/@ts-ignore/, /@ts-expect-error/, /eslint-disable/]) {
        assert.equal(pattern.test(source.raw), false, `${pattern} in ${source.relative}`);
      }
    }
  });
});

describe('REQ-F04-1/REQ-F04-8 one same-origin endpoint only', () => {
  it('fetch() is called from exactly one place: apps/web/src/api/health.ts', () => {
    const fetchSites = production.filter((source) => /(^|[^.\w])fetch\s*\(/.test(source.text));
    assert.deepEqual(
      fetchSites.map((source) => source.relative),
      ['apps/web/src/api/health.ts'],
      'the health client must be the single fetch call site in the web app',
    );
    const calls = find('apps/web/src/api/health.ts').text.match(/(^|[^.\w])fetch\s*\(/g) ?? [];
    assert.equal(calls.length, 1, `expected exactly one fetch() call, found ${calls.length}`);
  });

  it('the health probe does not call fetch directly and imports the health client', () => {
    const probe = find('apps/web/src/components/HealthProbe.tsx');
    assert.equal(
      /(^|[^.\w])fetch\s*\(/.test(probe.text),
      false,
      'HealthProbe must call fetchHealth, not fetch',
    );
    assert.match(
      probe.text,
      /from\s+['"][^'"]*api\/health['"]/,
      'HealthProbe must import the health client module',
    );
    assert.match(probe.text, /fetchHealth/, 'HealthProbe must use fetchHealth');
    const home = find('apps/web/src/routes/HomePage.tsx');
    assert.equal(
      /fetchHealth|HealthStatus/.test(home.text),
      false,
      'the health probe moved off HomePage to Settings',
    );
  });

  it('exports HEALTH_ENDPOINT as the relative /api/health path', () => {
    const client = find('apps/web/src/api/health.ts').text;
    assert.match(
      client,
      /HEALTH_ENDPOINT\s*(?::\s*string\s*)?=\s*['"]\/api\/health['"]/,
      "HEALTH_ENDPOINT must be assigned the literal '/api/health'",
    );
  });

  it("the '/api/health' endpoint literal appears only in the health client", () => {
    const offenders = production
      .filter((source) => /['"]\/api\/health['"]/.test(source.text))
      .map((source) => source.relative);
    assert.deepEqual(offenders, ['apps/web/src/api/health.ts']);
  });

  it('no other endpoint, absolute URL or external origin in production source', () => {
    for (const source of production) {
      assert.equal(
        /https?:\/\//i.test(source.raw),
        false,
        `external-origin URL in ${source.relative}`,
      );
      assert.equal(
        /\bfetch\s*\(\s*['"`](?:\.\.?\/|\/\/|https?:)/i.test(source.text),
        false,
        `unexpected fetch target in ${source.relative}`,
      );
    }
  });

  it('no other network or storage API in production source', () => {
    const forbidden = [
      { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
      { name: 'localStorage', pattern: /\blocalStorage\b/ },
      { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
      { name: 'indexedDB', pattern: /\bindexedDB\b/ },
      { name: 'sendBeacon', pattern: /\bsendBeacon\b/ },
      { name: 'WebSocket', pattern: /\bWebSocket\b/ },
      { name: 'EventSource', pattern: /\bEventSource\b/ },
      { name: 'document.cookie', pattern: /document\.cookie/ },
    ];
    for (const source of production) {
      for (const rule of forbidden) {
        if (rule.name === 'localStorage' && source.relative === ALLOWED_LOCAL_STORAGE_SITE) {
          continue;
        }
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative}`,
        );
      }
    }
    // Non-localStorage storage APIs remain banned in the exempt file too.
    const stub = production.find((source) => source.relative === ALLOWED_LOCAL_STORAGE_SITE);
    assert.ok(stub, `${ALLOWED_LOCAL_STORAGE_SITE} must exist`);
    for (const rule of [
      { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
      { name: 'indexedDB', pattern: /\bindexedDB\b/ },
      { name: 'document.cookie', pattern: /document\.cookie/ },
    ]) {
      assert.equal(rule.pattern.test(stub.text), false, `${rule.name} found in ${stub.relative}`);
    }
  });

  it('F06 DR-10 scoping: localStorage is pinned to the dev stub and setItem-only', () => {
    const localStorageSites = production
      .filter((source) => /\blocalStorage\b/.test(source.text))
      .map((source) => source.relative);
    assert.deepEqual(
      localStorageSites,
      [ALLOWED_LOCAL_STORAGE_SITE],
      'localStorage may appear only in the dev-only demo stub',
    );

    const stub = production.find((source) => source.relative === ALLOWED_LOCAL_STORAGE_SITE);
    assert.ok(stub, `${ALLOWED_LOCAL_STORAGE_SITE} must exist`);
    const methods = [...stub.text.matchAll(/localStorage\s*\.\s*([A-Za-z_$][\w$]*)/g)].map(
      (match) => match[1],
    );
    assert.deepEqual(methods, ['setItem'], 'the stub may call localStorage.setItem only');
    assert.match(
      stub.text,
      /localStorage\.setItem\(\s*'coach\.dev\.demoProfileStub'\s*,\s*'1'\s*\)/,
      'the stub must write the exact marker key and value "1"',
    );
    assert.equal(
      /localStorage\s*\[/.test(stub.text),
      false,
      'no bracket-style localStorage access is allowed',
    );
  });

  it('zod is imported only by the health client and the two import schemas', () => {
    // QA re-pin (AGENTS.md zod-validation rule, DR-14, DR-74 §A item 5, DR-76
    // item 2): Phase 06 validates external file bytes and manual drafts with
    // `zod` in exactly two import modules. The pre-Phase-06 "api/** only"
    // membership check becomes an exact importer set — stricter, because any
    // new zod site now fails and needs a reviewed re-pin.
    // QA re-pin (DR-89 A, exact/additive): Phase 07 F01 requires a web-local zod
    // schema for the untrusted `drafts` rows (REQ-F01-3, DR-86), so
    // `apps/web/src/reviews/draft.ts` joins the set. The comparison below stays an
    // exact `deepEqual` on the sorted set, so the pin is stricter, not wider.
    const zodAllowlist = [
      'apps/web/src/api/health.ts',
      'apps/web/src/import/parse/schema.ts',
      'apps/web/src/import/types.ts',
      'apps/web/src/reviews/draft.ts',
    ];
    const zodImporters = production
      .filter((source) => /from\s+['"]zod['"]/.test(source.text))
      .map((source) => source.relative)
      .sort();
    assert.ok(zodImporters.length >= 1, 'the health client must import zod');
    assert.equal(
      zodImporters.includes('apps/web/src/api/health.ts'),
      true,
      'the health client must keep importing zod',
    );
    for (const importer of zodImporters) {
      assert.ok(
        zodAllowlist.includes(importer),
        `zod is imported by ${importer}, outside the pinned DR-74 allowlist`,
      );
    }
    assert.deepEqual(
      zodImporters,
      [...zodAllowlist].sort(),
      `zod importers must be exactly the pinned set, got ${zodImporters.join(', ')}`,
    );
  });

  it('no placeholder workspace packages, query library or Dexie imported by the web app', () => {
    for (const source of production) {
      for (const rule of [
        { name: '@tanstack', pattern: /@tanstack\// },
        { name: 'dexie', pattern: /from\s+['"]dexie['"]/ },
        { name: 'PWA plugin', pattern: /vite-plugin-pwa|virtual:pwa-register/i },
      ]) {
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative} (out of scope)`,
        );
      }
    }

    // QA re-pin (DR-74 §A item 3, DR-76 item 2): the pre-Phase-06 rule was
    // "no `@coach/*` import in web source". DR-74 sanctions exactly the two
    // workspace packages `@coach/shared` (types/schema) and `@coach/storage`
    // (adapter); the placeholder packages (fitness, planner, coach-engine,
    // agent, api) stay forbidden. The permitted specifiers are pinned exactly,
    // which is stricter than a blanket pattern. This is also the guard that
    // covers `apps/web/src/import/match.ts`'s type-only `@coach/shared` import.
    // Phase 09 F02 QA re-pin (DR-108 A / DR-111 C, exact additive): F02
    // delivers onboarding + Fitness and legitimately imports the sanctioned
    // `@coach/fitness` and `@coach/planner` workspace links; every other
    // `@coach/*` package stays forbidden and the imported set is still pinned
    // exactly below.
    // Phase 09 F03 QA re-pin (DR-108 A / DR-111 C, exact additive): F03 delivers
    // the engine integration and legitimately imports the sanctioned
    // `@coach/coach-engine` workspace link; every other `@coach/*` package stays
    // forbidden and the imported set is still pinned exactly below.
    const SANCTIONED_WORKSPACE_IMPORTS = [
      '@coach/coach-engine',
      '@coach/fitness',
      '@coach/planner',
      '@coach/shared',
      '@coach/storage',
    ];
    const workspaceImports = new Set();
    for (const source of production) {
      for (const match of source.text.matchAll(/from\s+['"](@coach\/[^'"]+)['"]/g)) {
        workspaceImports.add(match[1]);
        assert.ok(
          SANCTIONED_WORKSPACE_IMPORTS.includes(match[1]),
          `${match[1]} imported by ${source.relative} is outside the DR-74/DR-108 workspace links`,
        );
      }
    }
    // Bite control: all five sanctioned packages are really imported by web source.
    assert.deepEqual(
      [...workspaceImports].sort(),
      SANCTIONED_WORKSPACE_IMPORTS,
      `expected exactly the five sanctioned workspace imports, got ${[...workspaceImports].sort().join(', ')}`,
    );
  });
});

describe('REQ-F04-3 the timeout is an AbortController plus a cleared timer', () => {
  const client = find('apps/web/src/api/health.ts').text;

  it('exports HEALTH_TIMEOUT_MS = 5000', () => {
    assert.match(
      client,
      /HEALTH_TIMEOUT_MS\s*(?::\s*number\s*)?=\s*5000\b/,
      'HEALTH_TIMEOUT_MS must be the named exported constant 5000',
    );
  });

  it('uses AbortController with a timer that is cleared, not AbortSignal.timeout', () => {
    assert.match(client, /new\s+AbortController\s*\(/, 'the timeout needs an AbortController');
    assert.match(client, /clearTimeout\s*\(/, 'the timeout timer must be cleared');
    assert.match(client, /setTimeout\s*\(/, 'the timeout must use a timer');
    assert.equal(
      /AbortSignal\.timeout/.test(client),
      false,
      'AbortSignal.timeout is not allowed (REQ-F04-3)',
    );
    assert.equal(
      /AbortSignal\.any/.test(client),
      false,
      'AbortSignal.any is not part of the contract',
    );
  });

  it('declares the HealthResult contract and healthResponseSchema', () => {
    assert.match(client, /HealthResult/, 'the HealthResult union type must be exported');
    assert.match(client, /healthResponseSchema/, 'healthResponseSchema must be exported');
    for (const reason of ['timeout', 'network', 'bad-status', 'invalid-response']) {
      assert.ok(
        client.includes(`'${reason}'`) || client.includes(`"${reason}"`),
        `reason code ${reason} must appear in the health client`,
      );
    }
  });
});

describe('REQ-F04-5 Home page renders text, not markup', () => {
  const home = find('apps/web/src/routes/HomePage.tsx').text;

  it('uses the contract strings', () => {
    assert.ok(home.includes('Checking API'), 'HomePage must render the pending label');
    assert.ok(home.includes('API: ok'), 'HomePage must render the ok label');
    assert.ok(
      home.includes('API: unreachable'),
      'HomePage must render the unreachable label prefix',
    );
  });

  it('aborts the request on unmount and does not set state from a stale response', () => {
    assert.match(home, /AbortController/, 'HomePage must own an AbortController for unmount');
    assert.match(home, /abort\s*\(/, 'HomePage must abort the request on unmount');
    assert.match(home, /useEffect\s*\(/, 'HomePage must start the request from useEffect');
  });
});
