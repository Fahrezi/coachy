/**
 * Phase 11 F02 — source pins for the "Load demo data" feature (AC-F02-2, AC-F02-3,
 * AC-F02-7, AC-F02-8, AC-F02-9, AC-F02-11; REQ-F02-2..REQ-F02-10; DR-132 B–F).
 *
 * Static, read-only checks over the delivered web tree:
 * - the feature lives in `apps/web/src/demoData/**` with the two contracted production
 *   modules and their colocated tests, exporting the contracted names;
 * - the loader writes through the injected adapter only (no delete/import/export, no
 *   advice/adjustments/drafts/syncQueue collection names);
 * - the demo modules are free of network, browser-storage shortcuts, dexie, LocalAdapter,
 *   HTML sinks, dynamic code, console output, direct clock/randomness and URL/email strings;
 * - imports are the allowed barrels/relative modules only (no deep `@coach/*` path, no
 *   `../dev/` and no F06 stub reference);
 * - it ships in the production build: no `import.meta.env` gate, one unconditional import
 *   line and one JSX line in SettingsPage; the F06 stub stays untouched and distinct;
 * - removal surface: only SettingsPage imports `../demoData/…`; no other production module
 *   names the component or the new translation keys (the translation file owns the keys);
 * - the section heading is an h2 using the translation key, the controls are native
 *   `<button type="button">` wth `min-h-11`, `dark:` variants, `role="status"`, no fixed
 *   width above 320 px and no theme toggle/preference;
 * - guard-bite self-controls prove the scans are not no-ops.
 *
 * Comments are stripped before scanning so prose may name a forbidden API.
 * Run: node --test --test-concurrency=1 tests/phase-11/f02-load-demo-data/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const repoRoot = path.join(import.meta.dirname, '..', '..', '..');
const webSrc = path.join(repoRoot, 'apps', 'web', 'src');
const demoDir = path.join(webSrc, 'demoData');
const settingsPath = path.join(webSrc, 'routes', 'SettingsPage.tsx');
const stubPath = path.join(webSrc, 'dev', 'LoadDemoProfileStub.tsx');
const translationPath = path.join(webSrc, 'ui', 'translation.ts');

/** The contracted demoData files (Scope In; DR-132 B). */
const CONTRACT_FILES = [
  'LoadDemoDataButton.test.tsx',
  'LoadDemoDataButton.tsx',
  'loadDemoData.test.ts',
  'loadDemoData.ts',
];

const DEMO_TRANSLATION_KEYS = [
  'demoDataHeading',
  'demoDataIntro',
  'demoDataButton',
  'demoDataConfirm',
  'demoDataConfirmButton',
  'demoDataCancel',
  'demoDataStatus',
  'demoDataError',
];

/** Allowed bare imports inside the demo feature (no deep `@coach/*` path). */
const ALLOWED_BARE_IMPORTS = new Set(['react', '@coach/shared', '@coach/storage']);

