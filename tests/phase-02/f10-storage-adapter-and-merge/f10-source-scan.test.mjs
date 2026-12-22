/**
 * F10 — Static guard for `packages/storage` (REQ-F10-1..REQ-F10-8, AC-F10-7,
 * AC-F10-8, AC-F10-9).
 *
 * Read-only static checks the runtime suites cannot express:
 *   - the manifest posture: DR-16's "dependency-free" requirement is retired by
 *     DR-65 and *positively pinned* to exactly `dexie` (runtime, 4.x) +
 *     `fake-indexeddb` (dev-only, 6.x), with no peer/optional dependency;
 *   - `types.ts` declares `CollectionName` (fourteen names: the nine Phase 4
 *     collections then the five review tables, in order), `COLLECTION_NAMES`,
 *     `REVIEW_COLLECTION_NAMES` and the five contracted record/query/blob/result
 *     shapes;
 *   - `adapter.ts` declares `StorageAdapter` with exactly the seven contracted
 *     operations (both `read` overloads) and no other member;
 *   - `merge.ts` declares `isTombstone` and `mergeRecords` with the contracted
 *     signatures, and never uses `localeCompare`/`Intl` for the id sort;
 *   - purity/privacy: no dependency import, no `node:` builtin, no I/O, network,
 *     clock, randomness or logging in the package;
 *   - the barrel re-exports the three modules and carries no `PACKAGE_NAME`;
 *   - `src/` holds only `.ts` files with the contracted layout;
 *   - colocated test hygiene (no skipped/focused/todo tests).
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f10-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const STORAGE_DIR = join(REPO_ROOT, 'packages', 'storage');
const STORAGE_SRC = join(STORAGE_DIR, 'src');

const MODULES = [
  'index.ts',
  'types.ts',
  'adapter.ts',
  'merge.ts',
  // Phase 05 F01 QA-only extension (DR-69 B: "the barrel/exported-value arrays
  // grow by exactly the new names this phase adds"): the three F01 modules join
  // the positive layout pin. Nothing is removed from the F10 set.
  'schema.ts',
  'migrations.ts',
  'local-adapter.ts',
  // Phase 05 F03 (same DR-69 B authorization): the FileExport module joins the pin.
  'file-export.ts',
];
const COLOCATED_TESTS = [
  'index.test.ts',
  'types.test.ts',
  'adapter.test.ts',
  'merge.test.ts',
  'schema.test.ts',
  'migrations.test.ts',
  'local-adapter.test.ts',
  'file-export.test.ts',
];

/**
 * DR-65 item 1/2 + DR-69 B (Phase 05 F01, QA-only, pre-authorised, exact): the
 * DR-16 dependency-free posture is retired by *positively pinning* the two
 * approved packages instead of deleting the guard —
 * `{ dependencies: [dexie], devDependencies: [fake-indexeddb] }`, 4.x/6.x, no
 * peer/optional dependency and no other manifest key. `dexie` is additionally
 * allowed in exactly the three modules that need it, and nowhere else.
 */
const APPROVED_MANIFEST = {
  dependencies: ['dexie'],
  devDependencies: ['fake-indexeddb'],
};
const DEXIE_MODULES = ['file-export.ts', 'local-adapter.ts', 'migrations.ts', 'schema.ts'];

/**
 * The contracted collection order. `DR-03` splits the Phase 4 and Phase 5 names:
 * Phase 05 F02 (DR-69 B, QA-only, pre-authorized, exact) re-pins this array from
 * nine to fourteen by appending the five review tables in their contracted order;
 * the nine Phase 4 entries are byte-identical to their previous positions.
 */
