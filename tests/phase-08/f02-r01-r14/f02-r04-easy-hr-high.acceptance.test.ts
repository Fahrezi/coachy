/**
 * Phase 08 F02 — R04 `easy_hr_high` acceptance (REQ-F02-1, REQ-F02-5; AC-F02-3, AC-F02-4;
 * DR-97 item 8).
 *
 * Fire condition: an easy run whose `avgHr` is above the calibrated easy-HR ceiling on two
 * consecutive easy runs → `warn` slow-down advice; three such runs in three weeks → also a
 * second advice suggesting an early recovery week. Missing `maxHr` → no trigger.
 *
 * DR-97 item 8 ceiling: `restingHr (default 60) + 0.75 × (maxHr − restingHr)`. With the
 * default profile (maxHr 180, restingHr 60) the ceiling is exactly 150 bpm; with `restingHr`
 * absent it is 60 + 0.75 × (180 − 60) = 150 bpm as well.
 */
import { describe, it } from 'vitest';

import { R04 } from '../../../packages/coach-engine/src/rules/r04-easy-hr-high';
import { assertAdvice, assertSilent } from './f02-assertions';
import { matchedRunContext, profileWithout } from './f02-fixtures';

describe('R04 easy_hr_high', () => {
  it('triggers: two consecutive easy runs above the 150 bpm ceiling → warn', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-02', avgHr: 155 },
      { localDate: '2026-12-04', avgHr: 158 },
    ]);

    const result = R04.evaluate(context, null);

    assertAdvice(R04, result, { severity: 'warn' });
  });

  it('stays silent: two consecutive easy runs below the ceiling', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-02', avgHr: 140 },
      { localDate: '2026-12-04', avgHr: 142 },
    ]);

    assertSilent(R04, R04.evaluate(context, null));
  });

  it('edge: exactly at the ceiling, missing maxHr, the default resting HR and a 3-run streak', () => {
    // (a) avgHr exactly 150 = the ceiling → not "above" → silent.
    const atCeiling = matchedRunContext([
      { localDate: '2026-12-02', avgHr: 150 },
      { localDate: '2026-12-04', avgHr: 150 },
    ]);
    assertSilent(R04, R04.evaluate(atCeiling, null));

    // (b) No maxHr on the profile → no calibrated ceiling → no trigger, even at 165 bpm.
    const noMaxHr = matchedRunContext(
      [
        { localDate: '2026-12-02', avgHr: 165 },
        { localDate: '2026-12-04', avgHr: 165 },
      ],
      { profile: profileWithout(['maxHr']) },
    );
    assertSilent(R04, R04.evaluate(noMaxHr, null));

    // (c) restingHr absent → DR-97 default 60 → ceiling stays 150. 145 bpm must not trigger
    //     (a naive 0.75 × maxHr = 135 ceiling would wrongly fire here).
    const defaultResting = matchedRunContext(
      [
        { localDate: '2026-12-02', avgHr: 145 },
        { localDate: '2026-12-04', avgHr: 145 },
      ],
      { profile: profileWithout(['restingHr']) },
    );
    assertSilent(R04, R04.evaluate(defaultResting, null));

    // (d) Three high-HR easy runs within three weeks (11-22, 11-29, 12-06 all ≥ 11-16) →
    //     the slow-down warn plus a second info/warn advice suggesting an early recovery week.
    const threeInThreeWeeks = matchedRunContext([
      { localDate: '2026-11-22', avgHr: 155 },
      { localDate: '2026-11-29', avgHr: 155 },
      { localDate: '2026-12-06', avgHr: 155 },
    ]);
    assertAdvice(R04, R04.evaluate(threeInThreeWeeks, null), {
      severity: ['info', 'warn'],
      minCount: 2,
    });
  });
});
