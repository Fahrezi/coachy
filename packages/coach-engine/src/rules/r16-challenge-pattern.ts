import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import { ENGINE_CONFIG } from '../config';
import { collectReadinessReviews } from '../readiness';
import type { EvaluateContext, Rule } from '../types';
import {
  compareStrings,
  emptyResult,
  finalizeResult,
  isWithinTrailingDays,
  makeAdvice,
  parseNow,
} from './rule-helpers';

/** Challenge ids from the shared §2.3 table: label plus the one tip, or `null` for `other`. */
function challengeEntry(id: string): { label: string; tip: string | null } | null {
  const table = REVIEW_TRANSLATION_EN.challenges as Record<
    string,
    { label: string; tip: string | null } | undefined
  >;
  return table[id] ?? null;
}

/** Whether the same challenge advice went out inside the cooldown window (R16 cooldown). */
function suppressedByCooldown(
  context: EvaluateContext,
  nowDate: string,
  challengeId: string,
): boolean {
  const history = context.recentAdvice ?? [];
  const cooldownDays = ENGINE_CONFIG.review.challenge.tipCooldownDays;
  return history.some((past) => {
    if (past.ruleId !== 'R16' || past.key !== challengeId) {
      return false;
    }
    return isWithinTrailingDays(past.date, nowDate, cooldownDays);
  });
}

/**
 * R16 challenge_pattern: the same run challenge in 3 or more of the last 6 run reviews earns
 * that challenge's tip from the shared translation table, at most once per 14 days.
 */
export const R16: Rule = {
  id: 'R16',
  code: 'challenge_pattern',
  why: 'A challenge that keeps coming back in the last few runs has one practical fix worth trying once.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const runReviews = collectReadinessReviews(context, nowDate).filter(
      (review) => review.source === 'run',
    );
    const recentRuns = runReviews.slice(-ENGINE_CONFIG.review.challenge.window);
    if (recentRuns.length === 0) {
      return emptyResult();
    }

    const counts = new Map<string, number>();
    for (const review of recentRuns) {
      for (const id of review.challenges) {
        counts.set(id, (counts.get(id) ?? 0) + 1);
      }
    }

    const advice = [];
    const ids = [...counts.keys()].sort(compareStrings);
    for (const id of ids) {
      const count = counts.get(id) ?? 0;
      if (count < ENGINE_CONFIG.review.challenge.repeatCount) {
        continue;
      }
      const entry = challengeEntry(id);
      if (entry === null || entry.tip === null) {
        continue;
      }
      if (suppressedByCooldown(context, nowDate, id)) {
        continue;
      }
      const latest = recentRuns[recentRuns.length - 1];
      advice.push(
        makeAdvice(
          R16,
          'info',
          `${entry.label} came up in ${count} of your last ${recentRuns.length} runs. ${entry.tip}.`,
          latest.date,
          latest.plannedSessionId,
          null,
        ),
      );
    }

    return advice.length === 0 ? emptyResult() : finalizeResult(advice, []);
  },
};
