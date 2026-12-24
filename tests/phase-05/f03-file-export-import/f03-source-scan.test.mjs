/**
 * F03 — static guards for FileExport, its posture and the barrel (AC-F03-10,
 * REQ-F03-8, REQ-F03-9, DR-65, DR-68, DR-69 B).
 *
 * Read-only structural pins the behavioural suites cannot express:
 *   - `packages/storage/src` is the exact 16-file flat set (F03 adds exactly
 *     `file-export{,.test}.ts`, DR-69 B: 14 -> 16);
 *   - the barrel re-exports `./file-export` and still has no `PACKAGE_NAME`, no
 *     import and no default export;
 *   - `STORAGE_FILE_EXPORT_PENDING` is gone from every file, and only
 *     `file-export.ts` computes a checksum;
 *   - the import allowlist is exact: relative modules plus `dexie` in the four
 *     modules that need it, `fake-indexeddb` only in colocated tests, never
 *     `fake-indexeddb/auto`, `@coach/*`, `node:*`, `zod` or `require()`;
 *   - purity/privacy: no `console`, network, clock, randomness, `navigator`,
 *     browser storage, filesystem or HTML sink — with `crypto.subtle` positively
 *     pinned as the single sanctioned randomness-free hash access in
 *     `file-export.ts` and no `node:crypto` anywhere;
 *   - `apps/web` stays untouched: F03 ships no UI and no adapter wiring.
 *
 * Deterministic, no network. Run: node --test tests/phase-05/f03-file-export-import
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const STORAGE_DIR = join(REPO_ROOT, 'packages', 'storage');
const STORAGE_SRC = join(STORAGE_DIR, 'src');
const WEB_SRC = join(REPO_ROOT, 'apps', 'web', 'src');
const QA_DIR = join(REPO_ROOT, 'tests', 'phase-05', 'f03-file-export-import');

const COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
];

const PRODUCTION_MODULES = [
  'adapter.ts',
  'file-export.ts',
  'index.ts',
  'local-adapter.ts',
  'merge.ts',
  'migrations.ts',
  'schema.ts',
  'types.ts',
];

const COLOCATED_TESTS = [
  'adapter.test.ts',
  'file-export.test.ts',
  'index.test.ts',
  'local-adapter.test.ts',
  'merge.test.ts',
  'migrations.test.ts',
  'schema.test.ts',
  'types.test.ts',
];

/** The exact flat `src` set: 16 files at F03 (DR-69 B, 14 -> 16). */
const EXACT_SRC_SET = [...PRODUCTION_MODULES, ...COLOCATED_TESTS].sort();

/** `dexie` is allowed in exactly these four modules (DR-69 B). */
const DEXIE_MODULES = ['file-export.ts', 'local-adapter.ts', 'migrations.ts', 'schema.ts'];

/** The seven modules the barrel must re-export (six from F01/F02 plus file-export). */
const BARREL_MODULES = [
  'types',
  'adapter',
  'merge',
  'schema',
  'migrations',
  'local-adapter',
  'file-export',
];

/** The five new runtime names F03 adds (card §Interface Contract: 12 -> 16). */
const NEW_EXPORTS = [
  'ImportValidationError',
  'canonicalExportJson',
  'checksumOf',
  'exportAll',
  'importAll',
];

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const readRaw = (path) => readFileSync(path, 'utf8');
const readSource = (path) => stripComments(readRaw(path));
const modulePath = (name) => join(STORAGE_SRC, name);

/** Every entry directly under `packages/storage/src`. */
function srcEntries() {
  return readdirSync(STORAGE_SRC, { withFileTypes: true })
    .map((entry) => ({ name: entry.name, isDirectory: entry.isDirectory() }))
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
}

/** Every import/export specifier declared by a module. */
function importSpecifiers(path) {
  const code = readSource(path);

  return [
    ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
    ...code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
  ].map((match) => match[1]);
}

