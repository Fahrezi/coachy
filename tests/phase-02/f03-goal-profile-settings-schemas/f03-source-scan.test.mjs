/**
 * F03 — Source-scan guards for the three domain modules
 * (REQ-F03-1..REQ-F03-8, AC-F03-7, AC-F03-9).
 *
 * Read-only static checks the runtime tests cannot express:
 *   - `settings.ts` carries no credential identifier or comment
 *     (apiKey / key / token / secret / password) — AC-F03-7;
 *   - no zod `.default()` anywhere in the domain modules (REQ-F03-5), and no
 *     default-timezone constant;
 *   - no `.passthrough()`, no `any`, no `zod/mini`, no coercion (REQ-F03-7);
 *   - every module declares its contracted type alias and imports only `zod`
 *     plus relative F01 modules;
 *   - no module performs I/O, logging, clock or randomness reads
 *     (REQ-F03-6, purity invariant).
 *
 * Deterministic, no network. Run: node --test tests/phase-02/f03-*\/*.test.mjs
 */
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

const REPO_ROOT = join(import.meta.dirname, '..', '..', '..');
const DOMAIN_DIR = join(REPO_ROOT, 'packages', 'shared', 'src', 'domain');

const MODULES = ['goal', 'profile', 'settings'];

const readModule = (name) => readFileSync(join(DOMAIN_DIR, `${name}.ts`), 'utf8');

/** Remove block and line comments so prose can never trip a code guard. */
function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
}

