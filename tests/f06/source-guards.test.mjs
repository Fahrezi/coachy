/**
 * F06 — Static source guards, DR-10 scoping and removability.
 *
 * Covers:
 *   - REQ-F06-1/2/5: exact component contract, no network/console/storage reads
 *   - REQ-F06-3/4: Settings mounts the stub behind import.meta.env.DEV only
 *   - REQ-F06-5: privacy, security/XSS, no health API or fake data
 *   - REQ-F06-7 / AC-F06-9: only the stub file and the guarded Settings import
 *     reference the stub; removal is a two-file edit in production source
 *   - DR-10: localStorage exemption is scoped to the single dev file and only
 *     for localStorage, with the key/setItem-only pin; sessionStorage,
 *     indexedDB and document.cookie stay banned everywhere
 *   - REQ-F06-8: no new dependency, no server/API change
 *
 * Run: node --test tests/f06/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import {
  BUTTON_LABEL,
  CONFIRMATION_TEXT,
  DEV_COMPONENT_PATH,
  DEV_COMPONENT_REL,
  MARKER_KEY,
  MARKER_VALUE,
  SETTINGS_PAGE_REL,
  readJson,
  readText,
  relativeToRepo,
  repoRoot,
  sourceFiles,
  stripComments,
  walkFiles,
  webDir,
  webSrcDir,
} from './helpers.mjs';

const production = sourceFiles().map((file) => {
  const raw = readText(file);
  return { file, relative: relativeToRepo(file), raw, text: stripComments(raw) };
});

const stub = production.find((source) => source.relative === DEV_COMPONENT_REL) ?? null;
const settings = production.find((source) => source.relative === SETTINGS_PAGE_REL) ?? null;

describe('F06 component file contract (REQ-F06-1/2, interface contract)', () => {
  it('apps/web/src/dev/LoadDemoProfileStub.tsx exists and default-exports a component', () => {
    assert.equal(existsSync(DEV_COMPONENT_PATH), true, `${DEV_COMPONENT_REL} must exist`);
    assert.ok(stub, `${DEV_COMPONENT_REL} must be a production source file`);
    assert.match(stub.text, /export\s+default\b/, 'component must default-export');
    assert.match(
      stub.text,
      /export\s+default\s+(?:function|const|[A-Za-z_$])/,
      'default export must be a component (function or value)',
    );
    assert.equal(
      /export\s+default\s+function\s+LoadDemoProfileStub/.test(stub.text) ||
        /export\s+default\s+LoadDemoProfileStub/.test(stub.text) ||
        /export\s+default\s+\([^)]*\)\s*=>/.test(stub.text),
      true,
      'default export declaration not recognised',
    );
  });

  it('uses the exact button label, marker key and confirmation text', () => {
    assert.ok(
      stub.text.includes(BUTTON_LABEL),
      `component must contain the exact label "${BUTTON_LABEL}"`,
    );
    assert.ok(
      stub.text.includes(`'${MARKER_KEY}'`) ||
        stub.text.includes(`"${MARKER_KEY}"`) ||
        stub.text.includes(`\`${MARKER_KEY}\``),
      `component must contain the exact storage key "${MARKER_KEY}"`,
    );
    assert.match(
      stub.text,
      /Demo profile stub loaded[\s\S]*placeholder only,\s*no training data/,
      'component must contain the confirmation text pieces',
    );
  });

  it('only calls localStorage.setItem, never a read/remove/clear/key method', () => {
    const methods = [...stub.text.matchAll(/localStorage\s*\.\s*([A-Za-z_$][\w$]*)/g)].map(
      (match) => match[1],
    );
    assert.deepEqual(
      methods,
      ['setItem'],
      `component must call localStorage.setItem only, found: ${JSON.stringify(methods)}`,
    );
    assert.equal(
      /localStorage\s*\[/.test(stub.text),
      false,
      'component must not access localStorage via bracket notation',
    );
    for (const forbidden of ['getItem', 'removeItem', 'clear', 'key(']) {
      assert.equal(
        new RegExp(`localStorage[\\s\\S]{0,40}?${forbidden.replace('(', '\\(')}`).test(stub.text),
        false,
        `component must not use localStorage.${forbidden}`,
      );
    }
    assert.equal(
      /Object\.(?:keys|values|entries)\s*\(\s*(?:window\.)?localStorage\s*\)/.test(stub.text),
      false,
      'component must not enumerate storage',
    );
    assert.equal(
      /JSON\.parse|JSON\.stringify/.test(stub.text),
      false,
      'component must not parse or serialise storage data',
    );
  });
});

describe('REQ-F06-5: no network, no console, no dangerous sinks, no fake data', () => {
  it('component performs no network API call and imports no health/API module', () => {
    for (const pattern of [
      { name: 'fetch()', regex: /(^|[^.\w])fetch\s*\(/ },
      /\bXMLHttpRequest\b/,
      /\bWebSocket\b/,
      /\bEventSource\b/,
      /\bsendBeacon\b/,
      /\/api\//,
      /\bfetchHealth\b/,
      /from\s+['"][^'"]*api\/health['"]/,
    ]) {
      const regex = pattern.regex ?? pattern;
      const name = pattern.name ?? String(pattern);
      assert.equal(regex.test(stub.text), false, `${name} found in the stub component`);
    }
  });

  it('component logs nothing to the console and uses no eval/HTML injection sink', () => {
    for (const pattern of [
      /console\./,
      /\bdangerouslySetInnerHTML\b/,
      /\.innerHTML\b/,
      /\.outerHTML\b/,
      /\bdocument\.write\s*\(/,
      /\binsertAdjacentHTML\b/,
      /(^|[^.\w])eval\s*\(/,
      /\bnew\s+Function\s*\(/,
      /@ts-ignore|@ts-expect-error|eslint-disable/,
      /:\s*any\b|\bas\s+any\b|<any>|\bany\[\]/,
    ]) {
      assert.equal(pattern.test(stub.raw), false, `${pattern} found in ${DEV_COMPONENT_REL}`);
    }
  });

  it('component renders no health data fields or training records', () => {
    for (const pattern of [/health/i, /weight/i, /heart/i, /bpm/i, /\bhrv\b/i, /activities/i]) {
      assert.equal(pattern.test(stub.text), false, `stub source must not reference ${pattern}`);
    }
  });

  it('component has no external origin URL', () => {
    assert.equal(/https?:\/\//i.test(stub.raw), false, 'external URL in stub');
    assert.equal(/\/\/cdn/i.test(stub.raw), false, 'CDN reference in stub');
  });
});

describe('DR-10: localStorage exemption scoped to the dev stub only', () => {
  it('the stub file is the only production source touching localStorage', () => {
    const sites = production
      .filter((source) => /\blocalStorage\b/.test(source.text))
      .map((source) => source.relative);
    assert.deepEqual(
      sites,
      [DEV_COMPONENT_REL],
      `localStorage must appear only in ${DEV_COMPONENT_REL}, found: ${JSON.stringify(sites)}`,
    );
  });

  it('the stub uses the exact key and calls setItem only', () => {
    const methods = [...stub.text.matchAll(/localStorage\s*\.\s*([A-Za-z_$][\w$]*)/g)].map(
      (match) => match[1],
    );
    assert.deepEqual(methods, ['setItem']);
    assert.ok(stub.text.includes(MARKER_KEY), `stub must pin the exact key "${MARKER_KEY}"`);
    assert.match(
      stub.text,
      /setItem\s*\([\s\S]{0,120}?coach\.dev\.demoProfileStub[\s\S]{0,80}?['"`]1['"`]/,
      'setItem must pass the exact key and value "1"',
    );
    assert.equal(
      new RegExp(`coach\\.dev\\.demo${'Profile'}Stub`).test(stub.text),
      true,
      'marker key sanity check',
    );
    assert.equal(
      /localStorage[\s\S]{0,80}?(?:getItem|removeItem|clear|\.key\b)/.test(stub.text),
      false,
      'stub must not read, remove or clear storage',
    );
    assert.equal(MARKER_VALUE, '1');
  });

  it('sessionStorage, indexedDB and document.cookie stay banned in every production file, including the stub', () => {
    for (const source of production) {
      for (const rule of [
        { name: 'sessionStorage', pattern: /\bsessionStorage\b/ },
        { name: 'indexedDB', pattern: /\bindexedDB\b/ },
        { name: 'document.cookie', pattern: /document\.cookie/ },
      ]) {
        assert.equal(
          rule.pattern.test(source.text),
          false,
          `${rule.name} found in ${source.relative} (DR-10 bans this everywhere)`,
        );
      }
    }
  });

  it('SettingsPage itself does not touch storage or network APIs', () => {
    assert.ok(settings, `${SETTINGS_PAGE_REL} must exist`);
    for (const pattern of [
      /\blocalStorage\b/,
      /\bsessionStorage\b/,
      /\bindexedDB\b/,
      /document\.cookie/,
      // F02 (DR-69 B, QA-only, pre-authorized, exact): the persistence banner may
      // only go through `storage/persist.ts`, which is the single
      // `navigator.storage` consumer in `apps/web` — the page itself must not
      // reach for the API (comments are stripped before this arm runs).
      /\bnavigator\b/,
      /(^|[^.\w])fetch\s*\(/,
      /\bXMLHttpRequest\b/,
      /console\./,
    ]) {
      assert.equal(pattern.test(settings.text), false, `${pattern} found in ${SETTINGS_PAGE_REL}`);
    }
  });

  it('DR-10 pinning is present in apps/web/src/source-scan.test.ts and nothing is skipped', () => {
    const scanPath = path.join(webSrcDir, 'source-scan.test.ts');
    assert.equal(existsSync(scanPath), true, 'apps/web/src/source-scan.test.ts must exist');
    const raw = readText(scanPath);
    const text = stripComments(raw);

    assert.equal(
      /\b(?:it|test|describe)\.(?:skip|only|todo|fails)\b/.test(text),
      false,
      'source-scan.test.ts must not skip, focus or todo any assertion',
    );
    assert.equal(
      /\b(?:xit|xtest|xdescribe|fit|fdescribe)\s*\(/.test(text),
      false,
      'source-scan.test.ts must not use legacy skip/focus forms',
    );

    for (const token of ['localStorage', 'sessionStorage', 'indexedDB', 'document.cookie']) {
      assert.ok(raw.includes(token), `source-scan.test.ts must keep the ${token} ban visible`);
    }
    assert.match(
      raw,
      /coach(?:\\?\.)dev(?:\\?\.)demoProfileStub/,
      'source-scan.test.ts must pin the exact dev marker key',
    );
    assert.match(raw, /setItem/, 'source-scan.test.ts must pin setItem-only usage');
    assert.match(
      raw,
      /dev\/LoadDemoProfileStub\.tsx/,
      'source-scan.test.ts must scope the exemption to the dev stub file',
    );
  });
});

describe('REQ-F06-3/4: Settings mounts the stub behind import.meta.env.DEV only', () => {
  it('SettingsPage contains the import.meta.env.DEV guard and references the stub module', () => {
    assert.ok(settings, `${SETTINGS_PAGE_REL} must exist`);
    assert.match(
      settings.text,
      /import\.meta\.env\.DEV/,
      'SettingsPage must guard the stub with import.meta.env.DEV',
    );
    assert.match(
      settings.text,
      /LoadDemoProfileStub|dev\/LoadDemoProfileStub/,
      'SettingsPage must reference the dev stub module',
    );
  });

  it('the button label, marker key and confirmation text appear only in the stub component', () => {
    const sites = production
      .filter(
        (source) =>
          source.text.includes(BUTTON_LABEL) ||
          source.text.includes(MARKER_KEY) ||
          source.text.includes(CONFIRMATION_TEXT),
      )
      .map((source) => source.relative);
    assert.deepEqual(
      sites,
      [DEV_COMPONENT_REL],
      `stub strings must live only in ${DEV_COMPONENT_REL}, found: ${JSON.stringify(sites)}`,
    );
  });
});

describe('REQ-F06-7 / AC-F06-9: only the stub file and the guarded Settings reference it', () => {
  it('production source references LoadDemoProfileStub only in the two allowed files', () => {
    const refs = production
      .filter((source) => /LoadDemoProfileStub/.test(source.text))
      .map((source) => source.relative)
      .sort();
    assert.deepEqual(
      refs,
      [DEV_COMPONENT_REL, SETTINGS_PAGE_REL].sort(),
      `unexpected references to the stub: ${JSON.stringify(refs)}`,
    );
  });

  it('no App, other page, API/PWA module or workspace package references the stub', () => {
    for (const source of production) {
      if (source.relative === DEV_COMPONENT_REL || source.relative === SETTINGS_PAGE_REL) continue;
      assert.equal(
        /LoadDemoProfileStub|coach\.dev\.demoProfileStub/.test(source.text),
        false,
        `unexpected stub reference in ${source.relative}`,
      );
    }

    const outsideWeb = [
      ...walkFiles(path.join(repoRoot, 'apps/api'), [
        '.ts',
        '.tsx',
        '.js',
        '.mjs',
        '.toml',
        '.json',
      ]),
      ...walkFiles(path.join(repoRoot, 'packages'), ['.ts', '.tsx', '.js', '.mjs', '.json']),
      ...walkFiles(path.join(repoRoot, 'db'), ['.md', '.sql', '.json']),
    ].filter((file) => !file.includes(`${path.sep}node_modules${path.sep}`));
    for (const file of outsideWeb) {
      const text = readText(file);
      assert.equal(
        /LoadDemoProfileStub|coach\.dev\.demoProfileStub|Load demo profile/.test(text),
        false,
        `F06 stub leaked into ${relativeToRepo(file)}`,
      );
    }
  });
});

describe('REQ-F06-8: no new dependency and no server/API change', () => {
  it('apps/web dependency manifests stay on the Phase 1 DR-06 + DR-09 allowlist', () => {
    const webPkg = readJson(path.join(webDir, 'package.json'));
    const runtime = Object.keys(webPkg.dependencies ?? {}).sort();
    // QA re-pin (pre-authorized, DR-74 §A / DR-76 item 2, exact): Phase 06 adds
    // the two internal workspace links and the two MIT parser libraries. The
    // exact set is pinned, so F06's own "no new dependency" claim still holds
    // and any further addition fails.
    assert.deepEqual(
      runtime,
      [
        '@coach/coach-engine',
        '@coach/fitness',
        '@coach/planner',
        '@coach/shared',
        '@coach/storage',
        'fast-xml-parser',
        'fit-file-parser',
        'motion',
        'react',
        'react-dom',
        'react-router-dom',
        'zod',
      ],
      'F06 must not add a runtime dependency beyond the DR-74 + Phase 09 workspace-link set',
    );
    const allowedDev = [
      'vite',
      '@vitejs/plugin-react',
      'typescript',
      'tailwindcss',
      '@tailwindcss/vite',
      'vite-plugin-pwa',
      '@testing-library/react',
      'jsdom',
      'vitest',
      '@types/react',
      '@types/react-dom',
      'wrangler',
    ];
    for (const name of Object.keys(webPkg.devDependencies ?? {})) {
      assert.ok(allowedDev.includes(name), `F06 must not add a dependency: ${name}`);
    }
  });

  it('root scripts and apps/api dependencies are unchanged', () => {
    const rootPkg = readJson(path.join(repoRoot, 'package.json'));
    assert.deepEqual(rootPkg.scripts, {
      dev: 'pnpm -r --parallel --if-present run dev',
      'dev:web': 'pnpm --filter @coach/web dev',
      'dev:api': 'pnpm --filter @coach/api dev',
      build: 'pnpm -r --if-present run build',
      test: 'vitest run',
      lint: 'eslint .',
      typecheck: 'pnpm -r run typecheck',
      'format:check': 'prettier --check .',
      'deploy:api': 'pnpm --filter @coach/api deploy',
      'deploy:web': 'pnpm --filter @coach/web deploy',
      'test:e2e': 'node scripts/test-e2e-placeholder.mjs',
    });
    const apiPkg = readJson(path.join(repoRoot, 'apps/api/package.json'));
    assert.deepEqual(Object.keys(apiPkg.dependencies ?? {}).sort(), ['hono']);
    assert.equal(apiPkg.dependencies?.zod, undefined, 'no new API dependency');
  });

  it('no package or app declares a new F06-only dependency in the lockfile importer', () => {
    const lock = readText(path.join(repoRoot, 'pnpm-lock.yaml'));
    const importers = lock.split('\nimporters:\n')[1]?.split('\npackages:\n')[0] ?? '';
    assert.ok(importers.length > 0, 'lockfile importers section missing');
    const webImporter =
      importers.split(/\n {2}(?=\S)/).find((block) => block.startsWith('apps/web:')) ?? '';
    assert.ok(webImporter.length > 0, 'apps/web importer missing from lockfile');
    for (const forbidden of [
      '@testing-library/jest-dom',
      'user-event',
      'msw',
      'localforage',
      'zustand',
    ]) {
      assert.equal(
        webImporter.includes(forbidden),
        false,
        `F06 must not add dependency "${forbidden}"`,
      );
    }
  });
});