/** Every file below `dir` (recursive), as repo-relative POSIX paths. */
function listFiles(dir) {
  if (!existsSync(dir)) {
    return [];
  }

  const files = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFiles(path));
    } else {
      files.push(relative(REPO_ROOT, path).split('\\').join('/'));
    }
  }

  return files.sort();
}

describe('layout — the exact 16-file src set (DR-69 B: 14 -> 16)', () => {
  it('is flat and holds exactly the contracted files', () => {
    const entries = srcEntries();

    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory).map((entry) => entry.name),
      [],
      'packages/storage/src must stay flat',
    );
    assert.deepStrictEqual(
      entries.map((entry) => entry.name),
      EXACT_SRC_SET,
    );
    assert.equal(EXACT_SRC_SET.length, 16);
  });

  it('every file is TypeScript', () => {
    for (const entry of srcEntries()) {
      assert.ok(entry.name.endsWith('.ts'), `unexpected non-TypeScript file: ${entry.name}`);
    }
  });

  it('the file-export module and its colocated test exist and assert with expect()', () => {
    for (const name of ['file-export.ts', 'file-export.test.ts']) {
      assert.ok(existsSync(modulePath(name)), `missing packages/storage/src/${name}`);
    }
    for (const name of COLOCATED_TESTS) {
      assert.match(readRaw(modulePath(name)), /expect\s*\(/, `${name} must assert with expect()`);
    }
  });
});

