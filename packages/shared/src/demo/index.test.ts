import { describe, expect, it } from 'vitest';

import * as barrel from './index';
import * as generator from './generator';

describe('demo barrel (packages/shared/src/demo/index.ts)', () => {
  it('re-exports exactly the four contracted runtime names from ./generator', () => {
    expect(Object.keys(barrel).sort()).toEqual([
      'DEMO_PROFILE',
      'DEMO_SEED',
      'demoDatasetCounts',
      'generateDemoData',
    ]);
    expect(barrel.DEMO_SEED).toBe(generator.DEMO_SEED);
    expect(barrel.DEMO_PROFILE).toBe(generator.DEMO_PROFILE);
    expect(barrel.generateDemoData).toBe(generator.generateDemoData);
    expect(barrel.demoDatasetCounts).toBe(generator.demoDatasetCounts);
  });

  it('serves the generator and counts through the barrel', () => {
    const dataset = barrel.generateDemoData({
      seed: barrel.DEMO_SEED,
      startDate: '2026-12-07',
      weeks: 12,
    });
    const counts = barrel.demoDatasetCounts(dataset);
    expect(counts.planWeeks).toBe(12);
    expect(counts.activities).toBe(dataset.activities.length);
    expect(barrel.DEMO_PROFILE.longestRecentRunKm).toBe(12);
  });

  it('keeps the frozen profile metadata readable through the barrel', () => {
    expect(Object.isFrozen(barrel.DEMO_PROFILE)).toBe(true);
    expect(barrel.DEMO_PROFILE.results[0]?.time_s).toBe(8_542);
    expect(typeof barrel.generateDemoData).toBe('function');
  });
});
