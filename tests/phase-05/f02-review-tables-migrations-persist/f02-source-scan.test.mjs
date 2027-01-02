/**
 * F02 — static guards for the review tables, the v1→v2 registry, the persist
 * helper and the Settings banner (AC-F02-11, REQ-F02-8, DR-67, DR-69 B).
 *
 * Read-only structural pins the behavioural suites cannot express:
 *   - `packages/storage/src` is the exact 16-file flat set (F02 added no file;
 *     F03 adds `file-export{,.test}.ts`);
 *   - the review names live in `types.ts` in the contracted order, and the barrel
 *     still re-exports the same six modules;
 *   - the import allowlist is unchanged: relative modules plus `dexie` only in the
 *     three modules that need it, `fake-indexeddb` only in colocated tests, and
 *     never `fake-indexeddb/auto`, `@coach/*`, `node:*`, `zod` or `require()`;
 *   - purity/privacy: no `console`, network, clock, randomness, `navigator`,
 *     browser storage or HTML sink in `packages/storage/src`;
 *   - no F03 work: no `file-export.ts`, no export/import symbols, and the F01
 *     placeholder is still the only export path;
 *   - `apps/web/src/storage/persist.ts` is the only `navigator.storage` consumer,
 *     the Settings page renders one `role="status"` region with the fixed text,
 *     and `apps/web` still imports neither `dexie` nor `@coach/storage`.
 *
 * Deterministic, no network. Run: node --test tests/phase-05/f02-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const STORAGE_DIR = join(REPO_ROOT, 'packages', 'storage');
const STORAGE_SRC = join(STORAGE_DIR, 'src');
const WEB_SRC = join(REPO_ROOT, 'apps', 'web', 'src');
const QA_DIR = join(REPO_ROOT, 'tests', 'phase-05', 'f02-review-tables-migrations-persist');

const BASE_COLLECTIONS = [
  'profile',
  'plans',
  'activities',
  'laps',
  'strength',
  'advice',
  'adjustments',
  'settings',
  'syncQueue',
];

const REVIEW_COLLECTIONS = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
];

const ALL_COLLECTIONS = [...BASE_COLLECTIONS, ...REVIEW_COLLECTIONS];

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

/** The exact flat `src` set: 16 files at F03 (DR-69 B: 14 -> 16). */
const EXACT_SRC_SET = [...PRODUCTION_MODULES, ...COLOCATED_TESTS].sort();

/** `dexie` is allowed in exactly these four modules (DR-69 B). */
const DEXIE_MODULES = ['file-export.ts', 'local-adapter.ts', 'migrations.ts', 'schema.ts'];

/** The seven modules the barrel must re-export (F03 adds ./file-export). */
const BARREL_MODULES = [
  'types',
  'adapter',
  'merge',
  'schema',
  'migrations',
  'local-adapter',
  'file-export',
];

const STORE_INDEX_STRING = 'id, updatedAt, deletedAt';

const BANNER_TEXT =
  'Storage permission was denied. Your data stays on this device, but the browser may clear it.';

const PERSIST_FILE = join(WEB_SRC, 'storage', 'persist.ts');
const SETTINGS_PAGE = join(WEB_SRC, 'routes', 'SettingsPage.tsx');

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

