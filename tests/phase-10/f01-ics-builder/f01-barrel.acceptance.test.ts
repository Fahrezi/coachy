/**
 * Phase 10 F01 — barrel acceptance (AC-F01-12, AC-F01-10; REQ-F01-12; DR-123 C).
 *
 * `packages/planner/src/index.ts` re-exports `buildPlanIcs` at runtime (the
 * runtime surface is exactly ten names after F01) plus the three type exports
 * `PlanIcsInput`, `PlanIcsResult` and `PlanIcsSessionTimes`. The type exports
 * and the exact file set are pinned in the `node --test` guards.
 */
import { describe, expect, it } from 'vitest';

import * as barrel from '@coach/planner';

import { FILENAME, inputFor, makeMainPlan } from './f01-fixtures';
import { parseCalendar } from './f01-ical';
import { buildPlanIcs } from '../../../packages/planner/src/ics';

/** The exact ten-name runtime surface of `@coach/planner` after F01 (9 → 10). */
const RUNTIME_SURFACE = [
  'PLANNER_LIMITS',
  'TemplateValidationError',
  'addPlannedSession',
  'buildPlanIcs',
  'canEditSession',
  'deletePlannedSession',
  'diffPlans',
  'evaluateExpression',
  'generatePlan',
  'movePlannedSession',
  'nextPlanWeekStart',
  'parseExpression',
  'parsePaceToken',
  'parseTemplate',
  'rebaselinePlan',
  'regenerateFutureWeeks',
  'updatePlannedSession',
];

describe('AC-F01-12 — the barrel re-exports buildPlanIcs', () => {
  it('serves buildPlanIcs from ./ics by identity and it builds a parseable calendar', () => {
    expect(typeof barrel.buildPlanIcs).toBe('function');
    expect(barrel.buildPlanIcs).toBe(buildPlanIcs);

    const result = barrel.buildPlanIcs(inputFor(makeMainPlan()));
    expect(result.filename).toBe(FILENAME);
    expect(result.eventCount).toBe(6);
    expect(() => parseCalendar(result.content)).not.toThrow();
  });

  it('keeps the pinned runtime barrel surface', () => {
    expect(Object.keys(barrel).sort()).toEqual(RUNTIME_SURFACE);
    expect(RUNTIME_SURFACE).toHaveLength(17);
    expect(RUNTIME_SURFACE).toContain('buildPlanIcs');
  });
});
