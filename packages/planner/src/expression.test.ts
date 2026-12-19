import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from './config';
import {
  evaluateExpression,
  parseExpression,
  type ExpressionNode,
  type ExpressionVariables,
} from './expression';

const PROFILE: ExpressionVariables = {
  longestRecentRunKm: 10,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  experienceMonths: 36,
};

function parseOk(source: string): ExpressionNode {
  const result = parseExpression(source);
  expect(result.ok).toBe(true);
  if (!result.ok) {
    throw new Error(`Expected ${JSON.stringify(source)} to parse: ${result.message}`);
  }
  return result.node;
}

function evaluateSource(source: string, variables: ExpressionVariables = PROFILE): number {
  return evaluateExpression(parseOk(source), variables);
}

function expectRejected(source: string): string {
  const result = parseExpression(source);
  expect(result.ok).toBe(false);
  if (result.ok) {
    throw new Error(`Expected ${JSON.stringify(source)} to be rejected`);
  }
  expect(typeof result.message).toBe('string');
  expect(result.message.length).toBeGreaterThan(0);
  return result.message;
}

function deepFreeze(value: unknown): unknown {
  if (value !== null && typeof value === 'object') {
    for (const key of Object.keys(value)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}

describe('parseExpression — vocabulary stays in sync with PLANNER_LIMITS (REQ-F02-3/4)', () => {
  it('accepts exactly the four PLANNER_LIMITS variables and three functions', () => {
    expect(PLANNER_LIMITS.expressionVariables).toEqual([
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'experienceMonths',
    ]);
    expect(PLANNER_LIMITS.expressionFunctions).toEqual(['max', 'min', 'round']);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(PLANNER_LIMITS.maxExpressionDepth).toBe(8);

    for (const name of PLANNER_LIMITS.expressionVariables) {
      expect(parseOk(name)).toEqual({ kind: 'variable', name });
    }

    expect(parseOk('max(1, 2)').kind).toBe('max');
    expect(parseOk('min(1, 2)').kind).toBe('min');
    expect(parseOk('round(1)').kind).toBe('round');
  });
});

describe('parseExpression — contracted AST and evaluation (AC-F02-3)', () => {
  it('parses the card example to the call AST with arithmetic arguments', () => {
    const node = parseOk('max(longestRecentRunKm + 1, 10)');

    expect(node).toEqual({
      kind: 'max',
      arguments: [
        {
          kind: 'binary',
          operator: '+',
          left: { kind: 'variable', name: 'longestRecentRunKm' },
          right: { kind: 'number', value: 1 },
        },
        { kind: 'number', value: 10 },
      ],
    });

    expect(evaluateExpression(node, PROFILE)).toBe(11);
    expect(evaluateExpression(node, { ...PROFILE, longestRecentRunKm: 5 })).toBe(10);
    expect(evaluateExpression(node, { ...PROFILE, longestRecentRunKm: 8 })).toBe(10);
    expect(evaluateExpression(node, { ...PROFILE, longestRecentRunKm: 12.5 })).toBe(13.5);
  });

  it('parses number and variable leaf nodes', () => {
    expect(parseOk('10')).toEqual({ kind: 'number', value: 10 });
    expect(parseOk('1.5')).toEqual({ kind: 'number', value: 1.5 });
    expect(parseOk('-2.5')).toEqual({ kind: 'number', value: -2.5 });
    expect(parseOk('runsPerWeek')).toEqual({ kind: 'variable', name: 'runsPerWeek' });
  });

  it('honours operator precedence and left associativity', () => {
    expect(evaluateSource('1 + 2 * 3')).toBe(7);
    expect(evaluateSource('(1 + 2) * 3')).toBe(9);
    expect(evaluateSource('2 + 3 * 4 - 6 / 3')).toBe(12);
    expect(evaluateSource('10 - 3 - 2')).toBe(5);
    expect(evaluateSource('8 / 4 / 2')).toBe(1);
    expect(evaluateSource('1 - 2 + 3')).toBe(2);
    expect(evaluateSource('2 * 3 / 4')).toBe(1.5);
    expect(evaluateSource('2 * (3 + 4) - 5')).toBe(9);
    expect(evaluateSource('((1 + 2) * (3 + 4))')).toBe(21);
  });

  it('supports every arithmetic operator and parenthesised grouping', () => {
    expect(evaluateSource('7 + 5')).toBe(12);
    expect(evaluateSource('7 - 5')).toBe(2);
    expect(evaluateSource('7 * 5')).toBe(35);
    expect(evaluateSource('7 / 5')).toBe(1.4);
    expect(evaluateSource('  ( (1) )  ')).toBe(1);
  });

  it('evaluates all four variables to their supplied values', () => {
    expect(evaluateSource('longestRecentRunKm')).toBe(10);
    expect(evaluateSource('avgWeeklyKm4w')).toBe(25);
    expect(evaluateSource('runsPerWeek')).toBe(4);
    expect(evaluateSource('experienceMonths')).toBe(36);

    expect(
      evaluateSource('longestRecentRunKm + avgWeeklyKm4w + runsPerWeek + experienceMonths'),
    ).toBe(75);
  });

  it('evaluates the three named functions with multiple arguments and nesting', () => {
    expect(evaluateSource('max(1, 2, 3)')).toBe(3);
    expect(evaluateSource('min(5, 3, 4, 2)')).toBe(2);
    expect(evaluateSource('max(round(2.5), min(1.2, 0.8))')).toBe(3);
    expect(evaluateSource('round(max(1.2, 1.8))')).toBe(2);
    expect(evaluateSource('max(1 + 1, 3 * 1)')).toBe(3);
    expect(evaluateSource('min(max(1, 2), round(4.4))')).toBe(2);
  });

  it('rounds half up toward positive infinity like Math.round', () => {
    expect(evaluateSource('round(2.4)')).toBe(2);
    expect(evaluateSource('round(2.5)')).toBe(3);
    expect(evaluateSource('round(1.5)')).toBe(2);
    expect(evaluateSource('round(-1.4)')).toBe(-1);
    expect(evaluateSource('round(-1.5)')).toBe(-1);
    expect(evaluateSource('round(-2.5)')).toBe(-2);
    expect(evaluateSource('round(0.5)')).toBe(1);
    expect(evaluateSource('round(-0.5)')).toBe(-0);
  });

  it('accepts a negative numeric literal only as a factor', () => {
    expect(evaluateSource('-5')).toBe(-5);
    expect(evaluateSource('max(-1, -2)')).toBe(-1);
    expect(evaluateSource('min(-1, -2)')).toBe(-2);
    expect(evaluateSource('(-3) * (-4)')).toBe(12);
    expect(evaluateSource('2 * -3')).toBe(-6);
    expect(evaluateSource('10 + -2')).toBe(8);
  });

  it('uses IEEE-754 double arithmetic', () => {
    expect(evaluateSource('0.1 + 0.2')).toBe(0.1 + 0.2);
    expect(evaluateSource('1 / 3')).toBe(1 / 3);
    expect(evaluateSource('1 / 3 * 3')).toBe(1);
  });

  it('returns a fresh result object and fresh AST per call', () => {
    const first = parseExpression('1 + 2');
    const second = parseExpression('1 + 2');

    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    expect(first).not.toBe(second);
    if (!first.ok || !second.ok) {
      throw new Error('Expected both parses to succeed');
    }
    expect(first.node).toEqual(second.node);
    expect(first.node).not.toBe(second.node);
  });
});

describe('parseExpression — depth and length boundaries (REQ-F02-4)', () => {
  it('accepts parenthesis nesting to depth 8 and rejects depth 9', () => {
    const depth8 = `${'('.repeat(8)}1${')'.repeat(8)}`;
    const depth9 = `${'('.repeat(9)}1${')'.repeat(9)}`;

    expect(evaluateSource(depth8)).toBe(1);
    const message = expectRejected(depth9);
    expect(message).toMatch(/depth/i);
  });

  it('accepts call nesting to depth 8 and rejects depth 9', () => {
    const depth8 = `${'max(1, '.repeat(7)}max(1, 2)${')'.repeat(7)}`;
    const depth9 = `${'max(1, '.repeat(8)}max(1, 2)${')'.repeat(8)}`;

    expect(evaluateSource(depth8)).toBe(2);
    const message = expectRejected(depth9);
    expect(message).toMatch(/depth/i);
  });

  it('accepts a 500-character expression and rejects a 501-character one', () => {
    const base = 'max(longestRecentRunKm + 1, 10)';
    const accepted = base + ' '.repeat(500 - base.length);
    expect(accepted.length).toBe(500);
    expect(evaluateSource(accepted)).toBe(11);

    const leading = ' '.repeat(500 - base.length) + base;
    expect(leading.length).toBe(500);
    expect(evaluateSource(leading)).toBe(11);

    const rejected = `${accepted} `;
    expect(rejected.length).toBe(501);
    const message = expectRejected(rejected);
    expect(message).toMatch(/500/);
  });

  it('accepts the arity boundaries: max/min 2 args, round exactly 1', () => {
    expect(evaluateSource('max(1, 2)')).toBe(2);
    expect(evaluateSource('min(1, 2)')).toBe(1);
    expect(evaluateSource('round(1)')).toBe(1);
    expect(evaluateSource('max(1, 2, 3, 4, 5)')).toBe(5);
    expect(evaluateSource('min(5, 4, 3, 2, 1)')).toBe(1);
    expect(evaluateSource('max (1, 2)')).toBe(2);
  });
});

describe('parseExpression — invalid and hostile sources (AC-F02-4)', () => {
  it.each([
    '',
    '   ',
    '1 +',
    '+ 1',
    '1 + +2',
    '1 - ',
    '* 1',
    '1 *',
    '1 /',
    '1 / / 2',
    '/ 1',
    '()',
    '(1',
    '1)',
    '((1)',
    '1 2',
    '1 2 + 3',
    'max()',
    'max(1)',
    'min()',
    'min(1)',
    'round()',
    'round(1, 2)',
    'round(1, 2, 3)',
    'max(1,)',
    'max(, 1)',
    'max(1,,2)',
    'max(1, 2',
    'max 1, 2',
    'max',
    'min',
    'round',
    'max + 1',
    'runsPerWeek(1)',
    '1(2)',
    '1,2',
    ',1',
    '1.2.3',
    '1.',
    '.5',
    '1..2',
    '01e2',
    '1e3',
    '1E3',
    '0x10',
    '0b10',
    '0o10',
    '10 % 3',
    '1 % 2',
    'a.b',
    '1.2.b',
    '1!',
    '!1',
    '1 = 2',
    '1 == 1',
    '1 != 2',
    '1 & 2',
    '1 && 2',
    '1 | 2',
    '1 || 2',
    '1 ? 2 : 3',
    '1 ^ 2',
    '1 ~ 2',
    "eval('1')",
    'eval(1)',
    "Function('return 1')()",
    'constructor',
    '__proto__',
    'prototype',
    'globalThis',
    'process.exit(1)',
    'process',
    'require("fs")',
    'import("fs")',
    'unknownFunction(1, 2)',
    'foo',
    'a1',
    '_x',
    '`1 + 2`',
    "'1'",
    '"1"',
    ';',
    '1; eval(1)',
    '1;',
    '{a: 1}',
    '{}',
    '[1]',
    '[]',
    '=>',
    '1 => 2',
    '\\1',
    '1\n+2',
    '1\r+2',
    '1\t+2',
    '1\u0000+2',
    '1\u00a0+2',
    '1\u2028+2',
    '1 + 2 # comment',
    '1 + 2 // comment',
    '1 + 2 /* comment */',
    ' '.repeat(501),
    '1' + ' '.repeat(500),
  ])('rejects %j with a message', (source) => {
    expectRejected(source);
  });

  it('names the offending fragment in the rejection message', () => {
    expect(expectRejected("eval('1')")).toContain('eval');
    expect(expectRejected("Function('return 1')()")).toContain('Function');
    expect(expectRejected('constructor')).toContain('constructor');
    expect(expectRejected('__proto__')).toContain('__proto__');
    expect(expectRejected('prototype')).toContain('prototype');
    expect(expectRejected('globalThis')).toContain('globalThis');
    expect(expectRejected('process.exit(1)')).toContain('process');
    expect(expectRejected('require("fs")')).toContain('require');
    expect(expectRejected('import("fs")')).toContain('import');
    expect(expectRejected('unknownFunction(1, 2)')).toContain('unknownFunction');
    expect(expectRejected('1e3')).toContain('1e3');
    expect(expectRejected('0x10')).toContain('0x10');
    expect(expectRejected('10 % 3')).toContain('%');
    expect(expectRejected(';')).toContain(';');
    expect(expectRejected('{a: 1}')).toContain('{');
    expect(expectRejected('[1]')).toContain('[');
    expect(expectRejected('=>')).toContain('=');
    expect(expectRejected('`1 + 2`')).toContain('`');
    expect(expectRejected('1\n+2')).toContain('newline');
    expect(expectRejected('1 2')).toContain('2');
    expect(expectRejected('max(1)')).toContain('max');
    expect(expectRejected('round(1, 2)')).toContain('round');
    expect(expectRejected('max(1,)')).toContain(',');
  });

  it('returns ok:false with a message for non-string casts without throwing', () => {
    const nonStrings: unknown[] = [
      null,
      undefined,
      0,
      42,
      NaN,
      true,
      {},
      [],
      ['1'],
      Symbol('1'),
      7n,
      () => '1',
    ];

    for (const value of nonStrings) {
      let result: ReturnType<typeof parseExpression> | undefined;
      expect(() => {
        result = parseExpression(value as unknown as string);
      }).not.toThrow();
      expect(result?.ok).toBe(false);
      if (result !== undefined && !result.ok) {
        expect(result.message.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('evaluateExpression — fail-closed RangeError contract (AC-F02-5)', () => {
  it('throws RangeError for division by zero and non-finite results', () => {
    for (const source of ['1 / 0', '0 / 0', '1 / (2 - 2)', '1 / -0']) {
      const node = parseOk(source);
      expect(() => evaluateExpression(node, PROFILE)).toThrow(RangeError);
      expect(() => evaluateExpression(node, PROFILE)).toThrow(/division by zero/i);
    }

    const overflow: ExpressionNode = {
      kind: 'binary',
      operator: '*',
      left: { kind: 'number', value: 1e308 },
      right: { kind: 'number', value: 10 },
    };
    expect(() => evaluateExpression(overflow, PROFILE)).toThrow(RangeError);
    expect(() => evaluateExpression(overflow, PROFILE)).toThrow(/finite/i);

    const nonFiniteLiteral: ExpressionNode = { kind: 'number', value: Infinity };
    expect(() => evaluateExpression(nonFiniteLiteral, PROFILE)).toThrow(RangeError);
    expect(() => evaluateExpression(nonFiniteLiteral, PROFILE)).toThrow(/finite/i);

    const nanLiteral: ExpressionNode = { kind: 'number', value: NaN };
    expect(() => evaluateExpression(nanLiteral, PROFILE)).toThrow(RangeError);
  });

  it('throws RangeError naming an unknown variable at evaluation', () => {
    const unknown = { kind: 'variable', name: 'notAProfileVariable' } as unknown as ExpressionNode;

    expect(() => evaluateExpression(unknown, PROFILE)).toThrow(RangeError);
    expect(() => evaluateExpression(unknown, PROFILE)).toThrow(/unknown variable/i);
    expect(() => evaluateExpression(unknown, PROFILE)).toThrow(/notAProfileVariable/);

    const badName = { kind: 'variable', name: 123 } as unknown as ExpressionNode;
    expect(() => evaluateExpression(badName, PROFILE)).toThrow(RangeError);
  });

  it('throws RangeError when a reached variable value is not a finite number', () => {
    const node = parseOk('runsPerWeek');
    const badValues: unknown[] = [NaN, Infinity, -Infinity, '4', null, undefined, true, {}, []];

    for (const badValue of badValues) {
      const variables = { ...PROFILE, runsPerWeek: badValue } as unknown as ExpressionVariables;
      expect(() => evaluateExpression(node, variables)).toThrow(RangeError);
      expect(() => evaluateExpression(node, variables)).toThrow(/runsPerWeek/);
      expect(() => evaluateExpression(node, variables)).toThrow(/finite/i);
    }

    const missing: Record<string, unknown> = { ...PROFILE };
    delete missing.runsPerWeek;
    expect(() => evaluateExpression(node, missing as unknown as ExpressionVariables)).toThrow(
      RangeError,
    );
  });

  it('throws RangeError for malformed ExpressionNode casts without a TypeError', () => {
    const numberNode: ExpressionNode = { kind: 'number', value: 1 };
    const malformedNodes: unknown[] = [
      Symbol('node'),
      null,
      undefined,
      0,
      1,
      'number',
      true,
      [],
      {},
      { kind: 'unknown' },
      { kind: 42 },
      { kind: Symbol('kind') },
      { kind: 'number' },
      { kind: 'number', value: '1' },
      { kind: 'variable' },
      { kind: 'variable', name: Symbol('name') },
      { kind: 'max' },
      { kind: 'max', arguments: null },
      { kind: 'max', arguments: [] },
      { kind: 'max', arguments: 'x' },
      { kind: 'max', arguments: [numberNode, null] },
      { kind: 'min', arguments: [numberNode, { kind: 'number', value: Infinity }] },
      { kind: 'round' },
      { kind: 'round', arguments: [] },
      { kind: 'round', arguments: [numberNode, numberNode] },
      { kind: 'round', arguments: numberNode },
      { kind: 'round', arguments: [null] },
      { kind: 'binary', operator: '%', left: numberNode, right: numberNode },
      { kind: 'binary', operator: '+', left: null, right: numberNode },
      { kind: 'binary', operator: '+', left: numberNode },
      { kind: 'binary', operator: Symbol('+'), left: numberNode, right: numberNode },
    ];

    for (const malformed of malformedNodes) {
      expect(() => evaluateExpression(malformed as ExpressionNode, PROFILE)).toThrow(RangeError);
      expect(() => evaluateExpression(malformed as ExpressionNode, PROFILE)).not.toThrow(TypeError);
    }
  });

  it('throws RangeError when the variables argument is not an object', () => {
    const node = parseOk('1');
    for (const variables of [null, undefined, Symbol('vars'), 42, 'vars', []]) {
      expect(() => evaluateExpression(node, variables as unknown as ExpressionVariables)).toThrow(
        RangeError,
      );
    }
  });

  it('never mutates the AST or the variables object', () => {
    const node = parseOk('max(longestRecentRunKm + 1, min(avgWeeklyKm4w, 30))');
    deepFreeze(node);
    const variables: ExpressionVariables = { ...PROFILE };
    Object.freeze(variables);
    const nodeSnapshot = JSON.stringify(node);
    const variablesSnapshot = JSON.stringify(variables);

    const first = evaluateExpression(node, variables);
    const second = evaluateExpression(node, variables);

    expect(first).toBe(25);
    expect(second).toBe(first);
    expect(JSON.stringify(node)).toBe(nodeSnapshot);
    expect(JSON.stringify(variables)).toBe(variablesSnapshot);
  });

  it('is deterministic across repeated evaluations', () => {
    const sources = [
      'max(longestRecentRunKm + 1, 10)',
      'round((avgWeeklyKm4w / runsPerWeek) + experienceMonths / 12)',
      'min(max(1, 2.5), 3 * 2) - 1',
    ];

    for (const source of sources) {
      const node = parseOk(source);
      const first = evaluateExpression(node, PROFILE);
      for (let run = 0; run < 5; run += 1) {
        expect(evaluateExpression(node, PROFILE)).toBe(first);
      }
    }
  });
});
