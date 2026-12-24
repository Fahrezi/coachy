/**
 * F03 — Web app shell: static source guards.
 *
 * Covers index.html contract (REQ-F03-2), Tailwind v4 wiring (REQ-F03-3),
 * entrypoint contract (REQ-F03-9), no network/storage (AC-F03-8, REQ-F03-11),
 * no `any` / `dangerouslySetInnerHTML` / console (AGENTS.md, security section)
 * and the external-origin scan for source files (AC-F03-6).
 *
 * Run: node --test --test-concurrency=1 tests/f03/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { describe, it } from 'node:test';
import {
  ROUTE_FILES,
  readJson,
  readText,
  relativeToRepo,
  sourceFiles,
  webDir,
  webSrcDir,
} from './helpers.mjs';

/** Comments removed, so documentation may mention forbidden APIs. */
function stripComments(text) {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/[^\n]*/g, '$1');
}

function productionSource() {
  return sourceFiles().map((file) => ({
    file,
    relative: relativeToRepo(file),
    raw: readText(file),
    text: stripComments(readText(file)),
  }));
}

describe('F03 required files exist (REQ-F03-2/3/4/5/6/9)', () => {
  it('package root, entry, shell and route files exist at the contract paths', () => {
    const required = [
      'package.json',
      'tsconfig.json',
      'index.html',
      'vite.config.ts',
      'src/main.tsx',
      'src/index.css',
      'src/App.tsx',
      'src/components/AppShell.tsx',
      ...ROUTE_FILES,
    ];
    for (const relative of required) {
      assert.equal(
        existsSync(path.join(webDir, relative)),
        true,
        `apps/web/${relative} must exist`,
      );
    }
  });
});