describe('AC-F03-7 — no secret field or identifier in settings.ts', () => {
  const code = stripComments(readModule('settings'));

  it('uses no credential word in its code (comments stripped)', () => {
    const patterns = [
      [/apikey/i, 'apiKey'],
      [/\bkey\b/i, 'key'],
      [/\btoken\b/i, 'token'],
      [/\bsecret\b/i, 'secret'],
      [/\bpassword\b/i, 'password'],
      [/\bpasswd\b/i, 'passwd'],
      [/\bcredential/i, 'credential'],
    ];

    for (const [pattern, label] of patterns) {
      assert.equal(
        pattern.test(code),
        false,
        `packages/shared/src/domain/settings.ts must not use ${label}`,
      );
    }
  });

  it('declares no string literal that names a credential field', () => {
    const literals = [...code.matchAll(/['"]([A-Za-z_$][\w$]*)['"]/g)].map((match) => match[1]);
    for (const literal of literals) {
      assert.equal(
        /(api[-_]?key|^key$|token|secret|password|passwd|credential)/i.test(literal),
        false,
        `settings.ts names a credential-looking literal: ${literal}`,
      );
    }
  });

  it('declares no property whose name looks like a credential', () => {
    const declared = [...code.matchAll(/^\s*([A-Za-z_$][\w$]*)\s*:/gm)].map((match) => match[1]);
    assert.ok(declared.length > 0, 'expected declared schema keys in settings.ts');
    for (const name of declared) {
      assert.equal(
        /(api[-_]?key|^key$|token|secret|password|passwd|credential)/i.test(name),
        false,
        `settings.ts declares a credential-looking property: ${name}`,
      );
    }
  });

  it('performs no read, write, network call or logging', () => {
    const forbidden = [
      [/\bconsole\s*\./, 'console.*'],
      [/\bfetch\s*\(/, 'fetch('],
      [/\bXMLHttpRequest\b/, 'XMLHttpRequest'],
      [/\blocalStorage\b/, 'localStorage'],
      [/\bsessionStorage\b/, 'sessionStorage'],
      [/\bindexedDB\b/, 'indexedDB'],
      [/\bdocument\.cookie\b/, 'document.cookie'],
      [/readFile|writeFile|createReadStream|createWriteStream/, 'filesystem access'],
      [/\bprocess\b/, 'process'],
      [/\bnavigator\b/, 'navigator'],
    ];

    for (const [pattern, label] of forbidden) {
      assert.equal(
        pattern.test(code),
        false,
        `settings.ts must not use ${label} (UserSettings stores no device secret and does no I/O)`,
      );
    }
  });
});

describe('REQ-F03-5 — no zod .default() and the single budget constant', () => {
  for (const name of MODULES) {
    it(`${name}.ts calls no .default() and declares no default timezone`, () => {
      const code = stripComments(readModule(name));
      assert.equal(/\.default\s*\(/.test(code), false, `${name}.ts must not call zod .default()`);
      assert.equal(
        /\bDEFAULT_(?!AI_MONTHLY_CALL_BUDGET\b)/.test(code),
        false,
        `${name}.ts must not declare another DEFAULT_* constant`,
      );
      assert.equal(
        /DEFAULT_TIMEZONE|defaultTimezone|DEFAULT_TZ/.test(code),
        false,
        `${name}.ts must not declare a default timezone constant`,
      );
    });
  }

  it('settings.ts declares DEFAULT_AI_MONTHLY_CALL_BUDGET = 20', () => {
    const code = stripComments(readModule('settings'));
    assert.match(
      code,
      /export\s+const\s+DEFAULT_AI_MONTHLY_CALL_BUDGET\b[^=\n]*=\s*20\b/,
      'settings.ts must export DEFAULT_AI_MONTHLY_CALL_BUDGET = 20',
    );
  });
});

describe('REQ-F03-7 — strict schemas only', () => {
  const forbidden = [
    [/\.passthrough\s*\(/, '.passthrough()'],
    [/\.strip\s*\(/, '.strip() (schemas must be strict objects)'],
    [/\.loose\s*\(/, '.loose()'],
    [/\.catchall\s*\(/, '.catchall()'],
    [/\bz\.object\s*\(/, 'z.object() (must be z.strictObject)'],
    [/zod\/mini/, 'zod/mini'],
    [/z\.coerce\b/, 'z.coerce (no type coercion on untrusted input)'],
    [/(?::\s*any\b|\bas\s+any\b|<any>|any\[\])/, 'explicit any'],
    [/@ts-ignore|@ts-expect-error|@ts-nocheck/, 'typescript suppression comment'],
  ];

  for (const name of MODULES) {
    it(`${name}.ts uses no passthrough/loose/object/coerce/any form`, () => {
      const code = stripComments(readModule(name));
      for (const [pattern, label] of forbidden) {
        assert.equal(pattern.test(code), false, `${name}.ts must not contain ${label}`);
      }
    });

    it(`${name}.ts imports only zod or relative modules`, () => {
      const code = stripComments(readModule(name));
      const specifiers = [
        ...code.matchAll(/^\s*import\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
        ...code.matchAll(/^\s*export\s[^;]*?from\s+['"]([^'"]+)['"]/gm),
      ].map((match) => match[1]);

      for (const specifier of specifiers) {
        assert.ok(
          specifier === 'zod' || specifier.startsWith('./') || specifier.startsWith('../'),
          `${name}.ts: import "${specifier}" is neither zod nor a relative module`,
        );
      }
    });

    it(`${name}.ts contains no clock, randomness or crypto read`, () => {
      const code = stripComments(readModule(name));
      for (const [pattern, label] of [
        [/\bDate\.now\b/, 'Date.now'],
        [/\bnew Date\s*\(\s*\)/, 'new Date()'],
        [/\bMath\.random\b/, 'Math.random'],
        [/\bcrypto\b/, 'crypto'],
        [/\bperformance\.now\b/, 'performance.now'],
      ]) {
        assert.equal(pattern.test(code), false, `${name}.ts must not reference ${label}`);
      }
    });
  }
});

describe('REQ-F03-1..4 — contracted type aliases and source layout', () => {
  it('the three modules exist and declare their contracted type aliases', () => {
    for (const name of MODULES) {
      const file = join(DOMAIN_DIR, `${name}.ts`);
      assert.ok(existsSync(file), `missing module packages/shared/src/domain/${name}.ts`);
    }

    assert.match(stripComments(readModule('goal')), /export\s+type\s+Goal\s*=\s*z\.infer</);
    assert.match(stripComments(readModule('profile')), /export\s+type\s+RunResult\s*=\s*z\.infer</);
    assert.match(
      stripComments(readModule('profile')),
      /export\s+type\s+FitnessProfile\s*=\s*z\.infer</,
    );
    assert.match(
      stripComments(readModule('settings')),
      /export\s+type\s+UserSettings\s*=\s*z\.infer</,
    );
  });

  it('every module uses z.strictObject for its schema(s)', () => {
    assert.match(stripComments(readModule('goal')), /z\.strictObject\s*\(/);
    assert.match(stripComments(readModule('profile')), /z\.strictObject\s*\(/);
    assert.match(stripComments(readModule('settings')), /z\.strictObject\s*\(/);
  });

  it('injuryHistorySchema is the single enum definition and is declared in profile.ts', () => {
    const profileCode = stripComments(readModule('profile'));
    assert.match(
      profileCode,
      /export\s+const\s+injuryHistorySchema\s*=\s*z\.enum\s*\(\s*\[\s*'none'\s*,\s*'minor'\s*,\s*'recurring'\s*\]\s*\)/,
    );

    for (const name of ['goal', 'settings']) {
      const code = stripComments(readModule(name));
      assert.equal(
        /injuryHistory/.test(code),
        false,
        `${name}.ts must not re-declare the injuryHistory enum (single definition in profile.ts)`,
      );
    }
  });
});
