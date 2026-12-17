/**
 * F09 — Seeded property tests (REQ-F09-2/3/4/5/7, AC-F09-4..7, AC-F09-10).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. 10,000 seeded cases per property, matching the phase convention.
 *
 * The properties encode the safety-critical invariants of the review schemas:
 *   - the stored `painLevel` may only be the level the §2.2 oracle derives from
 *     the entries, so a review can never claim `niggle` while its entries say
 *     `pain`;
 *   - a `niggle`/`pain` label never survives with an empty pain list;
 *   - the note never keeps a stripped control character and never exceeds 200;
 *   - the challenge list is accepted only when it is ≤ 4, unique and inside the
 *     run-challenge vocabulary;
 *   - every numeric scale accepts exactly its inclusive bounds.
 */
import { describe, expect, it } from 'vitest';

import {
  runReviewSchema,
  strengthReviewSchema,
  weeklyReviewSchema,
} from '../../../packages/shared/src/review/schemas';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_SIDES,
  PAIN_WHEN,
  expectedPainLevel,
  hasStrippedControlChar,
  mulberry32,
  pick,
  quickRunReview,
  randomInt,
  strengthReviewFixture,
  weeklyReviewFixture,
} from './f09-fixtures';
import type { PainEntrySample, PainLevelName } from './f09-fixtures';

const LEVELS: readonly PainLevelName[] = ['none', 'niggle', 'pain'];

/** A seeded pain entry that is valid on every field by construction. */
function seededPainEntry(next: () => number): Record<string, unknown> & PainEntrySample {
  const entry: Record<string, unknown> = {
    area: pick(next, BODY_AREAS),
    side: pick(next, PAIN_SIDES),
    severity: randomInt(next, 0, 10),
    effect: pick(next, PAIN_EFFECTS),
  };
  if (randomInt(next, 0, 1) === 0) {
    entry.character = pick(next, PAIN_CHARACTERS);
  }
  if (randomInt(next, 0, 1) === 0) {
    entry.when = pick(next, PAIN_WHEN);
  }
  return entry as Record<string, unknown> & PainEntrySample;
}

