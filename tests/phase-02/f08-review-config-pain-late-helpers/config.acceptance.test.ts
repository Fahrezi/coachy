/**
 * F08 — `REVIEW_CONFIG` acceptance tests (REQ-F08-1, AC-F08-4).
 *
 * Written from the feature card and `COACH_APP_REVIEW_SPEC.md` §6.3 before
 * reading `packages/shared/src/review/config.ts`. The §6.3 object is written
 * out again in `./f08-fixtures` so a changed threshold fails instead of moving
 * with the implementation.
 */
import { describe, expect, it } from 'vitest';

import * as configModule from '../../../packages/shared/src/review/config';
import {
  REVIEW_CONFIG_NESTED_KEYS,
  REVIEW_CONFIG_SPEC,
  REVIEW_CONFIG_TOP_KEYS,
} from './f08-fixtures';

const config = configModule.REVIEW_CONFIG;

describe('REQ-F08-1 / AC-F08-4 — REVIEW_CONFIG is the Review §6.3 object verbatim', () => {
  it('deep-equals the §6.3 object written out from the spec', () => {
    expect(config).toEqual(REVIEW_CONFIG_SPEC);
    expect(config.lateReviewMaxDays).toBe(7);
    expect(config.lateAfterHours).toBe(12);
    expect(config.pain).toEqual({ painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 });
    expect(config.challenge).toEqual({ repeatCount: 3, window: 6, tipCooldownDays: 14 });
    expect(config.strength).toEqual({
      rirProgressMin: 2,
      extraSetsMin: 2,
      rirAddSetMin: 3,
      maxSetsDefault: 4,
      upperStepKg: 2.5,
      lowerStepKg: 5,
      reduceWeightPct: [5, 10],
    });
    expect(config.readiness).toEqual({ lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 });
  });

  it('has exactly the six contracted top-level keys — no extra, no missing', () => {
    expect(Object.keys(config).sort()).toEqual([...REVIEW_CONFIG_TOP_KEYS]);
    expect(Object.keys(config)).toHaveLength(6);
  });

  it.each(['pain', 'challenge', 'strength', 'readiness'] as const)(
    'has exactly the contracted keys in %s',
    (group) => {
      expect(Object.keys(config[group]).sort()).toEqual([...REVIEW_CONFIG_NESTED_KEYS[group]]);
    },
  );

  it('pins the spec numbers exactly (no float drift on the kg and ratio thresholds)', () => {
    expect(config.strength.upperStepKg).toBe(2.5);
    expect(config.strength.lowerStepKg).toBe(5);
    expect(config.strength.maxSetsDefault).toBe(4);
    expect(config.readiness.loadRatioAmber).toBe(1.3);
    expect(config.pain.painSeverityMin).toBe(4);
    expect(config.pain.niggleMax).toBe(3);
    expect(config.pain.sameAreaDays).toBe(14);
    expect(config.challenge.repeatCount).toBe(3);
    expect(config.challenge.window).toBe(6);
    expect(config.challenge.tipCooldownDays).toBe(14);
    expect(config.readiness.lowFeel).toBe(2);
    expect(config.readiness.soreRed).toBe(3);
  });

  it('reduceWeightPct is exactly the [5, 10] pair', () => {
    expect(Array.isArray(config.strength.reduceWeightPct)).toBe(true);
    expect(config.strength.reduceWeightPct).toEqual([5, 10]);
    expect(config.strength.reduceWeightPct).toHaveLength(2);
    expect(config.strength.reduceWeightPct[0]).toBe(5);
    expect(config.strength.reduceWeightPct[1]).toBe(10);
  });

  it('every leaf is a number (and reduceWeightPct is the only array)', () => {
    const walk = (value: unknown, path: string): void => {
      if (Array.isArray(value)) {
        expect(path, 'only strength.reduceWeightPct may be an array').toBe(
          'strength.reduceWeightPct',
        );
        for (const [index, entry] of value.entries()) {
          expect(typeof entry, `${path}[${index}]`).toBe('number');
        }
        return;
      }
      if (typeof value === 'object' && value !== null) {
        for (const [key, child] of Object.entries(value)) {
          walk(child, path === '' ? key : `${path}.${key}`);
        }
        return;
      }
      expect(typeof value, path).toBe('number');
      expect(Number.isFinite(value as number), path).toBe(true);
    };

    walk(config, '');
  });

  it('exports REVIEW_CONFIG as the only runtime value of the module', () => {
    expect(Object.keys(configModule)).toEqual(['REVIEW_CONFIG']);
  });
});

describe('REQ-F08-1 / AC-F08-4 — REVIEW_CONFIG is frozen at every level', () => {
  it('is frozen: the outer object, the four nested objects and the reduceWeightPct array', () => {
    expect(Object.isFrozen(config)).toBe(true);
    expect(Object.isFrozen(config.pain)).toBe(true);
    expect(Object.isFrozen(config.challenge)).toBe(true);
    expect(Object.isFrozen(config.strength)).toBe(true);
    expect(Object.isFrozen(config.readiness)).toBe(true);
    expect(Object.isFrozen(config.strength.reduceWeightPct)).toBe(true);
  });

  it('throws TypeError when a top-level threshold is overwritten, and the value stays', () => {
    const mutable = config as unknown as Record<string, unknown>;
    expect(() => {
      mutable.lateAfterHours = 6;
    }).toThrow(TypeError);
    expect(() => {
      mutable.lateReviewMaxDays = 30;
    }).toThrow(TypeError);
    expect(config.lateAfterHours).toBe(12);
    expect(config.lateReviewMaxDays).toBe(7);
  });

  it('throws TypeError when a nested threshold is overwritten, and the value stays', () => {
    const pain = config.pain as unknown as Record<string, unknown>;
    const readiness = config.readiness as unknown as Record<string, unknown>;
    expect(() => {
      pain.painSeverityMin = 5;
    }).toThrow(TypeError);
    expect(() => {
      readiness.loadRatioAmber = 2;
    }).toThrow(TypeError);
    expect(config.pain.painSeverityMin).toBe(4);
    expect(config.readiness.loadRatioAmber).toBe(1.3);
  });

  it('throws TypeError when the reduceWeightPct array is mutated, and the pair stays', () => {
    const pair = config.strength.reduceWeightPct as unknown as number[];
    expect(() => {
      pair.push(15);
    }).toThrow(TypeError);
    expect(() => {
      pair[0] = 50;
    }).toThrow(TypeError);
    expect(() => {
      pair.length = 0;
    }).toThrow(TypeError);
    expect(config.strength.reduceWeightPct).toEqual([5, 10]);
    expect(config.strength.reduceWeightPct).toHaveLength(2);
  });

  it('rejects adding or deleting a key, and the key set stays exact', () => {
    const mutable = config as unknown as Record<string, unknown>;
    expect(() => {
      mutable.extra = 1;
    }).toThrow(TypeError);
    expect(() => {
      delete mutable.lateAfterHours;
    }).toThrow(TypeError);
    expect(Object.keys(config).sort()).toEqual([...REVIEW_CONFIG_TOP_KEYS]);
    expect(config).toEqual(REVIEW_CONFIG_SPEC);
  });
});
