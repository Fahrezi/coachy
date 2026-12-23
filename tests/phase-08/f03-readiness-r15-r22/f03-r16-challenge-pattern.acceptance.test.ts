/**
 * Phase 08 F03 — R16 `challenge_pattern` acceptance (REQ-F03-4; AC-F03-4;
 * Review §6.2 R16, §2.3 tip table; DR-97 item 8).
 *
 * Fire condition: the same run challenge id in 3 or more of the last 6 run reviews →
 * `info` advice carrying the tip from the shared `REVIEW_TRANSLATION_EN.challenges[id].tip`
 * (no new tip table). `other` has `tip === null` → no tip advice. Cooldown 14 days: a
 * `context.recentAdvice` entry with `ruleId: 'R16'`, the same challenge key and a date
 * within 14 days (inclusive) suppresses that challenge only; the cooldown is optional and
 * only applies when `recentAdvice` is supplied.
 */
import { REVIEW_TRANSLATION_EN } from '@coach/shared';
import type { ChallengeId } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import type { EvaluateContext, PastAdvice } from '../../../packages/coach-engine/src/index';
import { R16 } from '../../../packages/coach-engine/src/rules/r16-challenge-pattern';
import { assertAdvice, assertSilent } from './f03-assertions';
import { makeContext, runReview } from './f03-fixtures';

interface ChallengeCall {
  readonly date: string;
  readonly challenges?: readonly ChallengeId[];
}

/** A context of run reviews carrying the given challenges, sorted by session date. */
function challengeContext(
  calls: readonly ChallengeCall[],
  recentAdvice?: readonly PastAdvice[],
): EvaluateContext {
  const ordered = [...calls].sort((left, right) => left.date.localeCompare(right.date));
  return makeContext({
    runReviews: ordered.map((call, position) =>
      runReview(81 + position, {
        sessionDate: call.date,
        challenges: [...(call.challenges ?? [])],
      }),
    ),
    ...(recentAdvice === undefined ? {} : { recentAdvice: [...recentAdvice] }),
  });
}

/** The six-review calendar: `breathing` appears in 3 of the last 6 run reviews. */
const BREATHING_THREE_OF_SIX: readonly ChallengeCall[] = [
  { date: '2026-11-11', challenges: ['legs_heavy'] },
  { date: '2026-11-16', challenges: ['breathing'] },
  { date: '2026-11-21', challenges: ['breathing'] },
  { date: '2026-11-26', challenges: [] },
  { date: '2026-12-01', challenges: ['breathing'] },
  { date: '2026-12-05', challenges: ['side_stitch'] },
];

function messageText(result: ReturnType<typeof R16.evaluate>): string {
  return result.advice.map((line) => line.message).join(' | ');
}

describe('R16 challenge_pattern', () => {
  it('triggers: the same challenge in 3 of the last 6 run reviews gives info with the shared tip', () => {
    const context = challengeContext(BREATHING_THREE_OF_SIX);

    const result = R16.evaluate(context, null);

    assertAdvice(R16, result, { severity: 'info' });
    const tip = REVIEW_TRANSLATION_EN.challenges.breathing.tip;
    expect(tip, 'the shared breathing tip must exist').not.toBeNull();
    expect(messageText(result), 'R16 must reuse the shared tip text').toContain(tip as string);
  });

  it('edge: every repeated challenge reads its tip from the shared table, not a local one', () => {
    const cases: readonly ChallengeId[] = ['legs_heavy', 'stomach', 'sleep_stress'];

    for (const challenge of cases) {
      const calls: ChallengeCall[] = [
        { date: '2026-11-12', challenges: [challenge] },
        { date: '2026-11-17', challenges: [challenge] },
        { date: '2026-11-22', challenges: [] },
        { date: '2026-11-27', challenges: [challenge] },
        { date: '2026-12-02', challenges: [] },
        { date: '2026-12-06', challenges: [] },
      ];

      const result = R16.evaluate(challengeContext(calls), null);
      assertAdvice(R16, result, { severity: 'info' });

      const tip = REVIEW_TRANSLATION_EN.challenges[challenge].tip;
      expect(tip, `${challenge} tip must exist in the shared table`).not.toBeNull();
      expect(messageText(result), `${challenge} tip`).toContain(tip as string);
    }
  });

  it('stays silent: 2 of the last 6, and a challenge whose third occurrence falls outside the 6-review window', () => {
    const twoOfSix = challengeContext([
      { date: '2026-11-16', challenges: ['hydration'] },
      { date: '2026-11-21', challenges: [] },
      { date: '2026-11-26', challenges: ['hydration'] },
      { date: '2026-12-01', challenges: [] },
      { date: '2026-12-03', challenges: [] },
      { date: '2026-12-05', challenges: [] },
    ]);
    assertSilent(R16, R16.evaluate(twoOfSix, null));

    // 7 reviews: `heat_humidity` appears 3 times in total but only twice inside the last 6.
    const outsideWindow = challengeContext([
      { date: '2026-11-05', challenges: ['heat_humidity'] },
      { date: '2026-11-10', challenges: ['heat_humidity'] },
      { date: '2026-11-15', challenges: ['heat_humidity'] },
      { date: '2026-11-20', challenges: [] },
      { date: '2026-11-25', challenges: [] },
      { date: '2026-11-30', challenges: [] },
      { date: '2026-12-05', challenges: [] },
    ]);
    assertSilent(R16, R16.evaluate(outsideWindow, null));
  });

  it('edge: cooldown 14 days suppresses the same challenge key only (recentAdvice, ruleId R16)', () => {
    const recentSameKey = challengeContext(BREATHING_THREE_OF_SIX, [
      { ruleId: 'R16', date: '2026-12-01', key: 'breathing' },
    ]);
    assertSilent(R16, R16.evaluate(recentSameKey, null));

    // Exactly 14 days earlier (2026-11-23) is still inside the cooldown.
    const atBoundary = challengeContext(BREATHING_THREE_OF_SIX, [
      { ruleId: 'R16', date: '2026-11-23', key: 'breathing' },
    ]);
    assertSilent(R16, R16.evaluate(atBoundary, null));

    // 15 days earlier (2026-11-22) is outside it.
    const pastCooldown = challengeContext(BREATHING_THREE_OF_SIX, [
      { ruleId: 'R16', date: '2026-11-22', key: 'breathing' },
    ]);
    assertAdvice(R16, R16.evaluate(pastCooldown, null), { severity: 'info' });

    const otherKey = challengeContext(BREATHING_THREE_OF_SIX, [
      { ruleId: 'R16', date: '2026-12-01', key: 'stomach' },
    ]);
    assertAdvice(R16, R16.evaluate(otherKey, null), { severity: 'info' });

    const otherRule = challengeContext(BREATHING_THREE_OF_SIX, [
      { ruleId: 'R01', date: '2026-12-01', key: 'breathing' },
    ]);
    assertAdvice(R16, R16.evaluate(otherRule, null), { severity: 'info' });
  });

  it('edge: the `other` challenge has a null tip and produces no tip advice', () => {
    expect(REVIEW_TRANSLATION_EN.challenges.other.tip).toBeNull();

    const context = challengeContext([
      { date: '2026-11-15', challenges: ['other'] },
      { date: '2026-11-20', challenges: ['other'] },
      { date: '2026-11-25', challenges: [] },
      { date: '2026-11-30', challenges: [] },
      { date: '2026-12-03', challenges: ['other'] },
      { date: '2026-12-06', challenges: [] },
    ]);

    assertSilent(R16, R16.evaluate(context, null));
  });
});
