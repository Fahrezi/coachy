/**
 * Phase 08 F02 — R09 `fueling_reminder` acceptance (REQ-F02-1, REQ-F02-8; AC-F02-3,
 * AC-F02-4).
 *
 * Fire condition: a long run of at least 18 km → `info` fueling advice, no adjustment.
 * Edge: exactly 18.0 km still triggers; 17.9 km does not.
 */
import { describe, expect, it } from 'vitest';

import { R09 } from '../../../packages/coach-engine/src/rules/r09-fueling-reminder';
import { assertAdvice, assertSilent } from './f02-assertions';
import { matchedRunContext } from './f02-fixtures';

describe('R09 fueling_reminder', () => {
  it('triggers: a 20 km long run → info fueling advice and no adjustment', () => {
    const context = matchedRunContext([
      {
        localDate: '2026-12-06',
        kind: 'long',
        distanceM: 20000,
        paceSecPerKm: 360,
        avgHr: 148,
      },
    ]);

    const result = R09.evaluate(context, null);

    assertAdvice(R09, result, { severity: 'info' });
    expect(result.adjustments).toEqual([]);
  });

  it('stays silent: a 15 km long run', () => {
    const context = matchedRunContext([
      { localDate: '2026-12-06', kind: 'long', distanceM: 15000, paceSecPerKm: 360 },
    ]);

    assertSilent(R09, R09.evaluate(context, null));
  });

  it('edge: exactly 18 000 m triggers, 17 900 m stays silent', () => {
    const exactlyEighteen = matchedRunContext([
      { localDate: '2026-12-06', kind: 'long', distanceM: 18000, paceSecPerKm: 360 },
    ]);
    const eighteen = R09.evaluate(exactlyEighteen, null);
    assertAdvice(R09, eighteen, { severity: 'info' });
    expect(eighteen.adjustments).toEqual([]);

    const justBelow = matchedRunContext([
      { localDate: '2026-12-06', kind: 'long', distanceM: 17900, paceSecPerKm: 360 },
    ]);
    assertSilent(R09, R09.evaluate(justBelow, null));
  });
});