/** Purity table for the demo production modules (comments stripped first). */
const FORBIDDEN_TOKENS = [
  [/\bDate\.now\b/, 'Date.now'],
  [/\bnew\s+Date\b/, 'new Date'],
  [/\bDate\s*\(/, 'Date('],
  [/\bperformance\.now\b/, 'performance.now'],
  [/\bMath\.random\b/, 'Math.random'],
  [/\bcrypto\b/, 'crypto'],
  [/\bprocess\./, 'process.'],
  [/\bconsole\./, 'console.'],
  [/\bfetch\s*\(/, 'fetch('],
  [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
  [/\bWebSocket\b/, 'WebSocket'],
  [/\bEventSource\b/, 'EventSource'],
  [/\bsendBeacon\b/, 'sendBeacon'],
  [/\bimportScripts\b/, 'importScripts'],
  [/\blocalStorage\b/, 'localStorage'],
  [/\bsessionStorage\b/, 'sessionStorage'],
  [/\bdocument\.cookie\b/, 'document.cookie'],
  [/\bindexedDB\b/, 'indexedDB'],
  [/\bdexie\b/i, 'dexie'],
  [/\bLocalAdapter\b/, 'LocalAdapter'],
  [/\bcreateLocalAdapter\b/, 'createLocalAdapter'],
  [/\beval\s*\(/, 'eval'],
  [/\bnew\s+Function\b/, 'new Function'],
  [/\bFunction\s*\(/, 'Function('],
  [/\brequire\s*\(/, 'require('],
  [/\bdangerouslySetInnerHTML\b/, 'dangerouslySetInnerHTML'],
  [/\binnerHTML\s*=/, 'innerHTML sink'],
  [/\bouterHTML\s*=/, 'outerHTML sink'],
  [/\binsertAdjacentHTML\b/, 'insertAdjacentHTML'],
  [/\bimport\.meta\.env\b/, 'import.meta.env'],
  [/\bimport\s*\(\s*['"]/, 'dynamic import'],
  [/\bfrom\s+['"]node:/, 'node: import'],
];

const URL_PATTERN = /https?:\/\/|www\.[a-z0-9-]+|\/\/[a-z0-9-]+\.[a-z]{2,}/i;
const EMAIL_PATTERN = /[\w.+-]+@[\w-]+\.[a-z]{2,}/i;

function readText(file) {
  return readFileSync(file, 'utf8');
}

/** Remove `//` and block comments while keeping string/template literals intact. */
function stripComments(source) {
  let output = '';
  let index = 0;
  while (index < source.length) {
    const char = source[index];
    const next = source[index + 1];
    if (char === '"' || char === "'" || char === '`') {
      const quote = char;
      output += char;
      index += 1;
      while (index < source.length) {
        const inner = source[index];
        output += inner;
        index += 1;
        if (inner === '\\') {
          if (index < source.length) {
            output += source[index];
            index += 1;
          }
          continue;
        }
        if (inner === quote) {
          break;
        }
      }
      continue;
    }
    if (char === '/' && next === '/') {
      while (index < source.length && source[index] !== '\n') {
        index += 1;
      }
      continue;
    }
    if (char === '/' && next === '*') {
      index += 2;
      while (index < source.length && !(source[index] === '*' && source[index + 1] === '/')) {
        index += 1;
      }
      index += 2;
      continue;
    }
    output += char;
    index += 1;
  }
  return output;
}

function listFiles(dir, prefix = '') {
  if (!existsSync(dir)) {
    return [];
  }
  return readdirSync(dir, { withFileTypes: true })
    .flatMap((entry) => {
      const relative = prefix === '' ? entry.name : `${prefix}/${entry.name}`;
      return entry.isDirectory() ? listFiles(path.join(dir, entry.name), relative) : [relative];
    })
    .sort();
}

/** Production `.ts`/`.tsx` modules under `apps/web/src` (relative paths, no tests). */
function productionModules() {
  return listFiles(webSrc).filter(
    (file) => /\.(?:ts|tsx)$/.test(file) && !/\.test\.(?:ts|tsx)$/.test(file),
  );
}

/** Production (non-test) files inside `apps/web/src/demoData` (relative to demoDir). */
function demoProductionFiles() {
  return listFiles(demoDir).filter(
    (file) => /\.(?:ts|tsx)$/.test(file) && !/\.test\.(?:ts|tsx)$/.test(file),
  );
}

function specifiersOf(source) {
  return [
    ...source.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s+['"]([^'"]+)['"]/g),
    ...source.matchAll(/\bimport\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
    ...source.matchAll(/\brequire\s*\(\s*['"]([^'"]+)['"]\s*\)/g),
  ].map((match) => match[1]);
}

function violationLabels(source) {
  const executable = stripComments(source);
  return FORBIDDEN_TOKENS.filter(([pattern]) => pattern.test(executable)).map(([, label]) => label);
}

/** Deep `@coach/*`, escaping relative or non-allowed bare imports in the demo feature. */
function importOffenders(source) {
  const offenders = [];
  for (const specifier of specifiersOf(stripComments(source))) {
    if (ALLOWED_BARE_IMPORTS.has(specifier)) {
      continue;
    }
    const isRelative = specifier.startsWith('./') || specifier.startsWith('../');
    if (!isRelative) {
      offenders.push(specifier);
      continue;
    }
    if (
      specifier.startsWith('../../') ||
      specifier.includes('/packages/') ||
      /^\.\.\/dev(?:\/|$)/.test(specifier) ||
      specifier.includes('LoadDemoProfileStub')
    ) {
      offenders.push(specifier);
    }
  }
  return offenders;
}

const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];

function pixelWidthOffenders(source) {
  const offenders = [];
  for (const pattern of PX_WIDTH_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      const pixels = Number(match[1]);
      if (Number.isFinite(pixels) && pixels > 320) {
        offenders.push(match[0]);
      }
    }
  }
  return offenders;
}

const settingsRaw = existsSync(settingsPath) ? readText(settingsPath) : '';
const settingsSource = stripComments(settingsRaw);
const settingsLines = settingsRaw.split('\n');

const demoImportLineIndex = settingsLines.findIndex((line) =>
  /^\s*import\b.*from\s+['"]\.\.\/demoData\/LoadDemoDataButton(?:\.tsx)?['"]/.test(line),
);
const demoJsxLineIndexes = settingsLines
  .map((line, index) => ({ line, index }))
  .filter(({ line }) => /<LoadDemoDataButton\b/.test(line))
  .map(({ index }) => index);
const demoJsxLineIndex = demoJsxLineIndexes.length === 1 ? demoJsxLineIndexes[0] : -1;

describe('AC-F02-4 / DR-132 B — the demoData feature is the contracted modules', () => {
  it('ships the two production modules and their colocated tests with the contracted exports', () => {
    assert.equal(existsSync(demoDir), true, 'apps/web/src/demoData must exist');
    for (const file of CONTRACT_FILES) {
      assert.equal(existsSync(path.join(demoDir, file)), true, `missing demoData/${file}`);
    }

    const production = demoProductionFiles();
    assert.ok(production.includes('loadDemoData.ts'));
    assert.ok(production.includes('LoadDemoDataButton.tsx'));
    for (const file of production) {
      assert.ok(
        readText(path.join(demoDir, file)).length > 100,
        `demoData/${file} is suspiciously empty`,
      );
    }

    for (const testFile of ['loadDemoData.test.ts', 'LoadDemoDataButton.test.tsx']) {
      const source = readText(path.join(demoDir, testFile));
      assert.ok(source.length > 100, `${testFile} must be a real test file`);
      assert.match(source, /expect\s*\(/, `${testFile} must assert with expect()`);
      assert.match(source, /\b(?:describe|it|test)\s*\(/, `${testFile} must declare tests`);
    }

    const loader = stripComments(readText(path.join(demoDir, 'loadDemoData.ts')));
    assert.match(
      loader,
      /export\s+(?:async\s+)?function\s+loadDemoData\s*\(|export\s+const\s+loadDemoData\s*=/,
      'loadDemoData must be exported',
    );
    assert.match(
      loader,
      /export\s+(?:async\s+)?function\s+hasExistingData\s*\(|export\s+const\s+hasExistingData\s*=/,
      'hasExistingData must be exported',
    );
    assert.match(
      loader,
      /from\s+['"]@coach\/shared['"]/,
      'generator from the @coach/shared barrel',
    );
    assert.match(loader, /\bDEMO_SEED\b/);
    assert.match(loader, /\bgenerateDemoData\b/);
    assert.match(loader, /\.write\s*\(/, 'loader must write through the injected adapter');
    assert.equal(
      /\.(?:delete|import|export)\s*\(/.test(loader),
      false,
      'loader must never call adapter.delete/import/export',
    );
    for (const collection of ['advice', 'adjustments', 'drafts', 'syncQueue']) {
      assert.equal(
        new RegExp(`['"\`]${collection}['"\`]`).test(loader),
        false,
        `loader must not reference the ${collection} collection`,
      );
    }

    const component = stripComments(readText(path.join(demoDir, 'LoadDemoDataButton.tsx')));
    assert.match(
      component,
      /export\s+default\s+function\s+LoadDemoDataButton\b|export\s+default\s+LoadDemoDataButton\b/,
      'LoadDemoDataButton must be the default export',
    );
  });
});

describe('REQ-F02-7 / AC-F02-8 — demo production modules are pure of network, storage shortcuts, sinks and clocks', () => {
  it('contains no forbidden token, URL, email or import.meta.env in any demo production module', () => {
    const files = demoProductionFiles();
    assert.ok(files.length >= 2, 'expected the demo production modules');

    for (const file of files) {
      const raw = readText(path.join(demoDir, file));
      assert.deepEqual(violationLabels(raw), [], `demoData/${file} failed the purity table`);
      assert.equal(URL_PATTERN.test(raw), false, `demoData/${file} contains a URL string`);
      assert.equal(EMAIL_PATTERN.test(raw), false, `demoData/${file} contains an email string`);
      assert.equal(
        /\bimport\.meta\.env\b/.test(raw),
        false,
        `demoData/${file} must not be behind import.meta.env`,
      );
      assert.equal(
        /LoadDemoProfileStub|coach\.dev\.demoProfileStub|Load demo profile/.test(raw),
        false,
        `demoData/${file} must not reference the F06 dev stub`,
      );
      assert.equal(
        /\b(?:userId|ownerId|accountId|deviceId)\b/.test(raw),
        false,
        `demoData/${file} must not store an identifier`,
      );
    }
  });

  it('imports only the allowed barrels and relative modules, never a deep @coach/* path or ../dev', () => {
    for (const file of demoProductionFiles()) {
      assert.deepEqual(
        importOffenders(readText(path.join(demoDir, file))),
        [],
        `demoData/${file} has a forbidden import`,
      );
    }
  });
});

describe('AC-F02-2 — ships in production and leaves the F06 stub untouched', () => {
  it('has no DEV gate on the demo button and one unconditional import + JSX line in SettingsPage', () => {
    assert.notEqual(
      demoImportLineIndex,
      -1,
      'SettingsPage must import ../demoData/LoadDemoDataButton on one import line',
    );
    assert.equal(
      demoJsxLineIndexes.length,
      1,
      'SettingsPage must render <LoadDemoDataButton ... /> exactly once as JSX on one line',
    );
    assert.notEqual(demoJsxLineIndex, -1);

    for (const index of [demoImportLineIndex, demoJsxLineIndex]) {
      assert.equal(
        /\bimport\.meta\.env\b/.test(settingsLines[index]),
        false,
        'the demo button must not be gated by import.meta.env',
      );
      let previous = index - 1;
      while (previous >= 0 && settingsLines[previous].trim() === '') {
        previous -= 1;
      }
      if (previous >= 0) {
        assert.equal(
          /\bimport\.meta\.env\b/.test(settingsLines[previous]),
          false,
          'the demo button must not be wrapped in an import.meta.env conditional',
        );
      }
    }

    // The contracted import line holds the identifier plus the
    // `../demoData/LoadDemoDataButton` specifier path (2 tokens), and the JSX line holds 1.
    assert.equal(
      (settingsSource.match(/\bLoadDemoDataButton\b/g) ?? []).length,
      3,
      'SettingsPage must name LoadDemoDataButton once as the import identifier, once in the import path and once in JSX',
    );

    const demoSpecifiers = specifiersOf(settingsSource).filter((specifier) =>
      specifier.includes('demoData'),
    );
    assert.equal(demoSpecifiers.length, 1, 'SettingsPage imports demoData exactly once');
    assert.match(demoSpecifiers[0], /^\.\.\/demoData\/LoadDemoDataButton(?:\.tsx)?$/);

    assert.equal(existsSync(stubPath), true, 'the F06 dev stub must stay in place');
    const stubRaw = readText(stubPath);
    assert.match(stubRaw, /Load demo profile/);
    assert.equal(stubRaw.includes('Load demo data'), false, 'the F06 stub label is unchanged');
    assert.equal(/demoData|LoadDemoDataButton/.test(stubRaw), false);
    assert.match(
      stubRaw,
      /localStorage\.setItem\(\s*'coach\.dev\.demoProfileStub'\s*,\s*'1'\s*\)/,
      'the F06 stub marker write is unchanged',
    );

    assert.match(
      settingsRaw,
      /import\s+LoadDemoProfileStub\s+from\s+['"]\.\.\/dev\/LoadDemoProfileStub['"]/,
      'SettingsPage still imports the F06 stub',
    );
    assert.match(
      settingsRaw,
      /\{\s*import\.meta\.env\.DEV\s*\?\s*<LoadDemoProfileStub\s*\/>\s*:\s*null\s*\}/,
      'the F06 stub stays behind import.meta.env.DEV exactly as it was',
    );

    for (const file of listFiles(path.join(webSrc, 'dev'))) {
      if (/\.test\.(?:ts|tsx)$/.test(file)) {
        continue;
      }
      const source = stripComments(readText(path.join(webSrc, 'dev', file)));
      assert.equal(
        /demoData|LoadDemoDataButton|Load demo data/.test(source),
        false,
        `dev/${file} must not reference the demo data feature`,
      );
    }
  });
});

describe('AC-F02-3 — easily removed: only SettingsPage imports the directory', () => {
  it('finds exactly one production import site and no other reference outside the feature and translation', () => {
    const importers = [];

    for (const module of productionModules()) {
      if (module.startsWith('demoData/')) {
        continue;
      }
      const source = stripComments(readText(path.join(webSrc, module)));
      const specs = specifiersOf(source).filter((specifier) => specifier.includes('demoData'));
      if (specs.length > 0) {
        importers.push({ module, specs });
      }
      if (module === 'routes/SettingsPage.tsx' || module === 'ui/translation.ts') {
        continue;
      }
      assert.equal(
        /\bLoadDemoDataButton\b/.test(source),
        false,
        `${module} must not reference LoadDemoDataButton`,
      );
      assert.equal(
        /\bdemoData(?:Heading|Intro|Button|Confirm|ConfirmButton|Cancel|Status|Error)\b/.test(
          source,
        ),
        false,
        `${module} must not reference a settings.demoData* key`,
      );
    }

    assert.deepEqual(
      importers.map((entry) => entry.module),
      ['routes/SettingsPage.tsx'],
      'only SettingsPage imports the demoData directory',
    );
    assert.equal(importers[0].specs.length, 1);
  });
});

describe('AC-F02-8/AC-F02-9 — heading, 44 px, dark classes, no fixed width or theme static pins', () => {
  it('pins an h2 with the translation key, native buttons, min-h-11, dark:, role=status and no theme toggle', () => {
    const files = demoProductionFiles();
    assert.ok(files.includes('LoadDemoDataButton.tsx'));

    const component = stripComments(readText(path.join(demoDir, 'LoadDemoDataButton.tsx')));
    const allDemo = files
      .map((file) => stripComments(readText(path.join(demoDir, file))))
      .join('\n');
    const union = `${allDemo}\n${settingsSource}`;

    assert.match(
      union,
      /<h2[^>]*>\s*\{[^}]*demoDataHeading[^}]*\}\s*<\/h2>/s,
      'the Demo data section heading must be an h2 using demoDataHeading',
    );
    assert.equal(/<h1\b/.test(allDemo), false, 'the feature adds no page heading');
    assert.match(union, /<button\b/, 'the feature renders a native button');
    assert.match(component, /type=["']button["']/);
    assert.match(component, /min-h-11/);
    assert.match(component, /dark:/);
    assert.match(union, /role=["']status["']/);
    assert.match(component, /disabled=\{/, 'the button must disable while loading');
    assert.equal(
      /tabIndex\s*=\s*\{\s*-1\s*\}|tabindex=["']-1["']/i.test(allDemo),
      false,
      'nothing removes keyboard focus from a control',
    );

    assert.equal(/\bw-screen\b|\bmin-w-screen\b/.test(allDemo), false);
    assert.deepEqual(pixelWidthOffenders(allDemo), [], 'no fixed width above 320 px');
    assert.equal(/style=\{\{[^}]*width/.test(allDemo), false, 'no inline pixel width');
    assert.equal(
      /matchMedia|prefers-color-scheme|data-theme|next-themes|colorScheme/.test(allDemo),
      false,
      'no theme toggle or stored preference',
    );

    for (const key of DEMO_TRANSLATION_KEYS) {
      assert.match(union, new RegExp(`\\b${key}\\b`), `the feature must use settings.${key}`);
    }

    for (const literal of [
      'Demo data',
      'Load demo data',
      'Load anyway',
      'Demo data was not loaded. Try again.',
    ]) {
      assert.equal(
        allDemo.includes(literal) || settingsSource.includes(literal),
        false,
        `copy must come from the translation file, not the literal ${JSON.stringify(literal)}`,
      );
    }

    const translation = stripComments(readText(translationPath));
    assert.equal(/theme|dark mode|light mode/i.test(translation), false, 'no theme toggle copy');
  });
});

describe('guard bite control — the F02 scans are not a no-op', () => {
  it('catches planted forbidden tokens, deep imports, URLs, emails, widths and DEV gates', () => {
    for (const [label, payload] of [
      ['Date.now', 'const t = Date.now();'],
      ['new Date', 'const d = new Date();'],
      ['Math.random', 'const n = Math.random();'],
      ['crypto', 'crypto.getRandomValues(new Uint8Array(4));'],
      ['console.', 'console.log(1);'],
      ['fetch(', "fetch('https://example.test');"],
      ['XMLHttpRequest', 'new XMLHttpRequest();'],
      ['localStorage', 'localStorage.setItem("a", "b");'],
      ['indexedDB', 'indexedDB.open("db");'],
      ['dexie', "import Dexie from 'dexie';"],
      ['LocalAdapter', 'new LocalAdapter();'],
      ['dangerouslySetInnerHTML', 'dangerouslySetInnerHTML={{ __html: x }}'],
      ['import.meta.env', 'if (import.meta.env.DEV) { render(); }'],
      ['dynamic import', "const m = await import('./x');"],
      ['node: import', "import fs from 'node:fs';"],
    ]) {
      assert.equal(violationLabels(payload).includes(label), true, `purity table missed ${label}`);
    }

    assert.deepEqual(importOffenders("import { x } from '@coach/shared';"), []);
    assert.deepEqual(importOffenders("import { x } from '@coach/storage';"), []);
    assert.deepEqual(importOffenders("import { x } from '../app/services';"), []);
    assert.deepEqual(importOffenders("import { useX } from 'react';"), []);
    assert.equal(importOffenders("import { x } from '@coach/shared/src/demo';").length, 1);
    assert.equal(importOffenders("import { x } from 'dexie';").length, 1);
    assert.equal(importOffenders("import { x } from '../dev/LoadDemoProfileStub';").length, 1);
    assert.equal(
      importOffenders("import { x } from '../../../../packages/shared/src/demo';").length,
      1,
    );

    assert.equal(URL_PATTERN.test('https://example.test'), true);
    assert.equal(URL_PATTERN.test('see www.example.test'), true);
    assert.equal(URL_PATTERN.test('tempo run 5x1km'), false);
    assert.equal(EMAIL_PATTERN.test('runner@example.test'), true);
    assert.equal(EMAIL_PATTERN.test('felt strong today'), false);

    assert.equal(pixelWidthOffenders('className="w-[500px]"').length, 1);
    assert.equal(pixelWidthOffenders('width: 375px').length, 1);
    assert.equal(pixelWidthOffenders('className="w-[320px]"').length, 0);
    assert.equal(
      stripComments('// fetch( and console.log\nconst a = 1;').includes('fetch('),
      false,
    );
    assert.equal(stripComments("const x = 'fetch(';").includes('fetch('), true);
  });
});
