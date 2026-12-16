/**
 * F03 — UserSettings acceptance tests (REQ-F03-4, REQ-F03-5, REQ-F03-6, REQ-F03-7;
 * AC-F03-6, AC-F03-7, AC-F03-8).
 *
 * Written from the feature card only:
 *   userSettingsSchema = F01 record envelope +
 *     timezone string 1-64,
 *     units 'metric' | 'imperial',
 *     defaultSessionTimes { quality, long, strength } (all hhmmSchema, strict),
 *     ai { enabled boolean, monthlyCallBudget int 0-1000, provider? <=100, model? <=100 } (strict)
 *   DEFAULT_AI_MONTHLY_CALL_BUDGET = 20, nothing else as a default, no zod .default().
 *   No secret field anywhere (apiKey/key/token/secret/password).
 */
import { describe, expect, it } from 'vitest';

import * as settingsModule from '../../../packages/shared/src/domain/settings';
import {
  DEFAULT_AI_MONTHLY_CALL_BUDGET,
  userSettingsSchema,
} from '../../../packages/shared/src/domain/settings';
import {
  ENVELOPE_KEYS,
  envelope,
  expectUnrecognizedKey,
  issuesOf,
  rejectPaths,
  validSettings,
} from './f03-fixtures';

const SESSION_TIME_FIELDS = ['quality', 'long', 'strength'] as const;

describe('AC-F03-6 — UserSettings happy path', () => {
  it('parses the exact card vector unchanged', () => {
    const input = validSettings();
    const result = userSettingsSchema.safeParse(input);

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(input);
      expect(result.data.timezone).toBe('Asia/Jakarta');
      expect(result.data.units).toBe('metric');
      expect(result.data.defaultSessionTimes).toEqual({
        quality: '05:30',
        long: '05:00',
        strength: '18:00',
      });
      expect(result.data.ai).toEqual({ enabled: false, monthlyCallBudget: 20 });
    }
  });

  it.each(['metric', 'imperial'])('accepts units: %s', (units) => {
    const result = userSettingsSchema.safeParse(validSettings({ units }));
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.units).toBe(units);
    }
  });

  it('accepts the ai block with provider and model and with enabled: true', () => {
    const result = userSettingsSchema.safeParse(
      validSettings({
        ai: {
          enabled: true,
          monthlyCallBudget: 1000,
          provider: 'openai-compatible',
          model: 'some-model-name',
        },
      }),
    );
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.ai.provider).toBe('openai-compatible');
      expect(result.data.ai.model).toBe('some-model-name');
    }
  });

  it('accepts a non-null deletedAt', () => {
    expect(
      userSettingsSchema.safeParse(validSettings({ deletedAt: '2026-12-07T00:00:00.000Z' }))
        .success,
    ).toBe(true);
  });
});

