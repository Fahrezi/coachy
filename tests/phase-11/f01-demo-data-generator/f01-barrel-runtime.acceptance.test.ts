/**
 * Phase 11 F01 — barrel runtime acceptance (AC-F01-1; REQ-F01-1; DR-131 A).
 *
 * `packages/shared/src/demo/index.ts` exposes exactly the four contracted
 * runtime names (`DEMO_SEED`, `DEMO_PROFILE`, `generateDemoData`,
 * `demoDatasetCounts`) and `@coach/shared` serves the same four bindings by
 * identity (the barrel re-exports, it does not re-implement). `DEMO_PROFILE` is
 * the frozen Appendix A profile.
 */
import { describe, expect, it } from 'vitest';

import * as shared from '@coach/shared';
import { DEMO_PROFILE, DEMO_SEED } from '@coach/shared';

import * as demo from '../../../packages/shared/src/demo/index';

/** The exact four runtime names added to `@coach/shared` (DR-131 A). */
const RUNTIME_SURFACE = [
  'DEMO_PROFILE',
  'DEMO_SEED',
  'demoDatasetCounts',
  'generateDemoData',
] as const;

describe('DR-131 A — @coach/shared demo runtime surface', () => {
  it('exposes exactly the four contracted demo names and serves them by identity from the demo barrel', () => {
    expect(Object.keys(demo).sort()).toEqual([...RUNTIME_SURFACE].sort());
    expect(RUNTIME_SURFACE).toHaveLength(4);

    const sharedRecord = shared as Record<string, unknown>;
    const demoRecord = demo as Record<string, unknown>;
    for (const name of RUNTIME_SURFACE) {
      expect(sharedRecord[name], `${name} on @coach/shared`).toBeDefined();
      expect(sharedRecord[name], `${name} identity`).toBe(demoRecord[name]);
    }
    expect(typeof sharedRecord.generateDemoData).toBe('function');
    expect(typeof sharedRecord.demoDatasetCounts).toBe('function');
  });

  it('freezes the Appendix A DEMO_PROFILE and exports an integer DEMO_SEED', () => {
    expect(Object.isFrozen(DEMO_PROFILE)).toBe(true);
    expect(Number.isInteger(DEMO_SEED)).toBe(true);
    expect(DEMO_SEED).toBeGreaterThanOrEqual(0);

    expect(DEMO_PROFILE.results).toEqual([
      { distance_m: 21097.5, time_s: 8542, date: '2026-08-23', allOut: true },
    ]);
    expect(DEMO_PROFILE.longestRecentRunKm).toBe(12);
    expect(DEMO_PROFILE.avgWeeklyKm4w).toBe(20);
    expect(DEMO_PROFILE.runsPerWeek).toBe(2);
    expect(DEMO_PROFILE.runDays).toEqual(['sat', 'sun']);
    expect(DEMO_PROFILE.strengthDays).toEqual(['mon', 'wed', 'thu']);
    expect(DEMO_PROFILE.experienceMonths).toBe(7);
    expect(DEMO_PROFILE.injuryHistory).toBe('none');
  });
});