describe('F03 index.html contract (REQ-F03-2, AC-F03-6)', () => {
  const html = readText(path.join(webDir, 'index.html'));

  it('declares lang="en"', () => {
    assert.match(html, /<html[^>]*\blang=["']en["']/i);
  });

  it('has a responsive viewport meta with width=device-width and initial-scale=1', () => {
    const meta = html.match(/<meta[^>]*name=["']viewport["'][^>]*>/i);
    assert.ok(meta, 'viewport meta tag is required');
    assert.match(meta[0], /width=device-width/i);
    assert.match(meta[0], /initial-scale=1(\.0)?\b/i);
  });

  it('has the exact title Running Coach', () => {
    const title = html.match(/<title>([\s\S]*?)<\/title>/i);
    assert.ok(title, '<title> is required');
    assert.equal(title[1].trim(), 'Running Coach');
  });

  it('mounts the app into #root from a local module script', () => {
    assert.match(html, /<div[^>]*id=["']root["'][^>]*>/i);
    const script = html.match(/<script[^>]*type=["']module["'][^>]*>|<script[^>]*src=[^>]*>/i);
    assert.ok(script, 'a module script entry is required');
    assert.match(html, /src=["']\/?src\/main\.tsx["']/);
  });

  it('references no external script, link, font, CDN or absolute origin', () => {
    const attributeUrls = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/gi)].map(
      (match) => match[1],
    );
    for (const url of attributeUrls) {
      assert.equal(
        /^(?:https?:)?\/\//i.test(url),
        false,
        `index.html references an external origin: ${url}`,
      );
    }
    assert.equal(/https?:\/\//i.test(html), false, 'index.html must not contain http(s) URLs');
    assert.equal(/\/\/cdn/i.test(html), false, 'index.html must not reference a CDN');
    assert.equal(/fonts\.(googleapis|gstatic)/i.test(html), false, 'no hosted fonts');
    assert.equal(/<link[^>]*rel=["']stylesheet["']/i.test(html), false, 'no <link> stylesheet CDN');
    assert.equal(/@import\s+url\(/i.test(html), false, 'no @import url() in index.html');
  });
});

describe('F03 Tailwind v4 wiring (REQ-F03-3)', () => {
  it('src/index.css imports tailwindcss semantically', () => {
    const css = stripComments(readText(path.join(webSrcDir, 'index.css')));
    assert.match(
      css,
      /@import\s+['"]tailwindcss['"]\s*;/,
      "src/index.css must contain @import 'tailwindcss';",
    );
  });

  it('vite.config.ts wires the React and @tailwindcss/vite plugins', () => {
    const viteConfig = stripComments(readText(path.join(webDir, 'vite.config.ts')));
    assert.match(viteConfig, /@vitejs\/plugin-react/);
    assert.match(viteConfig, /@tailwindcss\/vite/);
    assert.match(
      viteConfig,
      /plugins\s*:\s*\[[^\]]*react\s*\(/s,
      'react plugin must be registered',
    );
    assert.match(
      viteConfig,
      /plugins\s*:\s*\[[^\]]*tailwindcss\s*\(/s,
      'tailwindcss plugin must be registered',
    );
  });

  it('does not use the Tailwind v3 PostCSS setup', () => {
    for (const candidate of [
      'postcss.config.js',
      'postcss.config.cjs',
      'postcss.config.mjs',
      'postcss.config.ts',
    ]) {
      const postcssPath = path.join(webDir, candidate);
      if (!existsSync(postcssPath)) continue;
      const text = stripComments(readText(postcssPath));
      assert.equal(
        /tailwindcss/i.test(text),
        false,
        `${candidate} wires Tailwind through PostCSS (v3 pattern); REQ-F03-3 requires @tailwindcss/vite`,
      );
    }
  });
});

describe('F03 main.tsx entry contract (REQ-F03-9)', () => {
  const mainTsx = stripComments(readText(path.join(webSrcDir, 'main.tsx')));

  it('imports ./index.css and mounts App into #root with createRoot', () => {
    assert.match(mainTsx, /import\s+['"]\.\/index\.css['"]\s*;/);
    assert.match(mainTsx, /createRoot\s*\(/);
    assert.match(
      mainTsx,
      /getElementById\(\s*['"]root['"]\s*\)|querySelector\(\s*['"]#root['"]\s*\)/,
    );
    assert.match(mainTsx, /<App\s*\/>/);
  });

  it('does not register a service worker, analytics or console output (F05 out of scope)', () => {
    assert.equal(/serviceWorker/.test(mainTsx), false, 'no service worker registration in F03');
    assert.equal(/registerSW|virtual:pwa-register/i.test(mainTsx), false, 'no PWA register in F03');
    assert.equal(/gtag|google-analytics|plausible|posthog|segment/i.test(mainTsx), false);
    assert.equal(/console\./.test(mainTsx), false);
  });
});

describe('F03 source guards under apps/web/src (AC-F03-8, REQ-F03-11, security)', () => {
  const sources = productionSource();

  /**
   * QA adaptation (F04 verification): REQ-F04-1/REQ-F04-2 make
   * `apps/web/src/api/health.ts` the single `fetch()` call site in the web app.
   * The fetch rule below is therefore skipped for exactly that one file and
   * re-asserted, one step tighter, in the following test.
   */
  const ALLOWED_FETCH_SITE = 'apps/web/src/api/health.ts';

  /**
   * QA adaptation (F06 verification, DR-10): REQ-F06-2 requires
   * `localStorage.setItem('coach.dev.demoProfileStub', '1')` in the dev-only
   * stub. The storage rule below is skipped for exactly that one file and ONLY
   * for `localStorage`; the `sessionStorage`, `indexedDB` and `document.cookie`
   * bans keep applying there and everywhere else. The exemption is pinned by
   * the dedicated DR-10 test that follows, so it cannot drift to another file,
   * key or storage method.
   */
  const ALLOWED_LOCAL_STORAGE_SITE = 'apps/web/src/dev/LoadDemoProfileStub.tsx';

  it('production source files exist to scan', () => {
    assert.ok(sources.length > 0, 'expected production source files under apps/web/src');
  });

  it('AC-F03-8: no fetch(), XMLHttpRequest, storage or other network APIs outside the health client', () => {
    const forbidden = [
      { name: 'fetch()', pattern: /(^|[^.\w])fetch\s*\(/ },
      { name: 'XMLHttpRequest', pattern: /\bXMLHttpRequest\b/ },
      { name: 'localStorage', pattern: /\blocalStorage\b/ },
      { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
      { name: 'indexedDB', pattern: /\bindexedDB\b/ },
      { name: 'sendBeacon', pattern: /\bsendBeacon\b/ },
      { name: 'WebSocket', pattern: /\bWebSocket\b/ },
      { name: 'EventSource', pattern: /\bEventSource\b/ },
      { name: 'document.cookie', pattern: /document\.cookie/ },
    ];
    for (const source of sources) {
      for (const rule of forbidden) {
        if (rule.name === 'fetch()' && source.relative === ALLOWED_FETCH_SITE) {
          continue;
        }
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
  });

  it('F06 DR-10 scoping: localStorage is pinned to the dev stub and setItem-only', () => {
    const localStorageSites = sources
      .filter((source) => /\blocalStorage\b/.test(source.text))
      .map((source) => source.relative);
    assert.deepEqual(
      localStorageSites,
      [ALLOWED_LOCAL_STORAGE_SITE],
      'localStorage may appear only in the dev-only demo stub',
    );

    const stub = sources.find((source) => source.relative === ALLOWED_LOCAL_STORAGE_SITE);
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

    // Non-localStorage storage APIs remain banned everywhere, in the stub too.
    for (const source of sources) {
      for (const rule of [
        { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
        { name: 'indexedDB', pattern: /\bindexedDB\b/ },
        { name: 'document.cookie', pattern: /document\.cookie/ },
      ]) {
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative}`,
        );
      }
    }
  });

  it('F04 scoping: the health client is the only fetch() call site and uses no other transport/storage', () => {
    const fetchSites = sources
      .filter((source) => /(^|[^.\w])fetch\s*\(/.test(source.text))
      .map((source) => source.relative);
    assert.deepEqual(
      fetchSites,
      [ALLOWED_FETCH_SITE],
      'the health client must be the single fetch() call site in apps/web/src',
    );

    const client = sources.find((source) => source.relative === ALLOWED_FETCH_SITE);
    assert.ok(client, `${ALLOWED_FETCH_SITE} must exist`);
    const calls = client.text.match(/(^|[^.\w])fetch\s*\(/g) ?? [];
    assert.equal(calls.length, 1, `expected exactly one fetch() call, found ${calls.length}`);
    assert.equal(
      /AbortSignal\.timeout/.test(client.text),
      false,
      'the health timeout must use AbortController + a cleared timer (REQ-F04-3)',
    );
    assert.match(client.text, /\/api\/health/, 'the health client must target /api/health');
  });

  it('security: no dangerouslySetInnerHTML, innerHTML, eval or document.write', () => {
    const forbidden = [
      /\bdangerouslySetInnerHTML\b/,
      /\.innerHTML\b/,
      /\.outerHTML\b/,
      /\bdocument\.write\s*\(/,
      /\binsertAdjacentHTML\b/,
      /(^|[^.\w])eval\s*\(/,
      /\bnew\s+Function\s*\(/,
    ];
    for (const source of sources) {
      for (const pattern of forbidden) {
        assert.equal(pattern.test(source.text), false, `${pattern} found in ${source.relative}`);
      }
    }
  });

  it('AGENTS.md: no explicit `any` in production source', () => {
    const patterns = [/:\s*any\b/, /\bas\s+any\b/, /<any>/, /\bany\[\]/];
    for (const source of sources) {
      for (const pattern of patterns) {
        assert.equal(pattern.test(source.text), false, `\`any\` usage in ${source.relative}`);
      }
    }
  });

  it('REQ-F03-9: no console output in production source', () => {
    for (const source of sources) {
      assert.equal(/console\./.test(source.text), false, `console.* found in ${source.relative}`);
    }
  });

  it('F05 scope guards: no PWA, state library or placeholder package imports', () => {
    const forbidden = [
      { name: 'vite-plugin-pwa', pattern: /vite-plugin-pwa|virtual:pwa-register/i },
      { name: 'serviceWorker', pattern: /serviceWorker/ },
      { name: '@tanstack', pattern: /@tanstack\// },
      { name: 'dexie', pattern: /from\s+['"]dexie['"]/ },
    ];
    for (const source of sources) {
      for (const rule of forbidden) {
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative} (out of scope for F03)`,
        );
      }
    }

    // QA re-pin (DR-74 §A item 3, DR-76 item 2): the pre-Phase-06 rule was
    // "no `@coach/*` import anywhere in apps/web/src". DR-74 sanctions exactly
    // two workspace packages (`@coach/shared`, `@coach/storage`), so the guard
    // becomes an exact specifier allowlist: every other `@coach/*` package
    // (fitness, planner, coach-engine, agent, api, …) stays forbidden, which is
    // stricter than a blanket pattern because the permitted names are pinned.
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
    for (const source of sources) {
      for (const match of source.text.matchAll(/from\s+['"](@coach\/[^'"]+)['"]/g)) {
        workspaceImports.add(match[1]);
        assert.ok(
          SANCTIONED_WORKSPACE_IMPORTS.includes(match[1]),
          `${match[1]} imported by ${source.relative} is outside the DR-74/DR-108 workspace links`,
        );
      }
    }
    // Bite control: the allowlist is not vacuous — all five sanctioned packages
    // are really imported by web production source.
    assert.deepEqual(
      [...workspaceImports].sort(),
      SANCTIONED_WORKSPACE_IMPORTS,
      `expected exactly the five sanctioned workspace imports, got ${[...workspaceImports].sort().join(', ')}`,
    );
  });

  it('F04 scoping: zod and the /api/health endpoint are confined to apps/web/src/api/**', () => {
    // QA adaptation (F04 verification): the F03 guard listed `zod` and
    // `/api/health` as out of scope everywhere. F04 introduces both, so they
    // are now allowed in exactly one module (`apps/web/src/api/**`, REQ-F04-1/
    // REQ-F04-7) and remain forbidden in every other web source file — the
    // route pages, App and AppShell must not import zod or hardcode the
    // endpoint.
    const allowedEverywhereElse = [
      { name: 'zod', pattern: /from\s+['"]zod['"]/ },
      { name: 'api health endpoint', pattern: /['"]\/api\/health['"]/ },
    ];
    const zodAllowlist = [
      'apps/web/src/api/health.ts',
      'apps/web/src/import/parse/schema.ts',
      'apps/web/src/import/types.ts',
      'apps/web/src/reviews/draft.ts',
    ];
    for (const source of sources) {
      if (source.relative.startsWith('apps/web/src/api/')) continue;
      for (const rule of allowedEverywhereElse) {
        // QA re-pin (AGENTS.md "validate all external input with zod"; DR-14,
        // DR-74 §A item 5, DR-76 item 2): Phase 06 validates imported files and
        // manual drafts with `zod` in exactly two import modules. Those two files
        // are exempted by exact path below; every other source file keeps the
        // ban, and the exact importer set is pinned positively afterwards.
        if (rule.name === 'zod' && zodAllowlist.includes(source.relative)) continue;
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative} (only apps/web/src/api/** may use it)`,
        );
      }
    }

    const zodImporters = sources
      .filter((source) => /from\s+['"]zod['"]/.test(source.text))
      .map((source) => source.relative)
      .sort();
    assert.ok(zodImporters.length >= 1, 'the health client must import zod');
    assert.equal(
      zodImporters.includes('apps/web/src/api/health.ts'),
      true,
      'the health client must keep importing zod',
    );
    // Exact set (stricter than the previous "api/** only" membership check):
    // any new `zod` import site in web source fails here and must come with a
    // card line and a reviewed re-pin.
    assert.deepEqual(
      zodImporters,
      [...zodAllowlist].sort(),
      `zod importers must be exactly the pinned set, got ${zodImporters.join(', ')}`,
    );
  });

  it('AC-F03-6: no external-origin URL in apps/web source', () => {
    for (const source of sources) {
      assert.equal(
        /https?:\/\//i.test(source.raw),
        false,
        `external-origin URL in ${source.relative}`,
      );
      assert.equal(/\/\/cdn/i.test(source.raw), false, `CDN URL in ${source.relative}`);
    }
  });
});

describe('F03 root vitest wiring (REQ-F03-10)', () => {
  it('root vitest config registers apps/web with environment jsdom and NODE_ENV=test', async () => {
    const configPath = path.join(webDir, '..', '..', 'vitest.config.ts');
    const originalCwd = process.cwd();
    process.chdir(path.join(webDir, '..', '..'));
    try {
      const module = await import(`${configPath}?t=${Date.now()}`);
      const config =
        typeof module.default === 'function' ? await module.default({}) : module.default;
      const projects = config?.test?.projects ?? [];
      const webProject = projects.find((project) => {
        if (typeof project === 'string') return project === 'apps/web';
        return project?.test?.name === 'apps/web' || project?.test?.root === 'apps/web';
      });
      assert.ok(webProject, 'root vitest config must register an apps/web project');
      const environment = typeof webProject === 'string' ? 'node' : webProject.test.environment;
      assert.equal(environment, 'jsdom', 'apps/web vitest project must use environment jsdom');
      assert.equal(
        config?.test?.env?.NODE_ENV,
        'test',
        'root vitest config must pin test.env.NODE_ENV to test',
      );
    } finally {
      process.chdir(originalCwd);
    }
  });

  it('apps/web/package.json exposes a vitest-compatible test run from the root', () => {
    const webPkg = readJson(path.join(webDir, 'package.json'));
    const rootPkg = readJson(path.join(webDir, '..', '..', 'package.json'));
    assert.equal(rootPkg.scripts.test, 'vitest run');
    assert.ok(
      webPkg.devDependencies?.vitest || webPkg.dependencies?.vitest,
      'apps/web must declare vitest like apps/api does',
    );
  });
});