describe('AC-F03-6 — UserSettings rejections', () => {
  it.each(['kilometers', 'METRIC', 'Metric', 'miles', '', 'imperial '])(
    'rejects units: %s',
    (units) => {
      const paths = rejectPaths(userSettingsSchema, validSettings({ units }), `units ${units}`);
      expect(paths).toContain('units');
    },
  );

  it.each([null, 0, true, ['metric']])('rejects non-string units: %s', (units) => {
    expect(userSettingsSchema.safeParse(validSettings({ units })).success).toBe(false);
  });

  it.each(['', 'a'.repeat(65), 42, null])('rejects timezone: %s', (timezone) => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({ timezone }),
      `timezone ${String(timezone)}`,
    );
    expect(paths).toContain('timezone');
  });

  it('accepts timezone length bounds 1 and 64', () => {
    expect(userSettingsSchema.safeParse(validSettings({ timezone: 'A' })).success).toBe(true);
    expect(userSettingsSchema.safeParse(validSettings({ timezone: 'a'.repeat(64) })).success).toBe(
      true,
    );
  });

  it.each([
    ['quality', '5:30'],
    ['quality', '05:3'],
    ['long', '24:00'],
    ['long', '23:60'],
    ['strength', '0530'],
    ['strength', '05:30 '],
    ['quality', ''],
    ['quality', 530],
    ['quality', null],
  ])('rejects defaultSessionTimes.%s: %s', (field, value) => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({
        defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00', [field]: value },
      }),
      `defaultSessionTimes.${field}=${String(value)}`,
    );
    expect(paths).toContain(`defaultSessionTimes.${field}`);
  });

  it('accepts the hh:mm boundaries 00:00 and 23:59', () => {
    for (const time of ['00:00', '23:59']) {
      const result = userSettingsSchema.safeParse(
        validSettings({
          defaultSessionTimes: { quality: time, long: time, strength: time },
        }),
      );
      expect(result.success, time).toBe(true);
    }
  });

  it.each(SESSION_TIME_FIELDS)('rejects a missing defaultSessionTimes.%s', (field) => {
    const times: Record<string, unknown> = { quality: '05:30', long: '05:00', strength: '18:00' };
    delete times[field];
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({ defaultSessionTimes: times }),
      `missing defaultSessionTimes.${field}`,
    );
    expect(paths).toContain(`defaultSessionTimes.${field}`);
  });

  it.each([null, 'oops', 42, [], undefined])(
    'rejects a malformed defaultSessionTimes block: %s',
    (defaultSessionTimes) => {
      const input = validSettings();
      if (defaultSessionTimes === undefined) {
        delete input.defaultSessionTimes;
      } else {
        input.defaultSessionTimes = defaultSessionTimes;
      }
      expect(userSettingsSchema.safeParse(input).success).toBe(false);
    },
  );

  it.each([1001, 2000, -1, 20.5, Number.NaN, Number.POSITIVE_INFINITY, '20', null])(
    'rejects ai.monthlyCallBudget: %s',
    (monthlyCallBudget) => {
      const paths = rejectPaths(
        userSettingsSchema,
        validSettings({ ai: { enabled: false, monthlyCallBudget } }),
        `monthlyCallBudget ${String(monthlyCallBudget)}`,
      );
      expect(paths).toContain('ai.monthlyCallBudget');
    },
  );

  it.each([0, 20, 1000])('accepts ai.monthlyCallBudget: %s', (monthlyCallBudget) => {
    expect(
      userSettingsSchema.safeParse(validSettings({ ai: { enabled: false, monthlyCallBudget } }))
        .success,
    ).toBe(true);
  });

  it('rejects a missing ai.monthlyCallBudget (no implicit zod default)', () => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({ ai: { enabled: false } }),
      'ai without monthlyCallBudget',
    );
    expect(paths).toContain('ai.monthlyCallBudget');
  });

  it.each([
    ['string', 'false'],
    ['number', 0],
    ['null', null],
    ['missing', undefined],
  ])('rejects ai.enabled: %s', (_label, enabled) => {
    const ai: Record<string, unknown> = { monthlyCallBudget: 20 };
    if (enabled !== undefined) {
      ai.enabled = enabled;
    }
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({ ai }),
      `ai.enabled ${String(enabled)}`,
    );
    expect(paths).toContain('ai.enabled');
  });

  it.each([101, 500])('rejects an ai.provider of %s characters', (length) => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({
        ai: { enabled: false, monthlyCallBudget: 20, provider: 'p'.repeat(length) },
      }),
      `provider length ${length}`,
    );
    expect(paths).toContain('ai.provider');
  });

  it.each([101, 500])('rejects an ai.model of %s characters', (length) => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({ ai: { enabled: false, monthlyCallBudget: 20, model: 'm'.repeat(length) } }),
      `model length ${length}`,
    );
    expect(paths).toContain('ai.model');
  });

  it('accepts provider and model at the 100-character boundary and absent', () => {
    expect(
      userSettingsSchema.safeParse(
        validSettings({
          ai: {
            enabled: false,
            monthlyCallBudget: 20,
            provider: 'p'.repeat(100),
            model: 'm'.repeat(100),
          },
        }),
      ).success,
    ).toBe(true);
    expect(
      userSettingsSchema.safeParse(validSettings({ ai: { enabled: false, monthlyCallBudget: 20 } }))
        .success,
    ).toBe(true);
  });

  it.each([null, 'not-a-block', 42, [], undefined])(
    'rejects a missing or malformed ai block: %s',
    (ai) => {
      const input = validSettings();
      if (ai === undefined) {
        delete input.ai;
      } else {
        input.ai = ai;
      }
      expect(userSettingsSchema.safeParse(input).success).toBe(false);
    },
  );

  it('rejects an extra key in every nested object and at the root', () => {
    expectUnrecognizedKey(
      userSettingsSchema,
      validSettings({ theme: 'dark' }),
      'theme',
      '',
      'root + theme',
    );
    expectUnrecognizedKey(
      userSettingsSchema,
      validSettings({
        defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00', easy: '07:00' },
      }),
      'easy',
      'defaultSessionTimes',
      'defaultSessionTimes + easy',
    );
    expectUnrecognizedKey(
      userSettingsSchema,
      validSettings({ ai: { enabled: false, monthlyCallBudget: 20, temperature: 0.2 } }),
      'temperature',
      'ai',
      'ai + temperature',
    );
    expectUnrecognizedKey(
      userSettingsSchema,
      validSettings({ llm: { enabled: false } }),
      'llm',
      '',
      'root + llm',
    );
  });

  it.each([...ENVELOPE_KEYS])('rejects a missing envelope field: %s', (field) => {
    const input = validSettings();
    delete input[field];
    const paths = rejectPaths(userSettingsSchema, input, `missing ${field}`);
    expect(paths).toContain(field);
  });

  it('rejects broken envelope values', () => {
    for (const [field, value] of [
      ['id', 'not-a-ulid'],
      ['schemaVersion', 2],
      ['createdAt', '2026-12-06T05:30:00+07:00'],
      ['updatedAt', 'yesterday'],
      ['deletedAt', 'yesterday'],
    ] as const) {
      const paths = rejectPaths(
        userSettingsSchema,
        validSettings({ [field]: value }),
        `${field}=${value}`,
      );
      expect(paths).toContain(field);
    }
  });

  it('rejects missing top-level fields', () => {
    for (const field of ['timezone', 'units', 'defaultSessionTimes', 'ai']) {
      const input = validSettings();
      delete input[field];
      const paths = rejectPaths(userSettingsSchema, input, `missing ${field}`);
      expect(paths).toContain(field);
    }
  });

  it('rejects an own __proto__ key from JSON.parse', () => {
    const payload = JSON.parse(
      `{"__proto__":{"polluted":true},"timezone":"Asia/Jakarta","units":"metric","defaultSessionTimes":{"quality":"05:30","long":"05:00","strength":"18:00"},"ai":{"enabled":false,"monthlyCallBudget":20}}`,
    ) as Record<string, unknown>;
    expect(userSettingsSchema.safeParse({ ...envelope(), ...payload }).success).toBe(false);
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['number', 42],
    ['string', 'settings'],
    ['array', []],
    ['boolean', true],
    ['empty object', {}],
  ])('fails without throwing for %s input', (_label, input) => {
    expect(() => userSettingsSchema.safeParse(input)).not.toThrow();
    expect(userSettingsSchema.safeParse(input).success).toBe(false);
  });
});

