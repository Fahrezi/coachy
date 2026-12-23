import type { Rule } from '../types';
import {
  compareStrings,
  emptyResult,
  finalizeResult,
  followUpsForStrengthSession,
  isHeavyLegStrength,
  isQualitySession,
  localDateDayNumber,
  localDateEpochMs,
  makeAdvice,
  parseNow,
  plannedSessionEntries,
  RULE_THRESHOLDS,
  sortedStrengthSessions,
} from './rule-helpers';

const HOUR_MS = 3_600_000;

/**
 * R10 strength_conflict: heavy leg strength within 48 hours before a quality session.
 * A linked next-day follow-up overrides the 48-hour assumption with its `legSoreness`.
 */
export const R10: Rule = {
  id: 'R10',
  code: 'strength_conflict',
  why: 'Heavy leg strength close to a quality session leaves the legs flat; next-day soreness tells you whether that actually happened.',
  evaluate(context) {
    const { localDate: nowDate } = parseNow(context);
    const qualitySessions = plannedSessionEntries(context)
      .filter(({ session }) => isQualitySession(session))
      .sort(
        (left, right) =>
          localDateDayNumber(left.session.date, 'session.date') -
            localDateDayNumber(right.session.date, 'session.date') ||
          compareStrings(left.session.id, right.session.id),
      );
    if (qualitySessions.length === 0) {
      return emptyResult();
    }

    const advice = [];
    for (const { session: strength } of sortedStrengthSessions(context, nowDate)) {
      if (!isHeavyLegStrength(strength)) {
        continue;
      }
      const strengthDay = localDateDayNumber(strength.date, 'strength.date');
      const strengthEpoch = localDateEpochMs(strength.date);
      const thresholdMs = RULE_THRESHOLDS.strengthConflictHours * HOUR_MS;
      const conflict = qualitySessions.find(({ session: quality }) => {
        const qualityDay = localDateDayNumber(quality.date, 'quality.date');
        const qualityEpoch = localDateEpochMs(quality.date);
        const difference = qualityEpoch - strengthEpoch;
        return qualityDay > strengthDay && difference > 0 && difference <= thresholdMs;
      });
      if (conflict === undefined) {
        continue;
      }

      const followUps = followUpsForStrengthSession(context, strength);
      const latestFollowUp = followUps.length > 0 ? followUps[followUps.length - 1] : null;
      if (latestFollowUp !== null && latestFollowUp.legSoreness < RULE_THRESHOLDS.sorenessWarnMin) {
        continue;
      }

      const quality = conflict.session;
      const message =
        latestFollowUp !== null
          ? `Next-day leg soreness was ${latestFollowUp.legSoreness}/3 after heavy leg strength on ${strength.date}, and a quality session is planned on ${quality.date}. Move or lighten one of them.`
          : `Heavy leg strength on ${strength.date} falls within ${RULE_THRESHOLDS.strengthConflictHours} hours before the quality session on ${quality.date}. Move or lighten one of them.`;
      advice.push(makeAdvice(R10, 'warn', message, quality.date, quality.id, null));
    }

    return advice.length === 0 ? emptyResult() : finalizeResult(advice, []);
  },
};
