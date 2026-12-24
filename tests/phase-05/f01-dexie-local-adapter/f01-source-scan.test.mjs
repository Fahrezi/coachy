/**
 * F01 — static guards for `packages/storage` (AC-F01-14, AC-F01-15,
 * REQ-F01-1, REQ-F01-9, REQ-F01-10, REQ-F01-11).
 *
 * Read-only checks the behavioural suites cannot express:
 *   - manifest posture: exactly `dexie` (4.x, runtime) and `fake-indexeddb`
 *     (6.x, dev) and no other key change (REQ-F01-10, DR-65);
 *   - `tsconfig.json` gains exactly `"lib": ["ES2022", "DOM"]` (DR-65 item 5);
 *   - the `src` file set is exactly the 16 contracted files (F03 adds the
 *     FileExport pair), flat;
 *   - import allowlist: relative modules plus `dexie` only in the four modules
 *     that need it (F03 adds `file-export.ts`), `fake-indexeddb` only in colocated
 *     tests, never `fake-indexeddb/auto`, no `@coach/*`, `node:*` or `zod`;
 *   - purity/privacy: no `Date.now()`, no `console`, no network, no randomness,
 *     no `navigator`/`localStorage`, no HTML sink, no secret/environment read;
 *   - no cross-feature scope: no review table, no `apps/web` wiring; the F01
 *     placeholder is replaced by the F03 FileExport delegation;
 *   - test hygiene: no skipped/focused/todo test anywhere in this feature.
 *
 * Deterministic, no network. Run: node --test tests/phase-05/f01-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const STORAGE_DIR = join(REPO_ROOT, 'packages', 'storage');
const STORAGE_SRC = join(STORAGE_DIR, 'src');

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

/**
 * The exact flat `src` set: Phase 02's 8 files + F01's 6 new + F03's
 * `file-export{,.test}.ts` (DR-69 B: 14 -> 16).
 */
const EXACT_SRC_SET = [...PRODUCTION_MODULES, ...COLOCATED_TESTS].sort();

/** `dexie` is allowed in exactly these four modules (DR-69 B positive allowlist). */
const DEXIE_MODULES = ['file-export.ts', 'local-adapter.ts', 'migrations.ts', 'schema.ts'];

/** The seven modules the barrel must re-export (REQ-F01-1 + F03's file-export). */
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

