import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { hhmmSchema } from '../primitives';
import { recordBaseShape } from '../records';
import { DEFAULT_AI_MONTHLY_CALL_BUDGET, type UserSettings, userSettingsSchema } from './settings';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T05:30:00.000Z',
  deletedAt: null,
} as const;

const VALID_SETTINGS: UserSettings = {
  ...ENVELOPE,
  timezone: 'Asia/Jakarta',
  units: 'metric',
  defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
  ai: { enabled: false, monthlyCallBudget: 20 },
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data`, assert the failure, and return every issue of the failed parse. */
function failures(data: unknown): Failure[] {
  const result = userSettingsSchema.safeParse(data);
  expect(result.success).toBe(false);
  if (result.success) {
    return [];
  }
  for (const issue of result.error.issues) {
    expect(issue.message.length).toBeGreaterThan(0);
  }
  return result.error.issues.map((issue) => ({
    path: issue.path.map(String),
    message: issue.message,
    keys: issue.code === 'unrecognized_keys' ? [...issue.keys] : [],
  }));
}

function expectIssue(data: unknown, path: string[]): void {
  expect(failures(data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(data: unknown, parentPath: string[], key: string): void {
  const matches = failures(data).filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

describe('userSettingsSchema — shape and happy path (AC-F03-6)', () => {
  it('exposes exactly the envelope plus the four settings fields', () => {
    expect(Object.keys(userSettingsSchema.shape).sort()).toEqual([
      'ai',
      'createdAt',
      'defaultSessionTimes',
      'deletedAt',
      'id',
      'schemaVersion',
      'timezone',
      'units',
      'updatedAt',
    ]);
  });

  it('embeds the record envelope schemas unchanged', () => {
    expect(userSettingsSchema.shape.id).toBe(recordBaseShape.id);
    expect(userSettingsSchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(userSettingsSchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(userSettingsSchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(userSettingsSchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('exposes exactly the nested session-time and AI keys', () => {
    expect(Object.keys(userSettingsSchema.shape.defaultSessionTimes.shape).sort()).toEqual([
      'long',
      'quality',
      'strength',
    ]);
    expect(Object.keys(userSettingsSchema.shape.ai.shape).sort()).toEqual([
      'enabled',
      'model',
      'monthlyCallBudget',
      'provider',
    ]);
  });

  it('reuses hhmmSchema for every default session time', () => {
    const times = userSettingsSchema.shape.defaultSessionTimes.shape;
    expect(times.quality).toBe(hhmmSchema);
    expect(times.long).toBe(hhmmSchema);
    expect(times.strength).toBe(hhmmSchema);
  });

  it('parses the settings object from the card and returns it unchanged', () => {
    expect(userSettingsSchema.safeParse(VALID_SETTINGS).success).toBe(true);
    expect(userSettingsSchema.parse(VALID_SETTINGS)).toEqual(VALID_SETTINGS);
  });

  it('accepts both units, optional provider and model, and the AI budget bounds', () => {
    for (const units of ['metric', 'imperial'] as const) {
      expect(userSettingsSchema.safeParse({ ...VALID_SETTINGS, units }).success).toBe(true);
    }

    for (const monthlyCallBudget of [0, DEFAULT_AI_MONTHLY_CALL_BUDGET, 1000]) {
      expect(
        userSettingsSchema.safeParse({
          ...VALID_SETTINGS,
          ai: {
            enabled: true,
            monthlyCallBudget,
            provider: 'example-provider',
            model: 'example-1',
          },
        }).success,
        String(monthlyCallBudget),
      ).toBe(true);
    }

    const parsed = userSettingsSchema.parse(VALID_SETTINGS);
    expect(parsed.ai.provider).toBeUndefined();
    expect(parsed.ai.model).toBeUndefined();
  });

  it('accepts the length bounds for timezone, provider and model', () => {
    expect(userSettingsSchema.safeParse({ ...VALID_SETTINGS, timezone: 'U' }).success).toBe(true);
    expect(
      userSettingsSchema.safeParse({ ...VALID_SETTINGS, timezone: 'T'.repeat(64) }).success,
    ).toBe(true);
    expect(
      userSettingsSchema.safeParse({
        ...VALID_SETTINGS,
        ai: {
          enabled: true,
          monthlyCallBudget: 20,
          provider: 'p'.repeat(100),
          model: 'm'.repeat(100),
        },
      }).success,
    ).toBe(true);
  });

  it('accepts the session-time bounds 00:00 and 23:59', () => {
    expect(
      userSettingsSchema.safeParse({
        ...VALID_SETTINGS,
        defaultSessionTimes: { quality: '00:00', long: '23:59', strength: '00:00' },
      }).success,
    ).toBe(true);
  });

  it('accepts a non-null deletedAt instant', () => {
    expect(
      userSettingsSchema.safeParse({ ...VALID_SETTINGS, deletedAt: '2026-12-07T00:00:00Z' })
        .success,
    ).toBe(true);
  });
});

describe('userSettingsSchema — invalid input (AC-F03-6)', () => {
  it('rejects an unknown units value', () => {
    for (const units of ['kilometers', 'METRIC', 'miles', '', null, 0]) {
      expectIssue({ ...VALID_SETTINGS, units }, ['units']);
    }
    const { units, ...withoutUnits } = VALID_SETTINGS;
    expect(units).toBe('metric');
    expectIssue(withoutUnits, ['units']);
  });

  it('rejects an empty, too-long or wrongly typed timezone', () => {
    for (const timezone of ['', 'T'.repeat(65), 7, null, 'Asia/Jakarta '.repeat(6)]) {
      expectIssue({ ...VALID_SETTINGS, timezone }, ['timezone']);
    }
    const { timezone, ...withoutTimezone } = VALID_SETTINGS;
    expect(timezone).toBe('Asia/Jakarta');
    expectIssue(withoutTimezone, ['timezone']);
  });

  it('rejects a malformed default session time', () => {
    for (const quality of ['5:30', '05:3', '24:00', '23:60', '0530', '05:30 ', '', 530]) {
      expectIssue(
        {
          ...VALID_SETTINGS,
          defaultSessionTimes: { ...VALID_SETTINGS.defaultSessionTimes, quality },
        },
        ['defaultSessionTimes', 'quality'],
      );
    }
  });

  it('rejects a missing or malformed session-time block', () => {
    const { strength, ...withoutStrength } = VALID_SETTINGS.defaultSessionTimes;
    expect(strength).toBe('18:00');
    expectIssue({ ...VALID_SETTINGS, defaultSessionTimes: withoutStrength }, [
      'defaultSessionTimes',
      'strength',
    ]);
    expectIssue({ ...VALID_SETTINGS, defaultSessionTimes: null }, ['defaultSessionTimes']);
    expectIssue({ ...VALID_SETTINGS, defaultSessionTimes: '05:30' }, ['defaultSessionTimes']);
    const { defaultSessionTimes, ...withoutTimes } = VALID_SETTINGS;
    expect(defaultSessionTimes.strength).toBe('18:00');
    expectIssue(withoutTimes, ['defaultSessionTimes']);
  });

  it('rejects an extra key inside the session-time block', () => {
    expectUnknownKey(
      {
        ...VALID_SETTINGS,
        defaultSessionTimes: { ...VALID_SETTINGS.defaultSessionTimes, easy: '06:00' },
      },
      ['defaultSessionTimes'],
      'easy',
    );
  });

  it('rejects an out-of-range or fractional AI call budget', () => {
    for (const monthlyCallBudget of [1001, -1, 20.5, Number.NaN, '20', null]) {
      expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, monthlyCallBudget } }, [
        'ai',
        'monthlyCallBudget',
      ]);
    }
    const { monthlyCallBudget, ...withoutBudget } = VALID_SETTINGS.ai;
    expect(monthlyCallBudget).toBe(20);
    expectIssue({ ...VALID_SETTINGS, ai: withoutBudget }, ['ai', 'monthlyCallBudget']);
  });

  it('rejects a missing or wrongly typed enabled flag', () => {
    const { enabled, ...withoutEnabled } = VALID_SETTINGS.ai;
    expect(enabled).toBe(false);
    expectIssue({ ...VALID_SETTINGS, ai: withoutEnabled }, ['ai', 'enabled']);
    expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, enabled: 'no' } }, [
      'ai',
      'enabled',
    ]);
  });

  it('rejects a too-long or wrongly typed provider and model', () => {
    expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, provider: 'p'.repeat(101) } }, [
      'ai',
      'provider',
    ]);
    expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, model: 'm'.repeat(101) } }, [
      'ai',
      'model',
    ]);
    expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, provider: 7 } }, [
      'ai',
      'provider',
    ]);
    expectIssue({ ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, model: null } }, ['ai', 'model']);
  });

  it('rejects a missing or malformed AI block', () => {
    const { ai, ...withoutAi } = VALID_SETTINGS;
    expect(ai.enabled).toBe(false);
    expectIssue(withoutAi, ['ai']);
    expectIssue({ ...VALID_SETTINGS, ai: null }, ['ai']);
    expectIssue({ ...VALID_SETTINGS, ai: [] }, ['ai']);
    expectIssue({ ...VALID_SETTINGS, ai: { monthlyCallBudget: 20 } }, ['ai', 'enabled']);
  });

  it('rejects an extra key in the AI block and at the top level', () => {
    expectUnknownKey(
      { ...VALID_SETTINGS, ai: { ...VALID_SETTINGS.ai, temperature: 0.2 } },
      ['ai'],
      'temperature',
    );
    expectUnknownKey({ ...VALID_SETTINGS, theme: 'dark' }, [], 'theme');
  });

  it('rejects an own __proto__ key from parsed JSON', () => {
    const json = `${JSON.stringify(VALID_SETTINGS).slice(0, -1)},"__proto__":{"polluted":true}}`;
    const parsed: unknown = JSON.parse(json);
    expectUnknownKey(parsed, [], '__proto__');
  });

  it('rejects a broken or missing envelope', () => {
    expectIssue({ ...VALID_SETTINGS, id: 'not-a-ulid' }, ['id']);
    expectIssue({ ...VALID_SETTINGS, schemaVersion: 2 }, ['schemaVersion']);
    expectIssue({ ...VALID_SETTINGS, createdAt: '2026-12-06T05:30:00+07:00' }, ['createdAt']);

    const { deletedAt, ...withoutDeletedAt } = VALID_SETTINGS;
    expect(deletedAt).toBeNull();
    expectIssue(withoutDeletedAt, ['deletedAt']);
  });
});

describe('settings module contract (REQ-F03-5, REQ-F03-6, AC-F03-7)', () => {
  it('exports the §5.6 default AI call budget of 20', () => {
    expect(DEFAULT_AI_MONTHLY_CALL_BUDGET).toBe(20);
  });

  it('requires an explicit budget instead of defaulting it', () => {
    const { monthlyCallBudget, ...aiWithoutBudget } = VALID_SETTINGS.ai;
    expect(monthlyCallBudget).toBe(20);
    const result = userSettingsSchema.safeParse({ ...VALID_SETTINGS, ai: aiWithoutBudget });
    expect(result.success).toBe(false);
  });

  it('has no credential field: every level exposes only the contracted keys', () => {
    // The exact key sets above must hold at all three levels: any additional field (a stored
    // credential, a device identifier, a provider flag) is an unknown key and fails here and in
    // a parse. No source scan is done from this test because `packages/shared/src` modules may
    // not import a node builtin.
    expect(Object.keys(userSettingsSchema.shape).sort()).toEqual([
      'ai',
      'createdAt',
      'defaultSessionTimes',
      'deletedAt',
      'id',
      'schemaVersion',
      'timezone',
      'units',
      'updatedAt',
    ]);
    expect(Object.keys(userSettingsSchema.shape.ai.shape).sort()).toEqual([
      'enabled',
      'model',
      'monthlyCallBudget',
      'provider',
    ]);
    expect(Object.keys(userSettingsSchema.shape.defaultSessionTimes.shape).sort()).toEqual([
      'long',
      'quality',
      'strength',
    ]);
  });

  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'settings', [], true]) {
      expect(userSettingsSchema.safeParse(value).success).toBe(false);
    }
    expect(() => userSettingsSchema.safeParse({})).not.toThrow();
  });
});

describe('@coach/shared barrel — F03 settings exports (REQ-F03-8)', () => {
  it('re-exports the settings schema and the default budget as the exact module bindings', () => {
    expect(barrel.userSettingsSchema).toBe(userSettingsSchema);
    expect(barrel.DEFAULT_AI_MONTHLY_CALL_BUDGET).toBe(DEFAULT_AI_MONTHLY_CALL_BUDGET);
  });

  it('validates settings through the barrel', () => {
    expect(barrel.userSettingsSchema.safeParse(VALID_SETTINGS).success).toBe(true);
    expect(
      barrel.userSettingsSchema.safeParse({ ...VALID_SETTINGS, units: 'kilometers' }).success,
    ).toBe(false);
  });
});