describe('F09 seeded property tests', () => {
  it('10,000 seeded pain lists: only the derived level is accepted as stored painLevel', () => {
    const next = mulberry32(0x00f09001);

    for (let index = 0; index < 10_000; index += 1) {
      const count = randomInt(next, 0, 3);
      const entries: Array<Record<string, unknown>> = [];
      for (let position = 0; position < count; position += 1) {
        entries.push(seededPainEntry(next));
      }
      const derived = expectedPainLevel(entries as unknown as PainEntrySample[]);

      // The derived level always parses (the label follows the entries).
      const accepting = runReviewSchema.safeParse(
        quickRunReview({ painLabel: derived, pain: entries, painLevel: derived }),
      );
      expect(
        accepting.success,
        `expected acceptance for ${JSON.stringify({ entries, derived })}: ${JSON.stringify(
          accepting.success ? null : accepting.error.issues,
        )}`,
      ).toBe(true);

      // Every wrong stored level is rejected on the painLevel path.
      for (const level of LEVELS) {
        if (level === derived) {
          continue;
        }
        const rejecting = runReviewSchema.safeParse(
          quickRunReview({ painLabel: level, pain: entries, painLevel: level }),
        );
        expect(
          rejecting.success,
          `expected rejection for stored ${level} against derived ${derived}: ${JSON.stringify(
            entries,
          )}`,
        ).toBe(false);
        if (!rejecting.success) {
          const paths = rejecting.error.issues.map((issue) => issue.path.join('.'));
          expect(
            paths.includes('painLevel') || paths.includes('pain'),
            `stored ${level} vs derived ${derived} must be reported on painLevel or pain, got ${JSON.stringify(paths)}`,
          ).toBe(true);
        }
      }
    }
  });

  it('10,000 seeded pain lists: 4 entries are always rejected, 3 entries always accepted', () => {
    const next = mulberry32(0x00f09002);

    for (let index = 0; index < 10_000; index += 1) {
      const count = index % 2 === 0 ? 3 : 4;
      const entries: Array<Record<string, unknown>> = [];
      for (let position = 0; position < count; position += 1) {
        entries.push(seededPainEntry(next));
      }
      const derived = expectedPainLevel(entries as unknown as PainEntrySample[]);
      const result = runReviewSchema.safeParse(
        quickRunReview({ painLabel: derived, pain: entries, painLevel: derived }),
      );
      expect(result.success, `count ${count} with derived ${derived}`).toBe(count === 3);
      if (!result.success) {
        expect(result.error.issues.map((issue) => issue.path.join('.')).includes('pain')).toBe(
          true,
        );
      }
    }
  });

  it('10,000 seeded challenge lists: accepted only when ≤ 4, unique and in the run vocabulary', () => {
    const next = mulberry32(0x00f09003);
    const pool = [...CHALLENGE_IDS, 'strength_only', 'legs_heavy_2', 'grip'];

    for (let index = 0; index < 10_000; index += 1) {
      const count = randomInt(next, 0, 6);
      const list: string[] = [];
      for (let position = 0; position < count; position += 1) {
        list.push(pick(next, pool));
      }
      const valid =
        list.length <= 4 &&
        new Set(list).size === list.length &&
        list.every((entry) => (CHALLENGE_IDS as readonly string[]).includes(entry));

      const result = runReviewSchema.safeParse(quickRunReview({ challenges: list }));
      expect(result.success, `challenges ${JSON.stringify(list)}`).toBe(valid);
    }
  });

  it('10,000 seeded notes: text is kept, control characters stripped, length never over 200', () => {
    const next = mulberry32(0x00f09004);
    const alphabet = [
      'a',
      'Z',
      ' ',
      '\n',
      '\t',
      '<',
      '>',
      '/',
      '"',
      "'",
      '{',
      '}',
      '0',
      '\u0000',
      '\u0001',
      '\u001b',
      '\u007f',
      '\u0085',
      'é',
    ];

    for (let index = 0; index < 10_000; index += 1) {
      const length = randomInt(next, 0, 200);
      let note = '';
      for (let position = 0; position < length; position += 1) {
        note += pick(next, alphabet);
      }

      const result = runReviewSchema.safeParse(quickRunReview({ note }));
      expect(result.success, `note length ${length} must be accepted`).toBe(true);
      if (result.success) {
        const stored = String((result.data as Record<string, unknown>).note ?? '');
        expect(hasStrippedControlChar(stored), `stored note ${JSON.stringify(stored)}`).toBe(false);
        // Only stripped characters may disappear, so the stored note is never longer.
        expect(stored.length).toBeLessThanOrEqual(length);
      }

      // One character past the limit is rejected (201 plain characters, so no
      // control-character stripping can move the length under the bound).
      if (length === 200) {
        const rejected = runReviewSchema.safeParse(quickRunReview({ note: 'x'.repeat(201) }));
        expect(rejected.success, 'a 201-character note must be rejected').toBe(false);
      }
    }
  });

  it('10,000 seeded numeric scales accept exactly their inclusive bounds', () => {
    const next = mulberry32(0x00f09005);

    for (let index = 0; index < 10_000; index += 1) {
      const rpe = randomInt(next, -2, 13);
      const feltStrength = randomInt(next, -2, 8);
      const legSoreness = randomInt(next, -2, 6);
      const lateByHours = randomInt(next, -5, 9000);

      const review = runReviewSchema.safeParse(
        quickRunReview({ rpe, feltStrength, legSoreness, lateByHours }),
      );
      const expectedValid =
        rpe >= 1 &&
        rpe <= 10 &&
        feltStrength >= 1 &&
        feltStrength <= 5 &&
        legSoreness >= 0 &&
        legSoreness <= 3 &&
        lateByHours >= 0 &&
        lateByHours <= 8760;
      expect(review.success, JSON.stringify({ rpe, feltStrength, legSoreness, lateByHours })).toBe(
        expectedValid,
      );

      const weekNo = randomInt(next, -5, 110);
      const energy = randomInt(next, -1, 7);
      const motivation = randomInt(next, -1, 7);
      const weekly = weeklyReviewSchema.safeParse(
        weeklyReviewFixture({ weekNo, energy, motivation }),
      );
      const weeklyValid =
        weekNo >= 1 &&
        weekNo <= 104 &&
        energy >= 1 &&
        energy <= 5 &&
        motivation >= 1 &&
        motivation <= 5;
      expect(weekly.success, JSON.stringify({ weekNo, energy, motivation })).toBe(weeklyValid);
    }
  });

  it('10,000 seeded strength reviews: the stored painLevel rule holds there too', () => {
    const next = mulberry32(0x00f09006);

    for (let index = 0; index < 10_000; index += 1) {
      const count = randomInt(next, 0, 3);
      const entries: Array<Record<string, unknown>> = [];
      for (let position = 0; position < count; position += 1) {
        entries.push(seededPainEntry(next));
      }
      const derived = expectedPainLevel(entries as unknown as PainEntrySample[]);

      const accepting = strengthReviewSchema.safeParse(
        strengthReviewFixture({ painLabel: derived, pain: entries, painLevel: derived }),
      );
      expect(
        accepting.success,
        `strength review accepts derived ${derived}: ${JSON.stringify(entries)}`,
      ).toBe(true);

      const wrong: PainLevelName = pick(
        next,
        LEVELS.filter((level) => level !== derived),
      );
      const rejecting = strengthReviewSchema.safeParse(
        strengthReviewFixture({ painLabel: wrong, pain: entries, painLevel: wrong }),
      );
      expect(
        rejecting.success,
        `strength review rejects stored ${wrong} against derived ${derived}: ${JSON.stringify(
          entries,
        )}`,
      ).toBe(false);
    }
  });
});