/** The string elements of `export const <name> = [ ... ]`, in source order. */
function arrayLiteralElements(source, name) {
  const declaration = source.indexOf(`export const ${name}`);
  assert.notEqual(declaration, -1, `${name} must be declared as an exported const`);

  // Start after the `=` so the `[]` of the `CollectionName[]` annotation (which
  // sits before the assignment) is never mistaken for the array literal.
  const assignment = source.indexOf('=', declaration);
  assert.notEqual(assignment, -1, `${name} must be assigned`);

  const start = source.indexOf('[', assignment);
  assert.notEqual(start, -1, `${name} must be an array literal`);

  let depth = 0;
  let end = -1;
  for (let index = start; index < source.length; index += 1) {
    if (source[index] === '[') depth += 1;
    if (source[index] === ']') {
      depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
  }

  assert.notEqual(end, -1, `${name} array literal must close`);

  return [...source.slice(start + 1, end).matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

/** Non-test source files under `apps/web/src`, as `apps/web/src`-relative paths. */
function webSourceFiles() {
  return listFiles(WEB_SRC)
    .filter((file) => !/\.test\.[cm]?[jt]sx?$/.test(file))
    .map((file) => file.replace('apps/web/src/', ''));
}

describe('layout — `packages/storage/src` holds the exact 16-file set at F03 (DR-69 B)', () => {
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
  });

  it('F03 adds its file-export pair and no persist helper inside packages/storage', () => {
    const names = srcEntries().map((entry) => entry.name);

    assert.equal(names.includes('file-export.ts'), true, 'F03 delivers file-export.ts here');
    assert.equal(names.includes('file-export.test.ts'), true, 'F03 delivers its colocated test');
    assert.equal(
      names.some((name) => /persist/i.test(name)),
      false,
      'the persist helper belongs to apps/web (F02)',
    );
  });

  it('every colocated test asserts with expect()', () => {
    for (const name of COLOCATED_TESTS) {
      assert.match(readRaw(modulePath(name)), /expect\s*\(/, `${name} must assert with expect()`);
    }
  });
});

describe('AC-F02-1 — the review names live in types.ts in the contracted order', () => {
  const typesSource = readSource(modulePath('types.ts'));

  it('COLLECTION_NAMES lists the nine base names then the five review names', () => {
    assert.deepStrictEqual(arrayLiteralElements(typesSource, 'COLLECTION_NAMES'), ALL_COLLECTIONS);
  });

  it('REVIEW_COLLECTION_NAMES lists exactly the five review names', () => {
    assert.deepStrictEqual(
      arrayLiteralElements(typesSource, 'REVIEW_COLLECTION_NAMES'),
      REVIEW_COLLECTIONS,
    );
  });

  it('the CollectionName union declares all fourteen names', () => {
    for (const collection of ALL_COLLECTIONS) {
      assert.match(
        typesSource,
        new RegExp(`\\|\\s*'${collection}'`),
        `CollectionName must include '${collection}'`,
      );
    }
  });

  it('both constants are frozen (Object.freeze) and typed readonly', () => {
    for (const name of ['COLLECTION_NAMES', 'REVIEW_COLLECTION_NAMES']) {
      assert.match(
        typesSource,
        new RegExp(`export const ${name}: readonly CollectionName\\[\\] = Object\\.freeze\\(`),
        `${name} must be a frozen readonly CollectionName[]`,
      );
    }
  });

  it('no other production module re-declares a review collection name list', () => {
    for (const name of PRODUCTION_MODULES) {
      if (name === 'types.ts') {
        continue;
      }

      assert.equal(
        /export const REVIEW_COLLECTION_NAMES/.test(readSource(modulePath(name))),
        false,
        `${name} must not re-implement REVIEW_COLLECTION_NAMES`,
      );
    }
  });
});

describe('AC-F02-2 / AC-F02-3 — schema and registry pins', () => {
  const schemaSource = readSource(modulePath('schema.ts'));
  const migrationsSource = readSource(modulePath('migrations.ts'));

  it('schema.ts declares STORAGE_SCHEMA_VERSION = 2 exactly once', () => {
    // `[^\s;]+` (not `\S+`) so the statement terminator Prettier mandates is not
    // swallowed into the captured value: the pin is the value, not the semicolon.
    const declarations = schemaSource.match(/STORAGE_SCHEMA_VERSION\s*=\s*([^\s;]+)/g) ?? [];

    assert.deepStrictEqual(declarations, ['STORAGE_SCHEMA_VERSION = 2']);
  });

  it('schema.ts keeps the store index string for every collection', () => {
    assert.ok(
      schemaSource.includes(`'${STORE_INDEX_STRING}'`),
      `schema.ts must contain the store string '${STORE_INDEX_STRING}'`,
    );
  });

  it('schema.ts validates the registry with a RangeError naming the version', () => {
    assert.match(schemaSource, /RangeError/);
    assert.match(schemaSource, /STORAGE_SCHEMA_VERSION/);
    assert.match(
      schemaSource,
      /RangeError[\s\S]{0,200}?[Vv]ersion/,
      'the guard message must name the offending version',
    );
    // The guard must consult the store map (a version in range without a map is
    // an error, not a silent skip). The pin is "the map is used by more than its
    // own declaration", so any iteration/aliasing shape the developer picks is
    // accepted while a guard that never looks at a store map still fails.
    assert.ok(
      (schemaSource.match(/STORAGE_STORES_BY_VERSION/g) ?? []).length >= 2,
      'the guard must consult the store map (a missing map is an error, not a silent skip)',
    );
  });

  it('migrations.ts exports only STORAGE_MIGRATIONS and registers version 2', () => {
    assert.match(migrationsSource, /export const STORAGE_MIGRATIONS/);
    assert.equal(
      /export\s+(?:function|const|let|var)\s+applyMigrations\b/.test(migrationsSource),
      false,
      'applyMigrations must not be exported',
    );
    assert.match(migrationsSource, /(?:\[2\]|2:)/, 'version 2 must be registered');
  });

  it('schema.ts chains the registry through applySchema (never a hard-coded no-op)', () => {
    assert.match(schemaSource, /applySchema/);
    assert.match(schemaSource, /STORAGE_MIGRATIONS/);
    assert.match(schemaSource, /\.upgrade\s*\(/);
  });
});

describe('REQ-F02-1 — the barrel still re-exports the same six modules', () => {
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

  it('re-exports exactly ./types, ./adapter, ./merge, the three F01 modules and F03 ./file-export', () => {
    assert.deepStrictEqual(importSpecifiers(modulePath('index.ts')).sort(), [
      './adapter',
      // F03 (DR-69 B, QA-only, pre-authorized, exact): the FileExport module joins
      // the barrel; still an exact list, so a missing or extra module fails.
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
});

describe('REQ-F02-8 — import allowlist is unchanged', () => {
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

  it('the three Dexie modules really import dexie (positive pin)', () => {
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
    }
  });

  it('the upgrade test opens a genuine v1 database (raw Dexie with the v1 store map)', () => {
    const migrationsTest = readSource(modulePath('migrations.test.ts'));

    assert.match(
      migrationsTest,
      /version\s*\(\s*1\s*\)/,
      'the upgrade test must build a v1 database',
    );
    assert.match(migrationsTest, /IDBFactory/, 'the upgrade test must use a fresh IDBFactory');
    assert.match(migrationsTest, /applySchema/, 'the upgrade test must reopen through applySchema');
  });
});

describe('REQ-F02-8 — purity and privacy of `packages/storage`', () => {
  const FORBIDDEN = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/\bnavigator\b/, 'navigator'],
    [/\bprocess\b/, 'process'],
    [/\bBuffer\b/, 'Buffer'],
    [/\brequire\s*\(/, 'require('],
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
   * F03 (DR-68): the FileExport module hashes the canonical JSON through
   * `crypto.subtle`. The single access is pinned as one exact snippet in
   * `file-export.ts` and neutralised before the `FORBIDDEN` sweep, so any second
   * `crypto` mention — or any other crypto API — still fails.
   */
  const SANCTIONED_SUBTLE = {
    'file-export.ts': /crypto\s*\.\s*subtle/,
  };

  const withoutSanctionedClockDefault = (name) => {
    const code = readSource(modulePath(name));
    const sanctioned = SANCTIONED_CLOCK_DEFAULT[name];
    if (sanctioned === undefined) {
      return code;
    }
    assert.equal(
      (code.match(new RegExp(sanctioned.source, 'g')) ?? []).length,
      1,
      `${name} must declare the injected-now default exactly once`,
    );
    return code.replace(sanctioned, 'options.now');
  };

  const withoutSanctioned = (name) => {
    const code = withoutSanctionedClockDefault(name);
    const subtle = SANCTIONED_SUBTLE[name];
    if (subtle === undefined) {
      return code;
    }
    assert.equal(
      (code.match(new RegExp(subtle.source, 'g')) ?? []).length >= 1,
      true,
      `${name} must reach crypto.subtle at least once (DR-68)`,
    );
    return code.replace(new RegExp(subtle.source, 'g'), 'subtle');
  };

  it('reaches crypto.subtle only in file-export.ts', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));

      if (name === 'file-export.ts') {
        assert.match(code, /crypto\s*\.\s*subtle/);
        assert.equal(
          /crypto\s*\.\s*(?!subtle)/.test(code),
          false,
          'file-export.ts must not use any other crypto API',
        );
        continue;
      }
      assert.equal(/\bcrypto\b/.test(code), false, `${name} must not touch crypto (F03)`);
    }
  });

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

      // `import(blob: ExportBlob)` is a typed member declaration, not an
      // import expression; neutralise it before pinning dynamic imports.
      const neutralised = code.replace(/\bimport\s*\(\s*[\w$]+\s*\??\s*:[^)]*\)/g, 'import-member');
      assert.equal(/\bimport\s*\(/.test(neutralised), false, `${name}: dynamic import`);
      assert.equal(/\bawait\s+import\s*\(/.test(code), false, `${name}: dynamic import`);
      assert.equal(/\bimport\s*\(\s*['"`]/.test(code), false, `${name}: dynamic import`);
    }
  });

  it('no production module requests persistent storage (the helper lives in apps/web)', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));

      assert.equal(
        /navigator\.storage|\bpersist\s*\(/.test(code),
        false,
        `${name} must not request persistent storage`,
      );
    }
  });
});