const REVIEW_COLLECTION_NAMES = [
  'runReviews',
  'strengthReviews',
  'followUps',
  'weeklyReviews',
  'drafts',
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

describe('REQ-F01-10 / DR-65 — dependency posture', () => {
  const manifest = JSON.parse(readRaw(join(STORAGE_DIR, 'package.json')));

  it('declares exactly dexie in dependencies and fake-indexeddb in devDependencies', () => {
    assert.deepStrictEqual(Object.keys(manifest.dependencies ?? {}), ['dexie']);
    assert.deepStrictEqual(Object.keys(manifest.devDependencies ?? {}), ['fake-indexeddb']);
  });

  it('dexie is the 4.x line and fake-indexeddb the 6.x line', () => {
    assert.match(manifest.dependencies.dexie, /^(\^|~)?4\.\d+\.\d+/);
    assert.match(manifest.devDependencies['fake-indexeddb'], /^(\^|~)?6\.\d+\.\d+/);
  });

  it('declares no peer or optional dependency and no other dependency', () => {
    assert.equal(manifest.peerDependencies, undefined);
    assert.equal(manifest.optionalDependencies, undefined);
    assert.deepStrictEqual(Object.keys(manifest.dependencies), ['dexie']);
  });

  it('changes no other manifest key (name, private, type, scripts)', () => {
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A item 4 / §D, DR-76
    // item 2, exact and additive): `packages/storage` gains exactly one key,
    // `exports`, so `apps/web` can resolve the package under
    // `moduleResolution: Bundler`. The key set is still pinned exhaustively and
    // the new value is pinned positively below — nothing else may move.
    assert.deepStrictEqual(Object.keys(manifest).sort(), [
      'dependencies',
      'devDependencies',
      'exports',
      'name',
      'private',
      'scripts',
      'type',
      'version',
    ]);
    assert.deepStrictEqual(manifest.exports, { '.': './src/index.ts' });
    assert.equal(manifest.name, '@coach/storage');
    assert.equal(manifest.private, true);
    assert.equal(manifest.type, 'module');
    assert.deepStrictEqual(manifest.scripts, { typecheck: 'tsc --noEmit' });
  });
});

describe('REQ-F01-10 / DR-65 item 5 — tsconfig lib', () => {
  const tsconfig = JSON.parse(readRaw(join(STORAGE_DIR, 'tsconfig.json')));

  it('gains exactly "lib": ["ES2022", "DOM"]', () => {
    assert.deepStrictEqual(tsconfig.compilerOptions.lib, ['ES2022', 'DOM']);
  });

  it('keeps every other compiler option unchanged', () => {
    assert.deepStrictEqual(Object.keys(tsconfig.compilerOptions).sort(), ['lib', 'noEmit']);
    assert.equal(tsconfig.compilerOptions.noEmit, true);
    assert.equal(tsconfig.extends, '../../tsconfig.base.json');
    assert.deepStrictEqual(tsconfig.include, ['src']);
  });
});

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
  });

  it('every file is TypeScript', () => {
    for (const entry of srcEntries()) {
      assert.ok(entry.name.endsWith('.ts'), `unexpected non-TypeScript file: ${entry.name}`);
    }
  });

  it('the six new F01 files and the F03 FileExport pair exist and assert with expect()', () => {
    for (const name of [
      'schema.ts',
      'schema.test.ts',
      'migrations.ts',
      'migrations.test.ts',
      'local-adapter.ts',
      'local-adapter.test.ts',
      'file-export.ts',
      'file-export.test.ts',
    ]) {
      const path = modulePath(name);
      assert.ok(existsSync(path), `missing packages/storage/src/${name}`);
    }

    for (const name of COLOCATED_TESTS) {
      assert.match(readRaw(modulePath(name)), /expect\s*\(/, `${name} must assert with expect()`);
    }
  });
});

