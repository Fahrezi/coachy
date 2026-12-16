/**
 * F06 — Source-scan guards for `domain/advice.ts`, `domain/adjustment.ts` and
 * `domain/agent.ts` (REQ-F06-1 .. REQ-F06-9, AC-F06-8, AC-F06-9, AC-F06-10).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - AC-F06-8: `proposedAdjustmentSchema` is defined exactly **once** and the
 *     §5.4 proposal shape (`type`/`params`/`reason`) is not repeated as a second
 *     literal; `agent.ts` has exactly one `params:`/`reason:` pair;
 *   - AC-F06-9: `agent.ts` carries no record envelope (no `recordBaseShape`,
 *     `createdAt`, `updatedAt`, `deletedAt`, no bare `id:` key), while
 *     `advice.ts`/`adjustment.ts` reuse the F01 envelope instead of
 *     re-declaring it;
 *   - REQ-F06-8: no execution path (`eval`, `new Function`, `Function(`,
 *     `require(`, dynamic import), no I/O, no clock, no randomness, no logging,
 *     and every AI-facing string goes through `safeTextSchema`;
 *   - privacy: no credential-shaped field (`apiKey`/`token`/`secret`/`password`);
 *   - DR-17: strict objects only, no coercion, no defaults, no `any`, no
 *     `zod/mini`;
 *   - the exact exported surface of each module (values must match the card; the
 *     contracted types must be declared) and the barrel re-exports.
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f06-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const SHARED_SRC = join(REPO_ROOT, 'packages', 'shared', 'src');
const ADVICE_MODULE = join(SHARED_SRC, 'domain', 'advice.ts');
const ADJUSTMENT_MODULE = join(SHARED_SRC, 'domain', 'adjustment.ts');
const AGENT_MODULE = join(SHARED_SRC, 'domain', 'agent.ts');
const BARREL = join(SHARED_SRC, 'index.ts');

/** Every non-test `.ts` file under `packages/shared/src`, relative to `src`. */
function listSourceModules(dir = SHARED_SRC, prefix = '') {
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  const files = [];
  for (const entry of entries) {
    const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files.push(...listSourceModules(join(dir, entry.name), relative));
    } else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      files.push(relative);
    }
  }
  return files;
}

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

const readSource = (path) => stripComments(readFileSync(path, 'utf8'));

/** Relative paths (under `packages/shared/src`) whose code matches `pattern`. */
function modulesMatching(pattern) {
  return listSourceModules().filter((relative) =>
    pattern.test(readSource(join(SHARED_SRC, relative))),
  );
}

/** The `export const/let/function/class` identifiers declared by a module. */
function exportedValues(path) {
  return [...readSource(path).matchAll(/^export\s+(?:const|let|var|function|class)\s+(\w+)/gm)]
    .map((match) => match[1])
    .sort();
}

/** The `export type` identifiers declared by a module. */
function exportedTypes(path) {
  return [...readSource(path).matchAll(/^export\s+type\s+(\w+)/gm)].map((match) => match[1]).sort();
}

/** Count non-overlapping matches of `pattern` in a module. */
function countMatches(path, pattern) {
  return [...readSource(path).matchAll(pattern)].length;
}

const F06_MODULES = [
  ['advice.ts', ADVICE_MODULE],
  ['adjustment.ts', ADJUSTMENT_MODULE],
  ['agent.ts', AGENT_MODULE],
];