describe('REQ-F03-8 — FileExport is delivered (the F02 absence pin, inverted positively)', () => {
  it('the file-export module owns the export/import surface and the checksum', () => {
    const code = readSource(modulePath('file-export.ts'));

    for (const token of ['canonicalExportJson', 'checksumOf', 'exportAll', 'importAll']) {
      assert.equal(code.includes(token), true, `file-export.ts must declare ${token}`);
    }
    assert.match(code, /ImportValidationError/);
    assert.match(code, /\bsha256\b|subtle\.digest/i, 'file-export.ts must hash the canonical form');
  });

  it('no other production module computes a checksum or hashes anything', () => {
    for (const name of PRODUCTION_MODULES) {
      if (name === 'file-export.ts') {
        continue;
      }
      const code = readSource(modulePath(name));

      // `ExportBlob.checksum: string` is the untouched Phase-02 shape: only that
      // bare declaration survives, and only in types.ts. Any computation, default,
      // argument, return or any `checksum` mention in another module still fails.
      if (name === 'types.ts') {
        assert.deepStrictEqual(
          code.match(/\bchecksum\b[^;\n]*/g) ?? [],
          ['checksum: string'],
          'types.ts may only declare the ExportBlob.checksum field',
        );
      } else {
        assert.equal(/\bchecksum\b/.test(code), false, `${name} must not compute a checksum`);
      }
      assert.equal(
        /\bsha256\b|\bcreateHash\b|subtle\.digest/i.test(code),
        false,
        `${name} must not hash anything`,
      );
    }
  });

  it('local-adapter delegates both members to the FileExport module (F03, REQ-F03-8)', () => {
    const localAdapter = readSource(modulePath('local-adapter.ts'));

    assert.equal(
      /STORAGE_FILE_EXPORT_PENDING/.test(localAdapter),
      false,
      'the F01 placeholder constant must be gone',
    );
    assert.match(localAdapter, /from\s+['"]\.\/file-export['"]/);
    assert.match(localAdapter, /\bexportAll\s*\(/);
    assert.match(localAdapter, /\bimportAll\s*\(/);
  });
});

describe('AC-F02-11 / DR-10 — the persist helper is the only navigator.storage consumer', () => {
  it('exactly one non-test file under apps/web/src reads navigator.storage', () => {
    const consumers = webSourceFiles().filter((file) =>
      /navigator\s*\??\.\s*storage/.test(readSource(join(WEB_SRC, file))),
    );

    assert.deepStrictEqual(consumers, ['storage/persist.ts']);
  });

  it('exactly one non-test file references the persist helper', () => {
    const referrers = webSourceFiles().filter((file) =>
      /requestPersistentStorage/.test(readSource(join(WEB_SRC, file))),
    );

    // The definition module necessarily names its own export; the pin is "one
    // definition + exactly one consumer", so a second caller still fails.
    assert.deepStrictEqual(referrers, ['routes/SettingsPage.tsx', 'storage/persist.ts']);
  });

  it('apps/web reaches the storage package only through the DR-74 link', () => {
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A items 3-5 / §D, DR-76
    // item 2): Phase 06 legitimately consumes the Phase 05 adapter through the
    // `@coach/storage` workspace link. `dexie` stays unimportable from the web
    // app, and the importing files are pinned exactly, so nothing may widen.
    // Phase 07 QA-only re-pin (B-07-14 class, exact additive): F01's review seam
    // (`apps/web/src/reviews/services.tsx`, `store.ts`, colocated `store.test.ts`)
    // consumes the same link; every earlier entry stays and any other importer fails.
    const storageImporters = [];
    for (const file of listFiles(WEB_SRC)) {
      const source = readFileSync(join(REPO_ROOT, file), 'utf8');

      assert.equal(source.includes('dexie'), false, `${file} must not reference dexie directly`);

      if (source.includes('@coach/storage')) {
        storageImporters.push(file);
      }
    }

    // Phase 09 F02 QA-only re-pin (DR-110 B / DR-111 C, exact additive): the
    // onboarding/Fitness persistence module reads and writes `profile` and
    // `plans` through the same `@coach/storage` link; every earlier entry stays
    // and any other importer still fails.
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
});

describe('AC-F02-8 / REQ-F02-6 — persist.ts posture', () => {
  const code = readSource(PERSIST_FILE);
  const imports = importSpecifiers(PERSIST_FILE);

  it('exists and exports requestPersistentStorage', () => {
    assert.ok(existsSync(PERSIST_FILE), 'apps/web/src/storage/persist.ts must exist');
    assert.match(code, /export\s+(?:async\s+)?function\s+requestPersistentStorage\s*\(/);
  });

  it('imports nothing external and no workspace package', () => {
    for (const specifier of imports) {
      assert.equal(specifier.startsWith('@coach/'), false, `persist.ts imports ${specifier}`);
      assert.equal(specifier.startsWith('node:'), false, `persist.ts imports ${specifier}`);
      assert.equal(
        ['dexie', 'zod', 'fake-indexeddb'].includes(specifier),
        false,
        `persist.ts must not import ${specifier}`,
      );
    }
  });

  it('forbids console, network, browser storage, clocks, randomness and HTML sinks', () => {
    const forbidden = [
      [/\bconsole\s*\./, 'console'],
      [/\bfetch\s*\(/, 'fetch'],
      [/\bXMLHttpRequest\b|\bWebSocket\b|\bEventSource\b|\bsendBeacon\b/, 'network transport'],
      [/\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|\bdocument\.cookie\b/, 'browser storage'],
      [/\bDate\.now\b|\bnew\s+Date\s*\(/, 'a clock'],
      [/\bMath\.random\b|\bcrypto\b/, 'randomness'],
      [/\bdangerouslySetInnerHTML\b|\binnerHTML\b/, 'an HTML sink'],
      [/\buserAgent\b|\bgeolocation\b/, 'a fingerprinting API'],
    ];

    for (const [pattern, label] of forbidden) {
      assert.equal(pattern.test(code), false, `persist.ts must not use ${label}`);
    }
  });

  it('reads navigator.storage defensively and returns a string result', () => {
    assert.match(code, /navigator\s*\??\.\s*storage/, 'must read navigator.storage');
    assert.match(
      code,
      /typeof\s+[^;\n]{0,80}[!=]==?\s*'function'/,
      'must type-check persist before calling it',
    );
    assert.match(code, /'granted'/);
    assert.match(code, /'denied'/);
    assert.match(code, /'unavailable'/);
  });

  it('is the only new file: no other storage helper module was added to apps/web', () => {
    const files = listFiles(join(WEB_SRC, 'storage')).map((file) => file.split('/').pop());

    // Phase 06 QA-only re-pin (pre-authorised, DR-74 §A item 3 / DR-76 item 2):
    // F01 adds the browser adapter factory `localDb.ts` (+ its colocated test)
    // next to the Phase 05 `persist` helper. The directory is still pinned
    // exhaustively, so no third helper may appear.
    assert.deepStrictEqual(files, [
      'localDb.test.ts',
      'localDb.ts',
      'persist.test.ts',
      'persist.ts',
    ]);
  });
});

describe('AC-F02-9 / AC-F02-10 — Settings page pins', () => {
  const raw = readRaw(SETTINGS_PAGE);
  const code = stripComments(raw);

  it('renders the one persistence status region plus the real action status regions', () => {
    const regions = raw.match(/role=(?:"status"|'status'|\{\s*['"]status['"]\s*\})/g) ?? [];

    // Phase 09 F01 re-pin (DR-110 / DR-111 C, QA-owned, exact and stricter): the
    // real Settings screen keeps the single persistence denial region
    // (`storageDenied`, role="status") and adds one success status per action
    // (export, import, delete-all, units, timezone) — six literal status regions
    // in source; the dynamic one-at-a-time projection is pinned by
    // `f02-persist-banner.test.mjs`.
    assert.equal(regions.length, 6, 'one persistence denial + five action success status regions');
    assert.match(
      code,
      /role="status"[\s\S]{0,160}UI_TRANSLATION_EN\.settings\.storageDenied/,
      'the persistence denial region must render the translated banner text',
    );
  });

  it(`carries the fixed banner text exactly once, byte-identical, in the Phase 9 translation`, () => {
    const occurrences = webSourceFiles().filter((file) =>
      readSource(join(WEB_SRC, file)).includes(BANNER_TEXT),
    );

    assert.deepStrictEqual(occurrences, ['ui/translation.ts']);
    assert.equal(
      readSource(join(WEB_SRC, 'ui', 'translation.ts')).split(BANNER_TEXT).length - 1,
      1,
    );
    assert.equal(readSource(SETTINGS_PAGE).split(BANNER_TEXT).length - 1, 0);
    assert.match(
      code,
      /storageDenied/,
      'SettingsPage must render the translated persist-denied banner',
    );
  });

  it('renders the banner text as literal text, never as HTML', () => {
    assert.equal(
      /dangerouslySetInnerHTML|\.innerHTML\b/.test(code),
      false,
      'the banner must be a JSX text node, never injected HTML',
    );
    assert.equal(/<\s*script/i.test(code), false, 'no inline script');
  });

  it('consumes the persist helper and requests it from an effect (mount-once seam)', () => {
    assert.match(
      code,
      /from\s+['"][^'"]*storage\/persist['"]/,
      'SettingsPage must import the persist helper from storage/persist',
    );
    assert.match(code, /useEffect\s*\(/, 'persistence must be requested from an effect');
    assert.equal(
      /navigator\s*\??\.\s*storage/.test(code),
      false,
      'SettingsPage must not read navigator.storage itself',
    );
  });

  it('replaces the placeholder: one h1, translated copy, real controls, no unsafe sink', () => {
    assert.equal((code.match(/<h1\b/g) ?? []).length, 1, 'exactly one h1');
    assert.doesNotMatch(
      code,
      /Settings arrive in a later phase/,
      'the Phase 01/05 placeholder copy must be gone (Phase 09 F01 real Settings screen)',
    );
    assert.match(code, /UI_TRANSLATION_EN/, 'every string comes from the Phase 9 translation file');
    assert.match(code, /<button\b/, 'the real Settings screen renders its action buttons');
    assert.match(code, /<input\b/, 'the real Settings screen renders its file/timezone inputs');
    for (const [pattern, label] of [
      [/\bdata-testid\b/, 'a data-testid'],
      [/\bconsole\s*\./, 'console output'],
      [/\bfetch\s*\(/, 'a network call'],
      [/\blocalStorage\b|\bsessionStorage\b/, 'browser storage'],
      [/dangerouslySetInnerHTML|\.innerHTML\b/, 'an HTML sink'],
      [/(^|[^.\w])eval\s*\(|\bnew\s+Function\s*\(/, 'dynamic code'],
      [/\bdocument\.write\s*\(/, 'document.write'],
    ]) {
      assert.equal(pattern.test(code), false, `SettingsPage must not add ${label}`);
    }
  });

  it('adds the Phase 09 routes: App.tsx carries the eleven contracted paths in order', () => {
    const appSource = readSource(join(WEB_SRC, 'App.tsx'));
    const paths = [...appSource.matchAll(/<Route\s+path="([^"]*)"/g)].map((match) => match[1]);

    // Phase 09 F01 re-pin (DR-110 D / DR-111 C, QA-owned, exact and stricter).
    assert.deepStrictEqual(paths, [
      '/',
      '/plan',
      '/activity/:activityId',
      '/trends',
      '/advice',
      '/strength',
      '/fitness',
      '/settings',
      '/onboarding',
      '/reviews',
      '*',
    ]);
  });
});

describe('AC-F02-11 — no new dependency and no new link (REQ-F02-8, DR-65)', () => {
  const storageManifest = JSON.parse(readRaw(join(STORAGE_DIR, 'package.json')));
  const webManifest = JSON.parse(readRaw(join(REPO_ROOT, 'apps', 'web', 'package.json')));

  it('packages/storage declares exactly dexie (4.x) and fake-indexeddb (6.x)', () => {
    assert.deepStrictEqual(Object.keys(storageManifest.dependencies ?? {}), ['dexie']);
    assert.deepStrictEqual(Object.keys(storageManifest.devDependencies ?? {}), ['fake-indexeddb']);
    assert.match(storageManifest.dependencies.dexie, /^(\^|~)?4\.\d+\.\d+/);
    assert.match(storageManifest.devDependencies['fake-indexeddb'], /^(\^|~)?6\.\d+\.\d+/);
    assert.equal(storageManifest.peerDependencies, undefined);
    assert.equal(storageManifest.optionalDependencies, undefined);
  });

  it('apps/web keeps exactly its pre-phase dependency set plus the DR-74 additions', () => {
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A / DR-76 item 2, exact):
    // the activity-import phase adds the two internal workspace links and the
    // two MIT parser libraries. Every previous name stays and the set is pinned
    // exactly, so no further dependency may appear.
    assert.deepStrictEqual(Object.keys(webManifest.dependencies ?? {}).sort(), [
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
    ]);
    assert.deepStrictEqual(
      Object.keys(webManifest.devDependencies ?? {}).sort(),
      [
        '@tailwindcss/vite',
        '@testing-library/react',
        '@types/react',
        '@types/react-dom',
        '@vitejs/plugin-react',
        'jsdom',
        'tailwindcss',
        'vite',
        'vite-plugin-pwa',
        'vitest',
        'wrangler',
      ],
      'no new apps/web devDependency may be added by F02 or Phase 06',
    );
    assert.equal(webManifest.peerDependencies, undefined);
    assert.equal(webManifest.optionalDependencies, undefined);
  });

  it('apps/web keeps the same scripts and exactly the five DR-74 + Phase 09 workspace links', () => {
    assert.deepStrictEqual(webManifest.scripts, {
      build: 'vite build',
      deploy: 'wrangler pages deploy dist',
      dev: 'vite',
      preview: 'vite preview',
      typecheck: 'tsc --noEmit',
    });
    for (const section of ['dependencies', 'devDependencies']) {
      const names = Object.keys(webManifest[section] ?? {});

      // Phase 09 F01 QA-only re-pin (DR-108 A / DR-111 C, pre-authorized, exact):
      // five `workspace:*` links are sanctioned, all in `dependencies`, with no
      // `link:`/`file:` protocol anywhere.
      assert.deepStrictEqual(
        names.filter((name) => name.startsWith('@coach/')).sort(),
        section === 'dependencies'
          ? [
              '@coach/coach-engine',
              '@coach/fitness',
              '@coach/planner',
              '@coach/shared',
              '@coach/storage',
            ]
          : [],
      );
      for (const name of names) {
        assert.equal(
          /^(link|file):/.test(String(webManifest[section][name])),
          false,
          `${name} uses a forbidden local protocol`,
        );
      }
    }
    assert.deepStrictEqual(
      Object.entries(webManifest.dependencies ?? {})
        .filter(([, range]) => /^workspace:/.test(String(range)))
        .map(([name, range]) => `${name}=${range}`)
        .sort(),
      [
        '@coach/coach-engine=workspace:*',
        '@coach/fitness=workspace:*',
        '@coach/planner=workspace:*',
        '@coach/shared=workspace:*',
        '@coach/storage=workspace:*',
      ],
    );
  });
});

describe('REQ-F02-9 — no skipped, focused or todo test in this feature', () => {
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

  it('the QA F02 acceptance files hold no skip/only/todo marker', () => {
    for (const name of readdirSync(QA_DIR).sort()) {
      if (!/\.test\.(?:ts|mjs)$/.test(name)) {
        continue;
      }
      // This scan holds the markers themselves, so it is its own only exception.
      if (name === 'f02-source-scan.test.mjs') {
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