describe('AC-F03-8 — UserSettings error shape is readable', () => {
  it('names defaultSessionTimes.quality, ai.monthlyCallBudget, timezone and units', () => {
    const paths = rejectPaths(
      userSettingsSchema,
      validSettings({
        timezone: '',
        units: 'kilometers',
        defaultSessionTimes: { quality: '5:30', long: '05:00', strength: '18:00' },
        ai: { enabled: false, monthlyCallBudget: 1001 },
      }),
      'four bad settings fields',
    );

    for (const expected of [
      'timezone',
      'units',
      'defaultSessionTimes.quality',
      'ai.monthlyCallBudget',
    ]) {
      expect(paths).toContain(expected);
    }
  });

  it('every issue carries a non-empty message', () => {
    const issues = issuesOf(
      userSettingsSchema,
      validSettings({ units: 'kilometers', ai: { enabled: false, monthlyCallBudget: -5 } }),
      'two bad settings fields',
    );
    expect(issues.length).toBeGreaterThanOrEqual(2);
    for (const issue of issues) {
      expect(typeof issue.message).toBe('string');
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });
});

describe('AC-F03-7 — no secret field, budget constant, no defaults', () => {
  it('exports DEFAULT_AI_MONTHLY_CALL_BUDGET === 20', () => {
    expect(DEFAULT_AI_MONTHLY_CALL_BUDGET).toBe(20);
  });

  it('exposes no other DEFAULT_* constant and no default timezone', () => {
    const names = Object.keys(settingsModule);
    const defaults = names.filter((name) => name.startsWith('DEFAULT_'));

    expect(defaults).toEqual(['DEFAULT_AI_MONTHLY_CALL_BUDGET']);
    for (const name of names) {
      expect(name.toUpperCase().includes('TIMEZONE'), `${name} looks like a default timezone`).toBe(
        false,
      );
    }
  });

  it('requires ai.monthlyCallBudget (the schema applies no zod .default())', () => {
    const parsed = userSettingsSchema.safeParse(validSettings({ ai: { enabled: false } }));
    expect(parsed.success).toBe(false);
    // The contracted vector has to spell the budget out explicitly.
    expect(
      userSettingsSchema.safeParse(validSettings({ ai: { enabled: false, monthlyCallBudget: 20 } }))
        .success,
    ).toBe(true);
  });

  it('carries no secret-like key at the root, in defaultSessionTimes or in ai', () => {
    const secretPattern = /(api[-_]?key|key|token|secret|password|passwd|credential|auth)/i;
    const shape = userSettingsSchema.shape as Record<string, { shape?: Record<string, unknown> }>;
    const keySets: Array<[string, string[]]> = [['root', Object.keys(userSettingsSchema.shape)]];

    for (const nested of ['defaultSessionTimes', 'ai']) {
      const nestedShape = shape[nested]?.shape;
      expect(nestedShape, `${nested} must be a nested object schema`).toBeDefined();
      keySets.push([nested, Object.keys(nestedShape ?? {})]);
    }

    for (const [level, keys] of keySets) {
      expect(keys.length, `${level} key set must not be empty`).toBeGreaterThan(0);
      for (const key of keys) {
        expect(secretPattern.test(key), `${level}.${key} looks like a secret field`).toBe(false);
      }
    }

    // Positive pin of the exact contracted key sets: a secret field cannot be
    // added without failing one of these name sets.
    expect(Object.keys(userSettingsSchema.shape).sort()).toEqual(
      [...ENVELOPE_KEYS, 'timezone', 'units', 'defaultSessionTimes', 'ai'].sort(),
    );
    expect(Object.keys(shape.defaultSessionTimes?.shape ?? {}).sort()).toEqual([
      'long',
      'quality',
      'strength',
    ]);
    expect(Object.keys(shape.ai?.shape ?? {}).sort()).toEqual([
      'enabled',
      'model',
      'monthlyCallBudget',
      'provider',
    ]);
  });

  it('no settings key holds a credential value even when parsed', () => {
    // A parse of the contracted vector produces no key whose name looks secret.
    const result = userSettingsSchema.safeParse(validSettings());
    expect(result.success).toBe(true);
    if (result.success) {
      const flatKeys = [
        ...Object.keys(result.data),
        ...Object.keys(result.data.defaultSessionTimes),
        ...Object.keys(result.data.ai),
      ];
      for (const key of flatKeys) {
        expect(/(api[-_]?key|key|token|secret|password|passwd|credential)/i.test(key), key).toBe(
          false,
        );
      }
    }
  });
});
