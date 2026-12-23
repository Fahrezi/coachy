/**
 * Phase 08 F02 — R06 `easy_too_fast` acceptance (REQ-F02-1, REQ-F02-6; AC-F02-3, AC-F02-4).
 *
 * Fire condition: an easy or long activity whose pace is faster than
 * `fitness.paces.easyFast − 15` s/km. With the default paces (easyFast 320) the ceiling is
 * 305 s/km, so a 300 s/km run warns and exactly 305 s/km does not.
 */
import { describe, it } from 'vitest';

import { R06 } from '../../../packages/coach-engine/src/rules/r06-easy-too-fast';
import { assertAdvice, assertSilent } from './f02-assertions';
import { matchedRunContext } from './f02-fixtures';

describe('R06 easy_too_fast', () => {
  it('triggers: an easy run at 300 s/km (faster than 305) → warn', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-03', kind: 'easy', distanceM: 10000, paceSecPerKm: 300 },
    ]);

    const result = R06.evaluate(context, null);

    assertAdvice(R06, result, { severity: 'warn' });
  });

  it('stays silent: an easy run at 330 s/km (slower than 305)', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-03', kind: 'easy', distanceM: 10000, paceSecPerKm: 330 },
    ]);

    assertSilent(R06, R06.evaluate(context, null));
  });

  it('edge: exactly 305 s/km is silent, while a long run at 300 s/km warns', () => {
    // (a) Exactly at easyFast − 15 = 305 s/km → not faster → no trigger.
    const boundary = matchedRunContext([
      { localDate: '2026-12-03', kind: 'easy', distanceM: 10000, paceSecPerKm: 305 },
    ]);
    assertSilent(R06, R06.evaluate(boundary, null));

    // (b) A long session counts as easy/long: 300 s/km warns.
    const longRun = matchedRunContext([
      {
        localDate: '2026-12-06',
        kind: 'long',
        distanceM: 20000,
        paceSecPerKm: 300,
        avgHr: 150,
      },
    ]);
    assertAdvice(R06, R06.evaluate(longRun, null), { severity: 'warn' });
  });
});