const COLLECTION_ORDER = [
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

/** The five Phase 5 review tables, in the contracted order (`DR-67`). */
const REVIEW_COLLECTIONS = [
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

/** Every entry directly under `packages/storage/src`. */
function srcEntries() {
  return readdirSync(STORAGE_SRC, { withFileTypes: true })
    .map((entry) => ({ name: entry.name, isDirectory: entry.isDirectory() }))
    .sort((left, right) => (left.name < right.name ? -1 : left.name > right.name ? 1 : 0));
}

/** Non-test `.ts` modules under `packages/storage/src` (flat layout). */
function sourceModules() {
  return srcEntries()
    .filter((entry) => !entry.isDirectory && entry.name.endsWith('.ts'))
    .filter((entry) => !entry.name.endsWith('.test.ts'))
    .map((entry) => entry.name);
}

/** The `export const/let/var/function/class` identifiers declared by a module. */
function exportedValues(path) {
  return [...readSource(path).matchAll(/^export\s+(?:const|let|var|function|class)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

/**
 * Body text of `export interface Name { ... }` or `export type Name = { ... }`,
 * found by brace matching. Returns `null` when the declaration is missing.
 */
function extractTypeBody(source, name) {
  const declaration = new RegExp(
    `export\\s+(?:interface\\s+${name}\\b[^{]*|type\\s+${name}\\s*=\\s*)\\s*\\{`,
  );
  const match = declaration.exec(source);
  if (match === null) {
    return null;
  }

  const openIndex = match.index + match[0].length - 1;
  let depth = 0;
  for (let index = openIndex; index < source.length; index += 1) {
    if (source[index] === '{') {
      depth += 1;
    } else if (source[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openIndex + 1, index);
      }
    }
  }

  return null;
}

/** Split an interface body on `;` at nesting depth zero. */
function splitMembers(body) {
  const members = [];
  let depth = 0;
  let current = '';

  for (const character of body) {
    if (character === '(' || character === '{' || character === '[') {
      depth += 1;
    } else if (character === ')' || character === '}' || character === ']') {
      depth -= 1;
    }

    if (character === ';' && depth === 0) {
      members.push(current.trim());
      current = '';
      continue;
    }

    current += character;
  }

  if (current.trim().length > 0) {
    members.push(current.trim());
  }

  return members.filter((member) => member.length > 0);
}

function normalize(text) {
  return text.replace(/\s+/g, '');
}

/** Index of the `)` closing the parameter list that opens at `openIndex`. */
function closingParen(normalized, openIndex) {
  let depth = 0;
  for (let index = openIndex; index < normalized.length; index += 1) {
    if (normalized[index] === '(') {
      depth += 1;
    } else if (normalized[index] === ')') {
      depth -= 1;
      if (depth === 0) {
        return index;
      }
    }
  }
  return -1;
}

/** Count top-level `:` separators in a normalized parameter list. */
function countParams(normalizedParams) {
  if (normalizedParams.length === 0) {
    return 0;
  }

  let depth = 0;
  let count = 0;
  for (let index = 0; index < normalizedParams.length; index += 1) {
    const character = normalizedParams[index];
    const previous = index === 0 ? '' : normalizedParams[index - 1];

    if (character === '(' || character === '[' || character === '{' || character === '<') {
      depth += 1;
    } else if (character === ')' || character === ']' || character === '}' || character === '>') {
      if (character === '>' && previous === '=') {
        continue;
      }
      depth -= 1;
    } else if (character === ':' && depth === 0) {
      count += 1;
    }
  }

  return count;
}

/** Parse an interface member into `{ name, kind, params, type }`. */
function parseMember(member) {
  const normalized = normalize(member);
  const nameMatch = /^([A-Za-z_$][\w$]*)/.exec(normalized);
  const name = nameMatch === null ? null : nameMatch[1];
  const openParen = normalized.indexOf('(');

  if (openParen === -1) {
    const separator = normalized.indexOf(':');
    const head = normalized.slice(0, separator);
    return {
      name,
      kind: 'property',
      optional: head.endsWith('?'),
      params: null,
      paramCount: null,
      type: normalized.slice(separator + 1),
    };
  }

  const closeIndex = closingParen(normalized, openParen);
  const params = normalized.slice(openParen + 1, closeIndex);
  const remainder = normalized.slice(closeIndex + 1);

  return {
    name,
    kind: 'method',
    optional: false,
    params,
    paramCount: countParams(params),
    type: remainder.startsWith(':') ? remainder.slice(1) : remainder,
  };
}

function membersOf(source, typeName) {
  const body = extractTypeBody(source, typeName);
  assert.notEqual(body, null, `missing exported type ${typeName}`);
  return splitMembers(body).map(parseMember);
}

function propertyMap(members) {
  const map = new Map();
  for (const member of members) {
    map.set(member.name, member);
  }
  return map;
}

const typesSource = readSource(join(STORAGE_SRC, 'types.ts'));
const adapterSource = readSource(join(STORAGE_SRC, 'adapter.ts'));
const mergeSource = readSource(join(STORAGE_SRC, 'merge.ts'));
const barrelSource = readSource(join(STORAGE_SRC, 'index.ts'));

/** Interface member names, order-independent (member order is not a contract). */
const sortedKeys = (members) => [...members.keys()].sort();

describe('REQ-F10-1 — dependency posture (DR-16 retired by DR-65, pinned positively)', () => {
  const manifest = JSON.parse(readRaw(join(STORAGE_DIR, 'package.json')));

  it('package.json declares exactly dexie + fake-indexeddb and no peer/optional dependency', () => {
    assert.deepStrictEqual(Object.keys(manifest.dependencies ?? {}), [
      ...APPROVED_MANIFEST.dependencies,
    ]);
    assert.deepStrictEqual(Object.keys(manifest.devDependencies ?? {}), [
      ...APPROVED_MANIFEST.devDependencies,
    ]);
    assert.match(String(manifest.dependencies.dexie), /^\^?4\.\d+\.\d+$/, 'dexie stays 4.x');
    assert.match(
      String(manifest.devDependencies['fake-indexeddb']),
      /^\^?6\.\d+\.\d+$/,
      'fake-indexeddb stays 6.x',
    );
    assert.equal(manifest.peerDependencies, undefined, 'no peerDependencies allowed');
    assert.equal(manifest.optionalDependencies, undefined, 'no optionalDependencies allowed');
  });

  it('package.json keeps the Phase 01 interface contract', () => {
    assert.equal(manifest.name, '@coach/storage');
    assert.equal(manifest.private, true);
    assert.equal(manifest.type, 'module');
    assert.deepStrictEqual(manifest.scripts, { typecheck: 'tsc --noEmit' });
    // Phase 06 QA-only re-pin (pre-authorized, DR-74 §A item 4 / §D, DR-76
    // item 2, exact and additive): `apps/web` cannot resolve this package under
    // `moduleResolution: Bundler` without an entry point, so `packages/storage`
    // gains exactly one key. Nothing else moved — the key set is still pinned
    // exhaustively, and the new key's value is pinned positively below.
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
    assert.deepStrictEqual(
      manifest.exports,
      { '.': './src/index.ts' },
      'the only allowed storage entry point is the workspace source barrel',
    );
  });

  it('src imports only relative modules plus dexie in the three approved modules', () => {
    for (const module of sourceModules()) {
      const raw = readRaw(join(STORAGE_SRC, module));
      const code = stripComments(raw);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*import\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        if (specifier.startsWith('./') || specifier.startsWith('../')) {
          continue;
        }
        assert.equal(specifier, 'dexie', `${module}: import "${specifier}" is not allowed`);
        assert.ok(
          DEXIE_MODULES.includes(module),
          `${module} must not import dexie (only ${DEXIE_MODULES.join(', ')})`,
        );
      }
      // Positive pin: the allowance cannot decay into an unused hole.
      if (DEXIE_MODULES.includes(module)) {
        assert.ok(specifiers.includes('dexie'), `${module} must import dexie`);
      }
      assert.equal(/from\s+['"]zod/.test(raw), false, `${module} must not import zod`);
      assert.equal(/from\s+['"]@coach\//.test(raw), false, `${module}: cross-package import`);
      assert.equal(/from\s+['"]node:/.test(raw), false, `${module}: node builtin import`);
      assert.equal(/from\s+['"]dexie-/.test(raw), false, `${module}: no other dexie-* package`);
      assert.equal(/\brequire\s*\(/.test(code), false, `${module} must not use require()`);
    }
  });
});

describe('REQ-F10-2 / AC-F10-8 — types.ts declares the nine collection names', () => {
  it('CollectionName is a union of exactly the nine Phase 4 names, in order', () => {
    const match = /export\s+type\s+CollectionName\s*=([^;]+);/.exec(typesSource);
    assert.notEqual(match, null, 'missing `export type CollectionName = ...;`');

    const parts = match[1]
      .split('|')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    const literals = [];
    for (const part of parts) {
      const literal = /^'([^']*)'$/.exec(part);
      assert.notEqual(literal, null, `CollectionName member "${part}" must be a string literal`);
      literals.push(literal[1]);
    }

    assert.deepStrictEqual(literals, COLLECTION_ORDER);
  });

  it('COLLECTION_NAMES is declared as a readonly CollectionName[]', () => {
    assert.match(
      typesSource,
      /export\s+const\s+COLLECTION_NAMES\s*:\s*readonly\s+CollectionName\[\]\s*=/,
      'COLLECTION_NAMES must be typed readonly CollectionName[]',
    );
  });

  it('COLLECTION_NAMES and REVIEW_COLLECTION_NAMES are the only runtime values in types.ts', () => {
    // DR-69 B (QA-only, pre-authorized, exact): F02 adds exactly one runtime name.
    assert.deepStrictEqual(exportedValues(join(STORAGE_SRC, 'types.ts')), [
      'COLLECTION_NAMES',
      'REVIEW_COLLECTION_NAMES',
    ]);
  });

  it('declares exactly the five Phase 5 review names, and REVIEW_COLLECTION_NAMES holds them (DR-03, DR-67)', () => {
    // Inverted at F02: DR-03 assigns the five review names to this phase, so the
    // nine-name arm becomes a positive pin on exactly those five and on the
    // frozen constant that names them.
    for (const reviewName of REVIEW_COLLECTIONS) {
      assert.equal(
        new RegExp(`['"]${reviewName}['"]`).test(typesSource),
        true,
        `types.ts must declare the Phase 5 collection ${reviewName}`,
      );
    }
    assert.match(
      typesSource,
      /export\s+const\s+REVIEW_COLLECTION_NAMES\s*:\s*readonly\s+CollectionName\[\]\s*=\s*Object\.freeze\(/,
      'REVIEW_COLLECTION_NAMES must be a frozen readonly CollectionName[]',
    );
    assert.deepStrictEqual(
      [...COLLECTION_ORDER.slice(-REVIEW_COLLECTIONS.length)].sort(),
      [...REVIEW_COLLECTIONS].sort(),
      'the review tail of COLLECTION_ORDER must be exactly the five review names',
    );
  });
});

describe('REQ-F10-3 / REQ-F10-4 — the record, query, blob and result contracts', () => {
  it('SyncableRecord carries the five envelope fields', () => {
    const members = propertyMap(membersOf(typesSource, 'SyncableRecord'));

    assert.deepStrictEqual(sortedKeys(members), [
      'createdAt',
      'deletedAt',
      'id',
      'schemaVersion',
      'updatedAt',
    ]);
    assert.strictEqual(members.get('id').type, 'string');
    assert.strictEqual(members.get('schemaVersion').type, 'number');
    assert.strictEqual(members.get('createdAt').type, 'string');
    assert.strictEqual(members.get('updatedAt').type, 'string');
    assert.strictEqual(members.get('deletedAt').type, 'string|null');
  });

  it('MergeableRecord carries the three merge fields', () => {
    const members = propertyMap(membersOf(typesSource, 'MergeableRecord'));

    assert.deepStrictEqual(sortedKeys(members), ['deletedAt', 'id', 'updatedAt']);
    assert.strictEqual(members.get('id').type, 'string');
    assert.strictEqual(members.get('updatedAt').type, 'string');
    assert.strictEqual(members.get('deletedAt').type, 'string|null');
  });

  it('ListQuery carries the five optional query fields', () => {
    const members = propertyMap(membersOf(typesSource, 'ListQuery'));

    assert.deepStrictEqual(sortedKeys(members), [
      'ids',
      'includeDeleted',
      'limit',
      'offset',
      'updatedSince',
    ]);
    for (const member of members.values()) {
      assert.equal(member.optional, true, `ListQuery.${member.name} must be optional`);
    }
    assert.strictEqual(members.get('ids').type, 'string[]');
    assert.strictEqual(members.get('updatedSince').type, 'string');
    assert.strictEqual(members.get('includeDeleted').type, 'boolean');
    assert.strictEqual(members.get('limit').type, 'number');
    assert.strictEqual(members.get('offset').type, 'number');
  });

  it('StorageChange carries collection, id and the write/delete discriminator', () => {
    const members = propertyMap(membersOf(typesSource, 'StorageChange'));

    assert.deepStrictEqual(sortedKeys(members), ['collection', 'id', 'type']);
    assert.strictEqual(members.get('collection').type, 'CollectionName');
    assert.strictEqual(members.get('id').type, 'string');
    assert.strictEqual(members.get('type').type, `'write'|'delete'`);
  });

  it('ExportBlob carries schemaVersion, exportedAt, checksum and every collection bucket', () => {
    const members = propertyMap(membersOf(typesSource, 'ExportBlob'));

    assert.deepStrictEqual(sortedKeys(members), [
      'checksum',
      'collections',
      'exportedAt',
      'schemaVersion',
    ]);
    assert.strictEqual(members.get('schemaVersion').type, 'number');
    assert.strictEqual(members.get('exportedAt').type, 'string');
    assert.strictEqual(members.get('checksum').type, 'string');
    assert.strictEqual(members.get('collections').type, 'Record<CollectionName,SyncableRecord[]>');
  });

  it('ImportResult carries the four dry-run counters', () => {
    const members = propertyMap(membersOf(typesSource, 'ImportResult'));

    assert.deepStrictEqual(sortedKeys(members), ['added', 'deleted', 'skipped', 'updated']);
    for (const member of members.values()) {
      assert.strictEqual(member.type, 'number', `ImportResult.${member.name} must be a number`);
    }
  });
});

describe('REQ-F10-5 / AC-F10-7 — StorageAdapter declares exactly the seven operations', () => {
  it('declares the seven contracted names and no other member', () => {
    const members = membersOf(adapterSource, 'StorageAdapter');
    const names = members.map((member) => member.name).sort();

    assert.deepStrictEqual(names, [
      'delete',
      'export',
      'import',
      'list',
      'onChange',
      'read',
      'read',
      'write',
    ]);
  });

  it('read has both overloads: single record or null, and the array form', () => {
    const reads = membersOf(adapterSource, 'StorageAdapter').filter(
      (member) => member.name === 'read',
    );

    assert.strictEqual(reads.length, 2, 'both read overloads must be declared');

    const withId = reads.find((member) => member.paramCount === 2);
    const withoutId = reads.find((member) => member.paramCount === 1);

    assert.notEqual(withId, undefined, 'read(collection, id) overload is missing');
    assert.notEqual(withoutId, undefined, 'read(collection) overload is missing');

    assert.match(withId.params, /CollectionName/, 'read(collection, id) takes a CollectionName');
    assert.match(withId.params, /string/, 'read(collection, id) takes a string id');
    assert.strictEqual(withId.type, 'Promise<SyncableRecord|null>');
    assert.strictEqual(withoutId.type, 'Promise<SyncableRecord[]>');
  });

  it('write, list, delete, export and import return the contracted promises', () => {
    const members = membersOf(adapterSource, 'StorageAdapter');
    const byName = new Map();
    for (const member of members) {
      if (member.name !== 'read') {
        byName.set(member.name, member);
      }
    }

    const write = byName.get('write');
    assert.strictEqual(write.paramCount, 2);
    assert.match(write.params, /CollectionName/);
    assert.match(write.params, /SyncableRecord/);
    assert.strictEqual(write.type, 'Promise<void>');

    const list = byName.get('list');
    assert.strictEqual(list.paramCount, 2);
    assert.match(list.params, /CollectionName/);
    assert.match(list.params, /ListQuery/);
    assert.strictEqual(list.type, 'Promise<SyncableRecord[]>');

    const remove = byName.get('delete');
    assert.strictEqual(remove.paramCount, 2);
    assert.match(remove.params, /CollectionName/);
    assert.match(remove.params, /string/);
    assert.strictEqual(remove.type, 'Promise<void>');

    const exportMember = byName.get('export');
    assert.strictEqual(exportMember.paramCount, 0);
    assert.strictEqual(exportMember.type, 'Promise<ExportBlob>');

    const importMember = byName.get('import');
    assert.strictEqual(importMember.paramCount, 1);
    assert.match(importMember.params, /ExportBlob/);
    assert.strictEqual(importMember.type, 'Promise<ImportResult>');
  });

  it('onChange takes a StorageChange callback and returns an unsubscribe function', () => {
    const onChange = membersOf(adapterSource, 'StorageAdapter').find(
      (member) => member.name === 'onChange',
    );

    assert.notEqual(onChange, undefined, 'onChange is missing');
    assert.strictEqual(onChange.paramCount, 1);
    assert.match(onChange.params, /StorageChange/);
    assert.strictEqual(onChange.type, '()=>void');
  });

  it('adapter.ts declares no runtime export and no default export', () => {
    assert.deepStrictEqual(exportedValues(join(STORAGE_SRC, 'adapter.ts')), []);
    assert.equal(
      /\bexport\s+default\b/.test(adapterSource),
      false,
      'adapter.ts must not default-export',
    );
  });
});

describe('REQ-F10-6 — merge.ts signatures and deterministic ordering', () => {
  it('exports exactly isTombstone and mergeRecords with the contracted signatures', () => {
    assert.deepStrictEqual(exportedValues(join(STORAGE_SRC, 'merge.ts')), [
      'isTombstone',
      'mergeRecords',
    ]);
    assert.match(
      mergeSource,
      /export\s+function\s+isTombstone\s*\(\s*record\s*:\s*MergeableRecord\s*\)\s*:\s*boolean/,
      'isTombstone(record: MergeableRecord): boolean',
    );
    assert.match(
      mergeSource,
      /export\s+function\s+mergeRecords\s*<\s*T\s+extends\s+MergeableRecord\s*>\s*\(\s*local\s*:\s*T\[\]\s*,\s*remote\s*:\s*T\[\]\s*\)\s*:\s*T\[\]/,
      'mergeRecords<T extends MergeableRecord>(local: T[], remote: T[]): T[]',
    );
  });

  it('sorts by code unit: no localeCompare, no Intl, no toLocaleString', () => {
    for (const [pattern, label] of [
      [/\blocaleCompare\b/, 'localeCompare'],
      [/\bIntl\b/, 'Intl'],
      [/\btoLocaleString\b/, 'toLocaleString'],
    ]) {
      assert.equal(pattern.test(mergeSource), false, `merge.ts must not use ${label}`);
    }
  });
});

describe('REQ-F10-8 — purity and privacy of the package', () => {
  const FORBIDDEN = [
    [/\bconsole\s*\./, 'console.*'],
    [/\bfetch\s*\(/, 'fetch('],
    [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
    [/\bWebSocket\b/, 'WebSocket'],
    [/\bsendBeacon\b/, 'sendBeacon'],
    [/\blocalStorage\b/, 'localStorage'],
    [/\bsessionStorage\b/, 'sessionStorage'],
    [/\bindexedDB\b/, 'indexedDB'],
    [/\bdocument\.cookie\b/, 'document.cookie'],
    [/\bnavigator\b/, 'navigator'],
    [/\bprocess\b/, 'process'],
    [/\bBuffer\b/, 'Buffer'],
    [/\brequire\s*\(/, 'require('],
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew\s+Date\s*\(\s*\)/, 'new Date() with no argument (clock read)'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bgetRandomValues\b/, 'getRandomValues'],
    [/\brandomUUID\b/, 'randomUUID'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
    [/\beval\s*\(/, 'eval('],
    [/\bnew\s+Function\s*\(/, 'new Function('],
    [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
    [/\bdexie\b/i, 'Dexie'],
    [/\bPACKAGE_NAME\b/, 'PACKAGE_NAME placeholder'],
    [/\binnerHTML\b|\bouterHTML\b|\binsertAdjacentHTML\b|\bdangerouslySetInnerHTML\b/, 'HTML sink'],
    [/<\s*script/i, 'inline script tag'],
  ];

  /**
   * DR-65 item 1/2 / DR-69 B (Phase 05 F01, QA-only, pre-authorised, exact): the
   * three arms below used to be absolute. They are retired by *positive
   * pinning* — the exempted pattern is allowed in exactly the modules listed and
   * every other pattern in `FORBIDDEN` still runs unchanged, so a new
   * `console`/`fetch`/`eval`/`Math.random`/timer in those modules still fails.
   */
  const PURITY_EXEMPTIONS = {
    'local-adapter.ts': [
      [/\bdexie\b/i, 'Dexie'],
      [/\bindexedDB\b/, 'indexedDB'],
      [/\bnew\s+Date\s*\(\s*\)/, 'new Date() with no argument (clock read)'],
    ],
    'migrations.ts': [[/\bdexie\b/i, 'Dexie']],
    'schema.ts': [[/\bdexie\b/i, 'Dexie']],
    // F03 (DR-68): the FileExport module hashes through `crypto.subtle`. The
    // exemption is one named module for one named pattern, and the positive pin
    // below keeps it from decaying into an unused hole.
    'file-export.ts': [
      [/\bdexie\b/i, 'Dexie'],
      [/\bcrypto\b/, 'crypto'],
    ],
  };

  const isExempt = (module, label) =>
    (PURITY_EXEMPTIONS[module] ?? []).some(([, exemptLabel]) => exemptLabel === label);

  it('the sanctioned crypto access is the subtle digest API in file-export.ts (F03)', () => {
    const code = readSource(join(STORAGE_SRC, 'file-export.ts'));

    assert.equal(
      (code.match(/\bcrypto\b/g) ?? []).length >= 1,
      true,
      'file-export.ts must reach the crypto API (DR-68)',
    );
    assert.equal(
      /crypto\s*\.\s*(?!subtle)/.test(code),
      false,
      'file-export.ts must not use any crypto API other than subtle',
    );
    assert.equal(/\bnode:crypto\b|\bcreateHash\b/.test(code), false, 'no node hashing import');
    for (const module of sourceModules()) {
      if (module === 'file-export.ts') {
        continue;
      }
      assert.equal(
        /\bcrypto\b/.test(readSource(join(STORAGE_SRC, module))),
        false,
        `${module} must not touch crypto`,
      );
    }
  });

  it('no module uses I/O, network, a clock, randomness, logging or code execution', () => {
    for (const module of sourceModules()) {
      const code = readSource(join(STORAGE_SRC, module));
      for (const [pattern, label] of FORBIDDEN) {
        if (isExempt(module, label)) {
          continue;
        }
        assert.equal(pattern.test(code), false, `${module} must not use ${label}`);
      }
    }
  });

  it('Dexie and indexedDB are used only by the modules positively pinned to them', () => {
    for (const module of sourceModules()) {
      const code = readSource(join(STORAGE_SRC, module));
      const usesDexie = /\bdexie\b/i.test(code);
      const usesIndexedDb = /\bindexedDB\b/.test(code);

      // Exact: the allowlist cannot decay into an unused hole…
      assert.equal(
        usesDexie,
        DEXIE_MODULES.includes(module),
        `${module}: dexie usage must match the DR-65 allowlist`,
      );
      // …and the injected factory default stays the single IndexedDB touchpoint.
      assert.equal(
        usesIndexedDb,
        module === 'local-adapter.ts',
        `${module}: indexedDB is confined to local-adapter.ts (REQ-F01-1 default)`,
      );
    }

    // The one sanctioned clock read is the card's `now` default, exactly once.
    const localAdapter = readSource(join(STORAGE_SRC, 'local-adapter.ts'));
    assert.equal(
      (localAdapter.match(/\bnew\s+Date\s*\(\s*\)/g) ?? []).length,
      1,
      'local-adapter.ts must declare the injected-now default exactly once',
    );
    assert.match(
      localAdapter,
      /options\.now\s*\?\?\s*\(\(\)\s*=>\s*new Date\(\)\.toISOString\(\)\)/,
      'the single bare new Date() must be the injected-now default (REQ-F01-1)',
    );
  });

  it('no module uses a dynamic import', () => {
    for (const module of sourceModules()) {
      const code = readSource(join(STORAGE_SRC, module));
      // `import(blob: ExportBlob): Promise<ImportResult>;` is the adapter's
      // contracted `import` operation — a typed member declaration, which an
      // import expression can never be — not a dynamic import.
      const withoutImportMembers = code.replace(
        /\bimport\s*\(\s*[\w$]+\s*\??\s*:[^)]*\)/g,
        'import-member',
      );

      assert.equal(
        /\bimport\s*\(/.test(withoutImportMembers),
        false,
        `${module} must not use a dynamic import`,
      );
      // Bite controls for the shapes a real dynamic import takes.
      for (const pattern of [
        /\bawait\s+import\s*\(/,
        /=\s*(?:await\s+)?import\s*\(/,
        /\breturn\s+import\s*\(/,
        /\bimport\s*\(\s*['"`]/,
      ]) {
        assert.equal(pattern.test(code), false, `${module} must not use a dynamic import`);
      }
    }
  });

  it('no module uses an explicit any or a TypeScript suppression', () => {
    for (const module of sourceModules()) {
      const raw = readRaw(join(STORAGE_SRC, module));
      const code = stripComments(raw);

      assert.equal(
        /(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/.test(code),
        false,
        `${module} must not use any`,
      );
      assert.equal(
        /@ts-ignore|@ts-expect-error|@ts-nocheck/.test(raw),
        false,
        `${module} must not suppress TypeScript errors`,
      );
    }
  });

  it('no module references a network origin, a secret or an environment variable', () => {
    for (const module of sourceModules()) {
      const code = readSource(join(STORAGE_SRC, module));
      for (const pattern of [
        /https?:\/\//,
        /API_KEY|SECRET|PASSWORD|AUTH_TOKEN|PRIVATE KEY/,
        /process\.env|import\.meta\.env/,
      ]) {
        assert.equal(pattern.test(code), false, `${module} must not reference ${String(pattern)}`);
      }
    }
  });
});

describe('REQ-F10-7 — index.ts is the barrel', () => {
  it('re-exports the three modules with relative re-exports only', () => {
    const lines = barrelSource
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

  it('carries no PACKAGE_NAME, no import statement and no default export', () => {
    assert.equal(/PACKAGE_NAME/.test(barrelSource), false, 'PACKAGE_NAME must be retired');
    assert.equal(/^\s*import\s/m.test(barrelSource), false, 'the barrel must not import anything');
    assert.equal(/\bexport\s+default\b/.test(barrelSource), false, 'must not default-export');
  });

  it('covers every contracted name from ./types, ./adapter and ./merge', () => {
    const starReexport = (module) =>
      new RegExp(`export\\s+\\*\\s+from\\s+['"]\\./${module}['"]`).test(barrelSource);
    const referencesModule = (module) => new RegExp(`['"]\\./${module}['"]`).test(barrelSource);
    const namesEvery = (names) =>
      names.every((name) => new RegExp(`\\b${name}\\b`).test(barrelSource));

    const typesNames = [
      'COLLECTION_NAMES',
      'CollectionName',
      'SyncableRecord',
      'MergeableRecord',
      'ListQuery',
      'StorageChange',
      'ExportBlob',
      'ImportResult',
    ];

    assert.ok(
      starReexport('types') || (referencesModule('types') && namesEvery(typesNames)),
      'the barrel must re-export every types.ts name',
    );
    assert.ok(
      starReexport('adapter') || (referencesModule('adapter') && namesEvery(['StorageAdapter'])),
      'the barrel must re-export StorageAdapter',
    );
    assert.ok(
      starReexport('merge') ||
        (referencesModule('merge') && namesEvery(['isTombstone', 'mergeRecords'])),
      'the barrel must re-export isTombstone and mergeRecords',
    );
  });

  it('re-exports the three F01 modules and F03 file-export too (DR-69 B: the barrel array grows)', () => {
    for (const module of ['schema', 'migrations', 'local-adapter', 'file-export']) {
      assert.match(
        barrelSource,
        new RegExp(`export\\s+\\*\\s+from\\s+['"]\\./${module}['"]`),
        `the barrel must re-export ./${module}`,
      );
    }
  });
});

describe('layout — src/ holds only the contracted .ts files', () => {
  it('contains the four F10 modules, the three F01 modules, F03 file-export and their colocated tests', () => {
    const entries = srcEntries();

    assert.deepStrictEqual(
      entries.filter((entry) => entry.isDirectory).map((entry) => entry.name),
      [],
      'packages/storage/src must stay flat',
    );
    for (const entry of entries) {
      assert.ok(entry.name.endsWith('.ts'), `unexpected non-TypeScript file: ${entry.name}`);
    }

    const names = entries.map((entry) => entry.name);
    for (const module of MODULES) {
      assert.ok(names.includes(module), `missing module packages/storage/src/${module}`);
    }
    for (const test of COLOCATED_TESTS) {
      assert.ok(names.includes(test), `missing colocated test packages/storage/src/${test}`);
    }
  });

  it('every module has a colocated test that asserts with expect()', () => {
    for (const test of COLOCATED_TESTS) {
      const path = join(STORAGE_SRC, test);
      assert.ok(existsSync(path), `missing ${test}`);
      const source = readRaw(path);
      assert.match(source, /expect\s*\(/, `${test} must assert with expect()`);
    }
  });
});

describe('colocated F10 test hygiene', () => {
  it('no colocated storage test is skipped, focused or marked todo', () => {
    for (const test of COLOCATED_TESTS) {
      const path = join(STORAGE_SRC, test);
      if (!existsSync(path)) {
        continue;
      }
      const source = readRaw(path);
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\.fails\b/.test(source),
        false,
        `${test} contains a skipped/focused/todo test`,
      );
    }
  });

  it('no QA-owned F10 test file is skipped, focused or todo', () => {
    const dir = join(REPO_ROOT, 'tests', 'phase-02', 'f10-storage-adapter-and-merge');

    for (const name of readdirSync(dir)) {
      if (!/\.test\.ts$/.test(name) && !/\.test\.mjs$/.test(name)) {
        continue;
      }
      // This scan holds the patterns themselves, so it is its own only exception.
      if (name === 'f10-source-scan.test.mjs') {
        continue;
      }
      const source = readFileSync(join(dir, name), 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b|\.fails\b/.test(source),
        false,
        `${name} contains a skipped/focused/todo test`,
      );
    }
  });
});