describe('F06 modules exist and export exactly the contracted surface', () => {
  it('all three modules exist', () => {
    for (const [name, path] of F06_MODULES) {
      assert.ok(existsSync(path), `missing packages/shared/src/domain/${name}`);
    }
  });

  it('advice.ts exports adviceSchema and the Advice type only', () => {
    assert.deepStrictEqual(exportedValues(ADVICE_MODULE), ['adviceSchema']);
    assert.deepStrictEqual(exportedTypes(ADVICE_MODULE), ['Advice']);
    assert.match(readSource(ADVICE_MODULE), /export\s+type\s+Advice\s*=\s*z\.infer\s*</);
  });

  it('adjustment.ts exports the three contracted schemas and two types', () => {
    assert.deepStrictEqual(exportedValues(ADJUSTMENT_MODULE), [
      'adjustmentParamsSchema',
      'adjustmentSchema',
      'adjustmentTypeSchema',
    ]);
    assert.deepStrictEqual(exportedTypes(ADJUSTMENT_MODULE), ['Adjustment', 'AdjustmentType']);
    const code = readSource(ADJUSTMENT_MODULE);
    assert.match(code, /export\s+const\s+adjustmentTypeSchema\b/);
    assert.match(code, /export\s+const\s+adjustmentParamsSchema\b/);
    assert.match(code, /export\s+const\s+adjustmentSchema\b/);
  });

  it('agent.ts exports the four contracted schemas and declares the three contracted types', () => {
    assert.deepStrictEqual(exportedValues(AGENT_MODULE), [
      'agentOutputSchema',
      'agentSnapshotSchema',
      'agentSnapshotSessionSchema',
      'proposedAdjustmentSchema',
    ]);
    const types = exportedTypes(AGENT_MODULE);
    for (const required of ['AgentOutput', 'AgentSnapshot', 'ProposedAdjustment']) {
      assert.ok(types.includes(required), `agent.ts must declare the ${required} type`);
    }
    // Only erased type declarations may exceed the card's list (DR-27 B precedent):
    // no extra runtime export is allowed (asserted on the value list above).
    for (const extra of types) {
      assert.equal(
        /^(?:Agent|Proposed)\w*$/.test(extra),
        true,
        `agent.ts must not export an unrelated type: ${extra}`,
      );
    }
  });

  it('no F06 module default-exports or re-exports another package', () => {
    for (const [name, path] of F06_MODULES) {
      const code = readSource(path);
      assert.equal(/\bexport\s+default\b/.test(code), false, `${name} must not default-export`);
      assert.equal(/from\s+['"]@coach\//.test(code), false, `${name} must not import a package`);
      assert.equal(/from\s+['"]node:/.test(code), false, `${name} must not import a node builtin`);
    }
  });
});

describe('AC-F06-8 — proposedAdjustmentSchema is defined once and reused', () => {
  it('exactly one module defines proposedAdjustmentSchema, and only in agent.ts', () => {
    const definitions = modulesMatching(/export\s+const\s+proposedAdjustmentSchema\s*[:=]/);
    assert.deepStrictEqual(definitions, ['domain/agent.ts']);
    for (const relative of listSourceModules()) {
      const count = countMatches(
        join(SHARED_SRC, relative),
        /(?:\bconst|:)\s*proposedAdjustmentSchema\s*=/g,
      );
      assert.ok(count <= 1, `${relative} declares proposedAdjustmentSchema more than once`);
    }
  });

  it('agent.ts defines the proposal shape exactly once (one params/reason pair)', () => {
    assert.equal(
      countMatches(AGENT_MODULE, /\bparams\s*:/g),
      1,
      'agent.ts must define the proposal params shape exactly once',
    );
    assert.equal(
      countMatches(AGENT_MODULE, /\breason\s*:/g),
      1,
      'agent.ts must define the proposal reason shape exactly once',
    );
  });

  it('both agent.ts consumers reference the shared schema object', () => {
    const references = countMatches(AGENT_MODULE, /\bproposedAdjustmentSchema\b/g);
    assert.ok(
      references >= 3,
      `expected the definition plus two consumers, found ${references} references`,
    );
    assert.ok(
      countMatches(AGENT_MODULE, /z\.array\(\s*proposedAdjustmentSchema\b/g) >= 2,
      'engine.proposedAdjustments and AgentOutput.proposedAdjustments must both use z.array(proposedAdjustmentSchema)',
    );
  });

  it('no other module re-declares the §5.4 proposal literal', () => {
    // `type`/`params`/`reason` together only exist in the one proposal shape and
    // in the Adjustment record (which additionally carries the envelope and the
    // adjustment-only fields) — never a second proposal copy.
    const candidates = modulesMatching(/\bparams\s*:/).filter(
      (relative) =>
        /\breason\s*:/.test(readSource(join(SHARED_SRC, relative))) &&
        /\bpriority\s*:/.test(readSource(join(SHARED_SRC, relative))),
    );
    assert.deepStrictEqual(
      candidates.filter((relative) => relative !== 'domain/agent.ts'),
      [],
      'found a second proposal-shaped literal outside domain/agent.ts',
    );
  });
});

describe('AC-F06-9 — envelope reuse in the records, no envelope in the payloads', () => {
  it('advice.ts and adjustment.ts spread the F01 recordBaseShape instead of re-declaring it', () => {
    for (const [name, path] of [
      ['advice.ts', ADVICE_MODULE],
      ['adjustment.ts', ADJUSTMENT_MODULE],
    ]) {
      const code = readSource(path);
      assert.match(code, /recordBaseShape/, `${name} must embed the F01 record envelope`);
      for (const field of ['createdAt', 'updatedAt', 'deletedAt', 'schemaVersion']) {
        assert.equal(
          new RegExp(`\\b${field}\\s*:`).test(code),
          false,
          `${name} must not re-declare ${field}`,
        );
      }
    }
  });

  it('agent.ts declares no record envelope at all', () => {
    const code = readSource(AGENT_MODULE);
    for (const field of ['recordBaseShape', 'createdAt', 'updatedAt', 'deletedAt']) {
      assert.equal(
        new RegExp(field).test(code),
        false,
        `agent.ts must not mention the record envelope field ${field}`,
      );
    }
    assert.equal(/\bid\s*:/m.test(code), false, 'agent.ts must not declare a bare id field');
    assert.match(code, /snapshotVersion\s*:/, 'the snapshot carries snapshotVersion');
    assert.match(code, /schemaVersion\s*:/, 'the output carries schemaVersion');
  });
});

describe('REQ-F06-8 — untrusted text is validated with safeTextSchema', () => {
  it('every AI-facing text field goes through safeTextSchema', () => {
    const expected = new Map([
      ['advice.ts', 1], // message
      ['adjustment.ts', 1], // reason
      ['agent.ts', 6], // summary, observations[], recommendation text+basis, questions, userNote, engine advice message, proposal reason
    ]);
    for (const [name, minimum] of expected) {
      const path = join(SHARED_SRC, 'domain', name);
      const count = countMatches(path, /\bsafeTextSchema\s*\(/g);
      assert.ok(
        count >= minimum,
        `${name} must validate its free text with safeTextSchema (found ${count}, expected >= ${minimum})`,
      );
    }
  });

  it('no module executes a string', () => {
    const EXECUTION_PATHS = [
      [/\beval\s*\(/, 'eval('],
      [/\bnew\s+Function\s*\(/, 'new Function('],
      [/\bFunction\s*\(/, 'Function('],
      [/\brequire\s*\(/, 'require('],
      [/\bimport\s*\(/, 'dynamic import('],
      [/\bvm\s*\./, 'vm module usage'],
    ];
    for (const relative of listSourceModules()) {
      const code = readSource(join(SHARED_SRC, relative));
      for (const [pattern, label] of EXECUTION_PATHS) {
        assert.equal(pattern.test(code), false, `${relative} must not contain ${label}`);
      }
    }
  });

  it('no AI-facing string is HTML-escaped or decoded in the schemas', () => {
    for (const [name, path] of F06_MODULES) {
      const code = readSource(path);
      for (const forbidden of [/&lt;/, /&amp;/, /&quot;/, /&#\d+;/, /dangerouslySetInnerHTML/]) {
        assert.equal(forbidden.test(code), false, `${name} must not transform HTML entities`);
      }
    }
  });
});

describe('DR-17 — strict objects, no coercion, no defaults, no suppressions', () => {
  const FORBIDDEN_FORMS = [
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/\.strip\s*\(/, '.strip() (schemas must be strict objects)'],
    [/\.loose\s*\(/, '.loose()'],
    [/\.catchall\s*\(/, '.catchall()'],
    [/z\s*\.\s*object\s*\(/, 'z.object() (must be z.strictObject)'],
    [/zod\/mini/, 'zod/mini'],
    [/z\.coerce\b/, 'z.coerce (no type coercion on untrusted input)'],
    [/\.default\s*\(/, '.default() (no silent defaults)'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'typescript suppression comment'],
  ];

  for (const [name, path] of F06_MODULES) {
    it(`${name} uses only strict objects and no forbidden zod form`, () => {
      const code = readSource(path);
      assert.match(code, /z\s*\.\s*strictObject\s*\(/, `${name} must use z.strictObject`);
      for (const [pattern, label] of FORBIDDEN_FORMS) {
        assert.equal(pattern.test(code), false, `${name} must not contain ${label}`);
      }
    });
  }

  it('every object in the three modules is declared as a strict object', () => {
    for (const [name, path] of F06_MODULES) {
      const code = readSource(path);
      const objects = [...code.matchAll(/z\s*\.\s*(strictObject|object)\s*\(/g)].map(
        (match) => match[1],
      );
      assert.ok(objects.length >= 1, `${name} must declare at least one strict object`);
      assert.deepStrictEqual(
        [...new Set(objects)],
        ['strictObject'],
        `${name} must not use a loose z.object()`,
      );
    }
  });
});

describe('purity — no I/O, network, logging, clock or randomness', () => {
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
    [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
    [/\bprocess\b/, 'process'],
    [/\bnavigator\b/, 'navigator'],
    [/\bDate\.now\b/, 'Date.now'],
    [/\bnew Date\s*\(\s*\)/, 'new Date()'],
    [/\bMath\.random\b/, 'Math.random'],
    [/\bcrypto\b/, 'crypto'],
    [/\bperformance\.now\b/, 'performance.now'],
    [/\bsetTimeout\b|\bsetInterval\b/, 'a timer'],
  ];

  for (const [name, path] of F06_MODULES) {
    it(`${name} imports only zod or relative modules`, () => {
      const code = readSource(path);
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      assert.ok(specifiers.length > 0, `${name} must import its dependencies explicitly`);
      for (const specifier of specifiers) {
        assert.ok(
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
          `${name}: import "${specifier}" is neither zod nor a relative module`,
        );
      }
    });

    it(`${name} performs no I/O, logging, clock or randomness read`, () => {
      const code = readSource(path);
      for (const [pattern, label] of FORBIDDEN) {
        assert.equal(pattern.test(code), false, `${name} must not use ${label}`);
      }
    });
  }

  it('no module in packages/shared/src names a credential-shaped field', () => {
    for (const relative of listSourceModules()) {
      const code = readSource(join(SHARED_SRC, relative));
      for (const field of ['apiKey', 'api_key', 'password', 'secret', 'accessToken']) {
        assert.equal(
          new RegExp(`\\b${field}\\b`).test(code),
          false,
          `${relative} must not name the credential field ${field}`,
        );
      }
    }
  });

  it('the three F06 modules declare no apiKey/token/secret/password field', () => {
    for (const [name, path] of F06_MODULES) {
      const code = readSource(path);
      for (const field of ['apiKey', 'token', 'secret', 'password']) {
        assert.equal(
          new RegExp(`\\b${field}\\b`).test(code),
          false,
          `${name} must not name the credential field ${field}`,
        );
      }
    }
  });

  it('the three F06 modules never log or transmit validation results', () => {
    for (const [name, path] of F06_MODULES) {
      const code = readSource(path);
      for (const pattern of [/console/, /logger/, /\.log\s*\(/, /reportError/]) {
        assert.equal(pattern.test(code), false, `${name} must not log anything`);
      }
    }
  });
});

describe('REQ-F06-9 — the barrel re-exports the three new modules', () => {
  const source = readFileSync(BARREL, 'utf8');

  it('index.ts re-exports ./domain/advice, ./domain/adjustment and ./domain/agent', () => {
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/advice['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/adjustment['"]\s*;?/);
    assert.match(source, /export\s+\*\s+from\s+['"]\.\/domain\/agent['"]\s*;?/);
  });

  it('index.ts still carries no import statement and no default export', () => {
    assert.equal(/^\s*import\s/m.test(source), false, 'the barrel must not import anything');
    assert.equal(/export\s+default\b/.test(source), false, 'the barrel must not default-export');
  });
});

describe('colocated F06 tests hygiene', () => {
  it('no F06 colocated test is skipped, focused or marked todo', () => {
    for (const file of [
      'domain/advice.test.ts',
      'domain/adjustment.test.ts',
      'domain/agent.test.ts',
    ]) {
      const path = join(SHARED_SRC, file);
      assert.ok(existsSync(path), `missing colocated test ${file}`);
      const source = readFileSync(path, 'utf8');
      assert.equal(
        /\b(?:it|test|describe)\.(?:skip|only|todo)\b/.test(source),
        false,
        `${file} contains a skipped/focused/todo test`,
      );
    }
  });
});