describe('AC-F03-9 / REQ-F03-8 — the placeholder is removed everywhere', () => {
  it('no file in packages/storage/src mentions STORAGE_FILE_EXPORT_PENDING', () => {
    for (const name of EXACT_SRC_SET) {
      assert.equal(
        readRaw(modulePath(name)).includes('STORAGE_FILE_EXPORT_PENDING'),
        false,
        `${name} must not mention STORAGE_FILE_EXPORT_PENDING (REQ-F03-8)`,
      );
    }
  });

  it('no file in packages/storage/src still carries the F01 placeholder message', () => {
    for (const name of EXACT_SRC_SET) {
      assert.equal(
        readRaw(modulePath(name)).includes('FileExport is delivered in Phase 5 F03'),
        false,
        `${name} must not carry the retired placeholder message`,
      );
    }
  });

  it('local-adapter delegates export/import to the FileExport module', () => {
    const code = readSource(modulePath('local-adapter.ts'));

    assert.match(code, /from\s+['"]\.\/file-export['"]/, 'local-adapter must import ./file-export');
    assert.match(code, /\bexportAll\s*\(/, 'export() must delegate to exportAll');
    assert.match(code, /\bimportAll\s*\(/, 'import() must delegate to importAll');
    assert.equal(
      /throw\s+new\s+Error\s*\(\s*STORAGE_FILE_EXPORT_PENDING/.test(code),
      false,
      'the placeholder throw must be gone',
    );
  });
});

describe('card §Interface Contract — the file-export module surface', () => {
  const code = readSource(modulePath('file-export.ts'));

  it('declares ImportValidationError as an exported class carrying issues', () => {
    assert.match(code, /export\s+class\s+ImportValidationError\s+extends\s+Error/);
    assert.match(code, /\bissues\b/);
    assert.match(code, /\bissues\s*:\s*(?:readonly\s+)?string\[\]/);
  });

  it('declares every contracted name', () => {
    assert.match(code, /export\s+function\s+canonicalExportJson\s*\(/);
    assert.match(code, /export\s+(?:async\s+)?function\s+checksumOf\s*\(/);
    assert.match(code, /export\s+(?:interface|type)\s+ImportOptions\b/);
    assert.match(code, /export\s+(?:async\s+)?function\s+exportAll\s*\(/);
    assert.match(code, /export\s+(?:async\s+)?function\s+importAll\s*\(/);
  });

  it('validates with fail-closed field paths and the sha256: prefix', () => {
    assert.match(code, /'sha256:'/, "the checksum must be typed with the 'sha256:' prefix");
    assert.match(code, /ImportValidationError/);
    assert.equal(
      /forward\s+migration/i.test(code),
      false,
      'no forward migration is implemented (a newer schemaVersion is rejected)',
    );
  });

  it('no other module computes a checksum', () => {
    for (const name of [
      'adapter.ts',
      'local-adapter.ts',
      'merge.ts',
      'migrations.ts',
      'schema.ts',
    ]) {
      const other = readSource(modulePath(name));

      assert.equal(/\bchecksum\b/.test(other), false, `${name} must not compute a checksum`);
      assert.equal(/\bsha256\b/i.test(other), false, `${name} must not hash anything`);
    }
    // types.ts keeps only the ExportBlob field declaration (the Phase-02 shape).
    assert.deepStrictEqual(readSource(modulePath('types.ts')).match(/\bchecksum\b[^;\n]*/g) ?? [], [
      'checksum: string',
    ]);
  });
});

describe('REQ-F03-8 — the barrel re-exports ./file-export', () => {
  const barrelSource = readSource(modulePath('index.ts'));

  it('contains only relative re-export lines', () => {
    const lines = readRaw(modulePath('index.ts'))
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0 && !line.startsWith('//'));

    assert.ok(lines.length > 0, 'the barrel must re-export the package modules');
    for (const line of lines) {
      assert.match(
        line,
        /^export\s+(?:\*(?:\s+as\s+\w+)?|\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
        `index.ts must only re-export relative modules, found: ${line}`,
      );
    }
  });

  it('re-exports exactly the seven modules, ./file-export included', () => {
    assert.deepStrictEqual(importSpecifiers(modulePath('index.ts')).sort(), [
      './adapter',
      './file-export',
      './local-adapter',
      './merge',
      './migrations',
      './schema',
      './types',
    ]);
    for (const module of BARREL_MODULES) {
      assert.ok(
        new RegExp(`['"]\\./${module}['"]`).test(barrelSource),
        `the barrel must re-export ./${module}`,
      );
    }
  });

  it('carries no PACKAGE_NAME, no import statement and no default export', () => {
    assert.equal(/PACKAGE_NAME/.test(barrelSource), false, 'PACKAGE_NAME must stay retired');
    assert.equal(/^\s*import\s/m.test(barrelSource), false, 'the barrel must not import anything');
    assert.equal(/\bexport\s+default\b/.test(barrelSource), false, 'must not default-export');
  });

  it('exports the five new names from the module', () => {
    const raw = readRaw(modulePath('file-export.ts'));

    for (const name of NEW_EXPORTS) {
      assert.equal(
        raw.includes(`export class ${name}`) ||
          raw.includes(`export function ${name}`) ||
          raw.includes(`export async function ${name}`),
        true,
        `file-export.ts must export ${name}`,
      );
    }
  });
});

describe('REQ-F03-9 — the import allowlist is exact', () => {
  it('production modules import only relative modules, plus dexie where allowed', () => {
    for (const name of PRODUCTION_MODULES) {
      for (const specifier of importSpecifiers(modulePath(name))) {
        if (specifier.startsWith('.')) {
          continue;
        }
        assert.equal(specifier, 'dexie', `${name} must not import "${specifier}"`);
        assert.ok(
          DEXIE_MODULES.includes(name),
          `${name} must not import dexie (only ${DEXIE_MODULES.join(', ')})`,
        );
      }
    }
  });

  it('the four Dexie modules really import dexie (positive pin)', () => {
    for (const name of DEXIE_MODULES) {
      assert.ok(importSpecifiers(modulePath(name)).includes('dexie'), `${name} must import dexie`);
    }
  });

  it('no production module imports fake-indexeddb or fake-indexeddb/auto', () => {
    for (const name of PRODUCTION_MODULES) {
      const specifiers = importSpecifiers(modulePath(name));

      assert.equal(specifiers.includes('fake-indexeddb'), false, `${name}: fake-indexeddb in src`);
      assert.equal(
        specifiers.includes('fake-indexeddb/auto'),
        false,
        `${name}: fake-indexeddb/auto in src`,
      );
    }
  });

  it('colocated tests may import only vitest, dexie and fake-indexeddb as bare modules', () => {
    const allowed = ['dexie', 'fake-indexeddb', 'vitest'];
    const ownsPackage = (specifier) =>
      allowed.some((pkg) => specifier === pkg || specifier.startsWith(`${pkg}/`));

    for (const name of COLOCATED_TESTS) {
      for (const specifier of importSpecifiers(modulePath(name))) {
        if (specifier.startsWith('.')) {
          continue;
        }
        assert.ok(
          ownsPackage(specifier),
          `${name} imports "${specifier}", outside {${allowed.join(', ')}}`,
        );
      }
      assert.equal(
        importSpecifiers(modulePath(name)).includes('fake-indexeddb/auto'),
        false,
        `${name} must not import the fake-indexeddb/auto global`,
      );
    }
  });

  it('no module imports @coach/*, a node builtin, zod or uses require()', () => {
    for (const name of [...PRODUCTION_MODULES, ...COLOCATED_TESTS]) {
      const code = readSource(modulePath(name));

      for (const specifier of importSpecifiers(modulePath(name))) {
        assert.equal(
          specifier.startsWith('@coach/'),
          false,
          `${name}: cross-package import "${specifier}"`,
        );
        assert.equal(specifier.startsWith('node:'), false, `${name}: node builtin "${specifier}"`);
        assert.equal(specifier === 'zod', false, `${name}: zod is not allowed here (DR-65)`);
      }
      assert.equal(/\brequire\s*\(/.test(code), false, `${name} must not use require()`);
      assert.equal(/from\s+['"]dexie-/i.test(code), false, `${name}: no other dexie-* package`);
    }
  });
});

describe('REQ-F03-9 — purity and privacy of packages/storage', () => {
  const FORBIDDEN = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bEventSource\b/, 'EventSource'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/\bnavigator\b/, 'navigator'],
    [/\bprocess\b/, 'process'],
    [/\bBuffer\b/, 'Buffer'],
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew\s+Date\s*\(\s*\)/, 'new Date() with no argument (clock read)'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bgetRandomValues\b/, 'getRandomValues'],
    [/\brandomUUID\b/, 'randomUUID'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
    [/\bPACKAGE_NAME\b/, 'PACKAGE_NAME placeholder'],
    [/\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bdangerouslySetInnerHTML\b/, 'HTML sink'],
    [/<\s*script/i, 'inline script tag'],
    [/https?:\/\//, 'a network origin'],
    [/API_KEY|SECRET|PASSWORD|AUTH_TOKEN|PRIVATE KEY/, 'a secret'],
    [/process\.env|import\.meta\.env/, 'an environment read'],
    [/\bnode:crypto\b|\bcreateHash\b|\bcreateHmac\b/, 'a node hashing import'],
    [/\brandomBytes\b|\brandomFillSync\b/, 'node randomness'],
  ];

  /**
   * The one host-clock read F01's card mandates (the injected-`now` default).
   * Pinned as one exact snippet in `local-adapter.ts` and neutralised before the
   * `FORBIDDEN` sweep, so a second bare `new Date()` still fails.
   */
  const SANCTIONED_CLOCK_DEFAULT = {
    'local-adapter.ts': /options\.now\s*\?\?\s*\(\(\)\s*=>\s*new Date\(\)\.toISOString\(\)\)/,
  };

  /**
   * The single sanctioned hash access: `crypto.subtle` in `file-export.ts` only
   * (the card's `crypto.subtle.digest` requirement, DR-68). It is neutralised
   * before the sweep, so a second `crypto` mention anywhere still fails.
   */
  const SANCTIONED_SUBTLE = {
    'file-export.ts': /crypto\s*\.\s*subtle/g,
  };

  const withoutSanctioned = (name) => {
    let code = readSource(modulePath(name));

    const clock = SANCTIONED_CLOCK_DEFAULT[name];
    if (clock !== undefined) {
      assert.equal(
        (code.match(new RegExp(clock.source, 'g')) ?? []).length,
        1,
        `${name} must declare the injected-now default exactly once`,
      );
      code = code.replace(clock, 'options.now');
    }

    const subtle = SANCTIONED_SUBTLE[name];
    if (subtle !== undefined) {
      assert.equal(
        (code.match(new RegExp(subtle.source, 'g')) ?? []).length >= 1,
        true,
        `${name} must reach crypto.subtle at least once`,
      );
      code = code.replace(new RegExp(subtle.source, 'g'), 'subtle');
    }

    return code;
  };

  it('reads the host clock only as the single contracted injected-now default', () => {
    for (const name of PRODUCTION_MODULES) {
      assert.equal(
        /\bnew\s+Date\s*\(\s*\)/.test(withoutSanctioned(name)),
        false,
        `${name} must not read the host clock with a bare new Date()`,
      );
    }
  });

  it('no production module logs, uses the network, randomness or code execution', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = withoutSanctioned(name);
      for (const [pattern, label] of FORBIDDEN) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    }
  });

  it('crypto is used only in file-export.ts, and only through the subtle digest API', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));

      if (name === 'file-export.ts') {
        // The card fixes `crypto.subtle` as the hash seam (browsers and Node 20+).
        assert.match(code, /\bcrypto\b/, 'file-export.ts must reach the crypto API');
        assert.equal(
          /crypto\s*\.\s*(?!subtle)/.test(code),
          false,
          'file-export.ts must not use any crypto API other than subtle',
        );
        assert.equal(
          /\bnode:crypto\b|\bcreateHash\b|\bcreateHmac\b|\brandomBytes\b|\brandomFillSync\b/.test(
            code,
          ),
          false,
          'file-export.ts must not use a node hashing or randomness API',
        );
        continue;
      }
      assert.equal(/\bcrypto\b/.test(code), false, `${name} must not touch crypto`);
    }
  });

  it('no production module uses an explicit any, a suppression or a dynamic import', () => {
    for (const name of PRODUCTION_MODULES) {
      const raw = readRaw(modulePath(name));
      const code = stripComments(raw);

      assert.equal(/:\s*any\b|\bas\s+any\b|<any>|any\[\]/.test(code), false, `${name}: any`);
      assert.equal(
        /@ts-ignore|@ts-expect-error|@ts-nocheck/.test(raw),
        false,
        `${name} must not suppress TypeScript errors`,
      );

      // `import(blob: ExportBlob)` is a typed member declaration, not an import
      // expression; neutralise it before pinning dynamic imports.
      const neutralised = code.replace(/\bimport\s*\(\s*[\w$]+\s*\??\s*:[^)]*\)/g, 'import-member');
      assert.equal(/\bimport\s*\(/.test(neutralised), false, `${name}: dynamic import`);
      assert.equal(/\bimport\s*\(\s*['"`]/.test(code), false, `${name}: dynamic import`);
    }
  });

  it('no production module requests persistent storage or leaks data to a host object', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));

      assert.equal(
        /navigator\.storage|\bpersist\s*\(/.test(code),
        false,
        `${name} must not request persistent storage`,
      );
      assert.equal(
        /window\.|document\.|globalThis\.[A-Za-z]*Storage/.test(code),
        false,
        `${name}: host object access`,
      );
    }
  });
});

describe('AC-F03-10 — no new dependency and no UI wiring', () => {
  const storageManifest = JSON.parse(readRaw(join(STORAGE_DIR, 'package.json')));

  it('packages/storage still declares exactly dexie (4.x) and fake-indexeddb (6.x)', () => {
    assert.deepStrictEqual(Object.keys(storageManifest.dependencies ?? {}), ['dexie']);
    assert.deepStrictEqual(Object.keys(storageManifest.devDependencies ?? {}), ['fake-indexeddb']);
    assert.match(storageManifest.dependencies.dexie, /^(\^|~)?4\.\d+\.\d+/);
    assert.match(storageManifest.devDependencies['fake-indexeddb'], /^(\^|~)?6\.\d+\.\d+/);
    assert.equal(storageManifest.peerDependencies, undefined);
    assert.equal(storageManifest.optionalDependencies, undefined);
  });

  it('apps/web imports no FileExport, and the storage link only where DR-74 pins it', () => {
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A items 3-5, DR-76 item
    // 2): Phase 06 legitimately imports the Phase 05 adapter through the
    // `@coach/storage` workspace link. The blanket ban becomes an exact file
    // set; the file-export tokens stay forbidden everywhere in the web app, so
    // F03's "no UI wiring" property is preserved and tightened.
    // Phase 07 QA-only re-pin (B-07-14 class, exact additive): F01's review seam
    // (`apps/web/src/reviews/services.tsx`, `store.ts`, colocated `store.test.ts`)
    // consumes the same link; every earlier entry stays and any other importer fails.
    const storageImporters = [];
    for (const file of listFiles(WEB_SRC)) {
      const source = readFileSync(join(REPO_ROOT, file), 'utf8');

      for (const token of [
        'file-export',
        'exportAll',
        'importAll',
        'canonicalExportJson',
        'checksumOf',
      ]) {
        assert.equal(source.includes(token), false, `${file} must not reference ${token} (F03)`);
      }

      if (source.includes('@coach/storage')) {
        storageImporters.push(file);
      }
    }

    // Phase 10 F02 QA-only re-pin (DR-127 C, exact additive): the three new F02 calendar/Plan test files import `@coach/storage`; every earlier entry stays and any other importer still fails.
    assert.deepStrictEqual(storageImporters.sort(), [
      'apps/web/src/App.test.tsx',
      'apps/web/src/advice/store.ts',
      'apps/web/src/app/services.test.tsx',
      'apps/web/src/app/services.tsx',
      'apps/web/src/app/useResource.test.tsx',
      'apps/web/src/calendar/IcsDownloadButton.test.tsx',
      'apps/web/src/calendar/planIcsExport.test.ts',
      'apps/web/src/dashboard/fixtures.ts',
      'apps/web/src/dashboard/records.ts',
      'apps/web/src/demoData/LoadDemoDataButton.test.tsx',
      'apps/web/src/demoData/loadDemoData.test.ts',
      'apps/web/src/demoData/loadDemoData.ts',
      'apps/web/src/import/activityStore.test.ts',
      'apps/web/src/import/activityStore.ts',
      'apps/web/src/onboarding/store.ts',
      'apps/web/src/reviews/services.tsx',
      'apps/web/src/reviews/store.test.ts',
      'apps/web/src/reviews/store.ts',
      'apps/web/src/routes/PlanPage.test.tsx',
      'apps/web/src/routes/SettingsPage.test.tsx',
      'apps/web/src/routes/SettingsPage.tsx',
      'apps/web/src/routes/pages.test.tsx',
      'apps/web/src/storage/localDb.ts',
    ]);
  });

  it('all fourteen collection names are still contracted in types.ts', () => {
    const typesSource = readSource(modulePath('types.ts'));

    for (const collection of COLLECTIONS) {
      assert.match(
        typesSource,
        new RegExp(`\\|\\s*'${collection}'`),
        `CollectionName must include '${collection}'`,
      );
    }
  });
});

describe('REQ-F03-9 — no skipped, focused or todo test in this feature', () => {
  const MARKERS = /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\.fails\b/;

  it('the colocated storage tests hold no skip/only/todo marker', () => {
    for (const name of COLOCATED_TESTS) {
      assert.equal(
        MARKERS.test(readRaw(modulePath(name))),
        false,
        `${name} contains a skipped/focused/todo test`,
      );
    }
  });

  it('the QA F03 acceptance files hold no skip/only/todo marker', () => {
    for (const name of readdirSync(QA_DIR).sort()) {
      if (!/\.test\.(?:ts|mjs)$/.test(name)) {
        continue;
      }
      // This scan holds the markers themselves, so it is its own only exception.
      if (name === 'f03-source-scan.test.mjs') {
        continue;
      }
      assert.equal(
        MARKERS.test(readFileSync(join(QA_DIR, name), 'utf8')),
        false,
        `${name} contains a skipped/focused/todo test`,
      );
    }
  });
});