describe('REQ-F01-1 — the barrel re-exports the six modules', () => {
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

  it('re-exports ./types, ./adapter, ./merge and the three F01 modules', () => {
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

describe('REQ-F01-10 — import allowlist', () => {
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
    }
  });

  it('the IndexedDB-backed colocated tests use a fresh factory, never fake-indexeddb/auto', () => {
    for (const name of COLOCATED_TESTS) {
      const code = readSource(modulePath(name));
      const specifiers = importSpecifiers(modulePath(name));

      assert.equal(
        specifiers.includes('fake-indexeddb/auto'),
        false,
        `${name} must not import the fake-indexeddb/auto global (REQ-F01-9)`,
      );

      if (name !== 'schema.test.ts' && name !== 'local-adapter.test.ts') {
        continue;
      }

      assert.ok(
        specifiers.some(
          (specifier) => specifier === 'fake-indexeddb' || specifier.startsWith('fake-indexeddb/'),
        ),
        `${name} must use fake-indexeddb`,
      );
      assert.match(code, /IDBFactory/, `${name} must construct a fresh IDBFactory per test`);
    }
  });

  it('no module imports @coach/*, a node builtin, zod or uses require()', () => {
    for (const name of [...PRODUCTION_MODULES, ...COLOCATED_TESTS]) {
      const raw = readRaw(modulePath(name));
      const code = stripComments(raw);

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
});

describe('REQ-F01-1 — schema module content', () => {
  const schemaSource = readSource(modulePath('schema.ts'));
  const migrationsSource = readSource(modulePath('migrations.ts'));
  const localAdapterSource = readSource(modulePath('local-adapter.ts'));

  it('schema.ts declares the four contracted exports', () => {
    for (const pattern of [
      /export\s+const\s+STORAGE_DB_NAME\s*=\s*'coach-app'/,
      // DR-69 B (Phase 05 F02, QA-only, pre-authorized, exact): `DR-67` raises the
      // schema version to the contracted literal `2`; the F01 pin said `1`. Still
      // the exact literal, not a range, so a third version cannot slip in.
      /export\s+const\s+STORAGE_SCHEMA_VERSION\s*=\s*2\b/,
      /export\s+const\s+STORAGE_STORES_BY_VERSION\b/,
      /export\s+function\s+applySchema\s*\(/,
    ]) {
      assert.match(schemaSource, pattern);
    }
  });

  it('schema.ts pins the store index string for every collection', () => {
    assert.ok(
      schemaSource.includes(`'${STORE_INDEX_STRING}'`),
      `schema.ts must contain the store string '${STORE_INDEX_STRING}'`,
    );
  });

  it('migrations.ts declares STORAGE_MIGRATIONS and does not export applyMigrations', () => {
    assert.match(migrationsSource, /export\s+const\s+STORAGE_MIGRATIONS\b/);
    assert.equal(
      /export\s+(?:function|const|let|var)\s+applyMigrations\b/.test(migrationsSource),
      false,
      'applyMigrations must not be exported (REQ-F01-1)',
    );
  });

  it('local-adapter.ts declares LocalAdapter and createLocalAdapter, and delegates export/import (F03)', () => {
    assert.match(localAdapterSource, /export\s+class\s+LocalAdapter\s+implements\s+StorageAdapter/);
    assert.match(localAdapterSource, /export\s+function\s+createLocalAdapter\s*\(/);
    // F03 (REQ-F03-8 / AC-F03-9): the F01 placeholder is retired and both members
    // delegate to the FileExport module instead of throwing.
    assert.equal(
      /STORAGE_FILE_EXPORT_PENDING/.test(localAdapterSource),
      false,
      'the F01 placeholder constant must be gone (F03)',
    );
    assert.match(localAdapterSource, /from\s+['"]\.\/file-export['"]/);
    assert.match(localAdapterSource, /\bexportAll\s*\(/);
    assert.match(localAdapterSource, /\bimportAll\s*\(/);
  });

  it('local-adapter.ts adds close() and deleteDatabase() (not part of StorageAdapter)', () => {
    assert.match(localAdapterSource, /\bclose\s*\(\s*\)\s*:\s*Promise<void>/);
    assert.match(localAdapterSource, /\bdeleteDatabase\s*\(\s*\)\s*:\s*Promise<void>/);
  });
});

describe('REQ-F01-7 / AC-F01-14 — purity and privacy of the package', () => {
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
   * The one host-clock read the F01 card mandates (REQ-F01-1: `now` defaults to
   * `() => new Date().toISOString()`). It is pinned as one exact snippet, in
   * `local-adapter.ts` only, and neutralised before the `FORBIDDEN` sweep runs —
   * so a second bare `new Date()` anywhere, or any `Date.now()`, still fails and
   * AC-F01-14 ("injected `now` only") keeps its bite.
   */
  const SANCTIONED_CLOCK_DEFAULT = {
    'local-adapter.ts': /options\.now\s*\?\?\s*\(\(\)\s*=>\s*new Date\(\)\.toISOString\(\)\)/,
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
      `${name} must declare the injected-now default exactly once (REQ-F01-1)`,
    );
    return code.replace(sanctioned, 'options.now');
  };

  /**
   * F03 (DR-68): the FileExport module must hash the canonical JSON, and the card
   * fixes `crypto.subtle` as the seam. The single access is pinned as one exact
   * snippet in `file-export.ts` and neutralised before the sweep, so any second
   * `crypto` mention — or any other crypto API — still fails.
   */
  const SANCTIONED_SUBTLE = {
    'file-export.ts': /crypto\s*\.\s*subtle/,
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
        assert.equal(
          /\bnode:crypto\b|\bcreateHash\b|\bcreateHmac\b|\brandomBytes\b/.test(code),
          false,
          'file-export.ts must not import node:crypto',
        );
        continue;
      }
      assert.equal(/\bcrypto\b/.test(code), false, `${name} must not touch crypto (F03)`);
    }
  });

  it('reads the host clock only as the single contracted injected-now default', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = withoutSanctioned(name);
      assert.equal(
        /\bnew\s+Date\s*\(\s*\)/.test(code),
        false,
        `${name} must not read the host clock with a bare new Date()`,
      );
    }
  });

  it('no production module reads a clock, logs, uses the network, randomness or code execution', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = withoutSanctioned(name);
      for (const [pattern, label] of FORBIDDEN) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    }
  });

  it('indexedDB is referenced only in local-adapter.ts, as the single globalThis default', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));

      if (name === 'local-adapter.ts') {
        // The card's default is `globalThis.indexedDB`; the production code
        // spells it through one `globalThis` widening cast so the DOM lib is
        // satisfied, so the pin is "exactly one host-global read, and it is the
        // indexedDB default" rather than one literal token sequence.
        const globalReads = code.match(/\bglobalThis\b/g) ?? [];
        assert.equal(
          globalReads.length,
          1,
          'local-adapter.ts must read the host global exactly once (REQ-F01-1 default)',
        );
        assert.match(
          code,
          /\bglobalThis\b[\s\S]{0,120}?\.indexedDB\b/,
          'the single host-global read must be the indexedDB default',
        );
      } else if (name === 'file-export.ts') {
        // F03 (DR-68): the FileExport module reads the host global exactly once, and
        // only for the contracted `crypto.subtle` hash seam — never indexedDB.
        // Counted outside string literals, because the fail-closed error message
        // (and any log-free diagnostic prose) may name the same API without reading
        // it. Anything beyond one access — a second read, `crypto.randomUUID`, a
        // `globalThis.indexedDB` — still fails.
        const outsideStringLiterals = code.replace(
          /'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"/g,
          '""',
        );
        assert.equal(
          (outsideStringLiterals.match(/\bglobalThis\s*\.\s*crypto\b/g) ?? []).length,
          1,
          'file-export.ts must read globalThis.crypto exactly once (DR-68)',
        );
        assert.equal(
          /\bglobalThis\s*\.\s*(?!crypto\b)/.test(outsideStringLiterals),
          false,
          'the only host-global read in file-export.ts must be crypto (DR-68)',
        );
        assert.equal(/\.indexedDB\b/.test(code), false, 'file-export.ts must not read indexedDB');
      } else {
        assert.equal(/\bglobalThis\b/.test(code), false, `${name} must not read a host global`);
        assert.equal(/\.indexedDB\b/.test(code), false, `${name} must not read indexedDB`);
      }
    }
  });

  it('no production module uses an explicit any or a TypeScript suppression', () => {
    for (const name of PRODUCTION_MODULES) {
      const raw = readRaw(modulePath(name));
      const code = stripComments(raw);

      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/.test(code),
        false,
        `${name} must not use any`,
      );
      assert.equal(
        /@ts-ignore|@ts-expect-error|@ts-nocheck/.test(raw),
        false,
        `${name} must not suppress TypeScript errors`,
      );
    }
  });

  /**
   * AC-F01-1 asks the developer for "a `tsc` probe rejects a missing member" and
   * names `index.test.ts` as that pin, so exactly one `@ts-expect-error` — on
   * the negative assignability check — is contracted. Everything else stays
   * forbidden, and the directive is pinned to its guarded statement: `tsc`
   * reports "Unused '@ts-expect-error' directive" if the expectation stops
   * biting, so a green `pnpm typecheck` keeps the negative pin live.
   */
  const TS_EXPECT_ERROR_FILES = ['index.test.ts'];

  it('colocated tests carry exactly one @ts-expect-error and no other suppression', () => {
    for (const name of COLOCATED_TESTS) {
      const raw = readRaw(modulePath(name));
      const code = stripComments(raw);

      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/.test(code),
        false,
        `${name} must not use any`,
      );
      assert.equal(
        /@ts-ignore|@ts-nocheck/.test(raw),
        false,
        `${name} must not silence TypeScript errors`,
      );
      assert.equal(
        (raw.match(/@ts-expect-error/g) ?? []).length,
        TS_EXPECT_ERROR_FILES.includes(name) ? 1 : 0,
        `${name}: @ts-expect-error is pinned to ${TS_EXPECT_ERROR_FILES.join(', ')} only (AC-F01-1)`,
      );
    }

    assert.match(
      readRaw(modulePath('index.test.ts')),
      /@ts-expect-error[^\n]*\n\s*const missingWrite: StorageAdapter = complete;/,
      'the single @ts-expect-error must guard the missing-member type pin',
    );
  });

  it('no production module uses a dynamic import', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));
      // `import(blob: ExportBlob): Promise<ImportResult>` is the adapter's
      // contracted `import` operation (a typed member declaration, which no
      // import expression can be), not a dynamic import.
      const withoutMemberDeclarations = code.replace(
        /\bimport\s*\(\s*[\w$]+\s*\??\s*:[^)]*\)/g,
        'import-member',
      );

      assert.equal(
        /\bimport\s*\(/.test(withoutMemberDeclarations),
        false,
        `${name} must not use a dynamic import`,
      );
      // Bite controls: the shapes a real dynamic import takes in this codebase.
      for (const pattern of [
        /\bawait\s+import\s*\(/,
        /=\s*(?:await\s+)?import\s*\(/,
        /\breturn\s+import\s*\(/,
        /\bimport\s*\(\s*['"`]/,
      ]) {
        assert.equal(pattern.test(code), false, `${name} must not use a dynamic import`);
      }
    }
  });
});

describe('AC-F01-15 / REQ-F01-11 — no cross-feature scope', () => {
  /**
   * `types.ts` is the one module the contract gives the fourteen collection names
   * to (`DR-67`: the five review names are appended after the nine base entries).
   * The F01 arm forbade the review names in *every* production module; F02
   * falsifies that for `types.ts` only, so the pin becomes an exact
   * owner/non-owner split — the other seven modules still may not name them.
   */
  it('declares the review collection names in types.ts and nowhere else', () => {
    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));
      const ownsReviewNames = name === 'types.ts';

      for (const reviewName of REVIEW_COLLECTION_NAMES) {
        assert.equal(
          new RegExp(`['"\`]${reviewName}['"\`]`).test(code),
          ownsReviewNames,
          ownsReviewNames
            ? `${name} must declare the review collection ${reviewName} (DR-67)`
            : `${name} must not declare the review collection ${reviewName} (types.ts owns it)`,
        );
      }
      assert.equal(
        /REVIEW_COLLECTION_NAMES/.test(code),
        ownsReviewNames,
        ownsReviewNames
          ? `${name} must declare REVIEW_COLLECTION_NAMES (DR-67)`
          : `${name} must not reference REVIEW_COLLECTION_NAMES (types.ts owns it)`,
      );
    }
  });

  it('colocated tests name review collections only where the contract pins them', () => {
    const reviewNamePattern = (reviewName) => new RegExp(`['"\`]${reviewName}['"\`]`);
    const mentioning = COLOCATED_TESTS.filter((name) =>
      REVIEW_COLLECTION_NAMES.some((reviewName) =>
        reviewNamePattern(reviewName).test(readSource(modulePath(name))),
      ),
    );

    // Exact allowlist. F02 delivers the review tables, so the colocated suites that
    // own their contract legitimately name them: `types.test.ts` keeps the DR-03
    // absence pin, `index.test.ts`/`local-adapter.test.ts` enumerate the fourteen
    // collections, `schema.test.ts`/`migrations.test.ts` open the fourteen stores in
    // the v1→v2 upgrade, and F03's FileExport suite exercises all fourteen. The
    // remaining colocated tests (`adapter.test.ts`, `merge.test.ts`) name none, and
    // any new file naming a review collection still fails.
    assert.deepStrictEqual(mentioning, [
      'file-export.test.ts',
      'index.test.ts',
      'local-adapter.test.ts',
      'migrations.test.ts',
      'schema.test.ts',
      'types.test.ts',
    ]);

    const code = readSource(modulePath('types.test.ts'));
    for (const reviewName of REVIEW_COLLECTION_NAMES) {
      // F02 (DR-67) makes each review name feed two pins: the contracted review
      // list and the `COLLECTION_NAMES.slice(9)` assertion. Exact, so a third
      // mention — or a dropped pin — fails.
      assert.equal(
        (code.match(new RegExp(reviewNamePattern(reviewName).source, 'g')) ?? []).length,
        2,
        `types.test.ts must name ${reviewName} exactly twice (review list + slice pin)`,
      );
    }
    // The Phase-02 contract replaced the DR-03 "not in COLLECTION_NAMES" absence
    // assertion with its positive inverse; the negative bite control is the review
    // list not containing a base collection. Both must stay in place.
    assert.match(
      code,
      /expect\(COLLECTION_NAMES\)\.toContain\(name\)/,
      'the review names must feed the positive COLLECTION_NAMES assertion',
    );
    assert.match(
      code,
      /expect\(REVIEW_COLLECTION_NAMES\)\.not\.toContain\(base\)/,
      'the negative bite control (no base collection in the review list) must stay',
    );
  });

  it('F03 delivers the file-export module and no persist helper lives in packages/storage', () => {
    const names = srcEntries().map((entry) => entry.name);

    assert.equal(names.includes('file-export.ts'), true, 'F03 delivers file-export.ts here');
    assert.equal(names.includes('file-export.test.ts'), true, 'F03 delivers its colocated test');
    assert.equal(
      names.some((name) => /persist/i.test(name)),
      false,
      'the persist helper belongs to apps/web (F02)',
    );

    for (const name of PRODUCTION_MODULES) {
      const code = readSource(modulePath(name));
      assert.equal(
        /navigator\.storage|\bpersist\s*\(/.test(code),
        false,
        `${name} must not request persistent storage (F02)`,
      );
    }
  });

  it('wires the storage package into apps/web only through the DR-74 link', () => {
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A items 3-5 / §D, DR-76
    // item 2): Phase 06 legitimately consumes the Phase 05 adapter. The
    // pre-Phase-06 blanket ban becomes an exact, stricter contract:
    //   - `dexie` itself stays unimportable from the web app (the sanctioned
    //     path is the `@coach/storage` link, DR-74 §D);
    //   - `@coach/storage` is imported by exactly the pinned file set;
    //   - `LocalAdapter`/`createLocalAdapter` appear only in that file set.
    // Phase 07 QA-only re-pin (B-07-14 class, exact additive): F01's review seam
    // (`apps/web/src/reviews/services.tsx`, `store.ts`, colocated `store.test.ts`)
    // legitimately consumes the Phase 05 adapter through the same DR-74 link.
    // Every earlier entry stays; any other importer or adapter name still fails.
    const storageImporters = [];
    for (const file of listFiles(join(REPO_ROOT, 'apps', 'web', 'src'))) {
      const source = readFileSync(join(REPO_ROOT, file), 'utf8');

      assert.equal(
        source.includes('dexie'),
        false,
        `${file} must not reference dexie directly (DR-74 §D: the link is the only path)`,
      );

      if (source.includes('@coach/storage')) {
        storageImporters.push(file);
      }

      if (/LocalAdapter|createLocalAdapter/.test(source)) {
        // Phase 09 F01 QA-only re-pin (DR-110 A / DR-111 C, QA-owned, exact and
        // additive): the AppServices seam (`app/services.tsx`) is the one new
        // module allowed to name the adapter contract / call the browser factory.
        assert.ok(
          [
            'apps/web/src/storage/localDb.ts',
            'apps/web/src/storage/localDb.test.ts',
            'apps/web/src/app/services.tsx',
            'apps/web/src/reviews/services.tsx',
            'apps/web/src/source-scan.test.ts',
          ].includes(file),
          `${file} must not name the adapter outside storage/localDb`,
        );
      }
    }

    // Phase 09 F02 QA-only re-pin (DR-110 B / DR-111 C, exact and additive):
    // the onboarding/Fitness persistence module reads and writes `profile` and
    // `plans` through the same `@coach/storage` link. Every earlier entry stays;
    // any other importer still fails.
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

describe('REQ-F01-9 — no skipped, focused or todo test in this feature', () => {
  const QA_DIR = join(REPO_ROOT, 'tests', 'phase-05', 'f01-dexie-local-adapter');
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

  it('the QA F01 acceptance files hold no skip/only/todo marker', () => {
    for (const name of readdirSync(QA_DIR).sort()) {
      if (!/\.test\.(?:ts|mjs)$/.test(name)) {
        continue;
      }
      // This scan holds the markers themselves, so it is its own only exception.
      if (name === 'f01-source-scan.test.mjs') {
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
