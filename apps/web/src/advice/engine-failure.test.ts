import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createSeededServices } from '../dashboard/fixtures';
import { loadDashboardSnapshot } from '../dashboard/snapshot';
import { EngineResultError, clearAppliedInSession, runEngine } from './engine';

/**
 * The engine failure paths (REQ-F03-2, AC-F03-2): a throwing `evaluate` and a malformed result
 * both write nothing and surface as the screen's error line (`engineFailed` in the snapshot).
 */
const mockState = vi.hoisted(() => ({ mode: 'throw' as 'throw' | 'malformed' | 'badEntry' }));

vi.mock('@coach/coach-engine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@coach/coach-engine')>();

  return {
    ...actual,
    evaluate: () => {
      if (mockState.mode === 'throw') {
        throw new RangeError('boom');
      }
      if (mockState.mode === 'badEntry') {
        return { advice: [{ ruleId: null, severity: 'info' }], adjustments: [] };
      }
      return { advice: 'not-an-array', adjustments: [] };
    },
  };
});

beforeEach(() => {
  clearAppliedInSession();
  mockState.mode = 'throw';
});

describe('runEngine with a failing evaluate (AC-F03-2)', () => {
  it('propagates the throw and writes nothing', async () => {
    const { services, fake } = createSeededServices();

    await expect(runEngine(services, null)).rejects.toThrow('boom');

    expect(fake.writes).toStrictEqual([]);
    expect(fake.rows.get('advice') ?? []).toHaveLength(0);
    expect(fake.rows.get('adjustments') ?? []).toHaveLength(0);
  });

  it('rejects a malformed result with EngineResultError and writes nothing', async () => {
    mockState.mode = 'malformed';
    const { services, fake } = createSeededServices();

    await expect(runEngine(services, null)).rejects.toThrow(EngineResultError);

    expect(fake.writes).toStrictEqual([]);
  });

  it('rejects a malformed advice entry and writes nothing', async () => {
    mockState.mode = 'badEntry';
    const { services, fake } = createSeededServices();

    await expect(runEngine(services, null)).rejects.toThrow(EngineResultError);

    expect(fake.writes).toStrictEqual([]);
  });

  it('shows the error line state on a snapshot instead of throwing, with nothing written', async () => {
    const { services, fake } = createSeededServices();

    const snapshot = await loadDashboardSnapshot(services);

    expect(snapshot.engineFailed).toBe(true);
    expect(snapshot.advice).toStrictEqual([]);
    expect(snapshot.adjustments).toStrictEqual([]);
    expect(fake.writes).toStrictEqual([]);
    // The rest of Home still has its data.
    expect(snapshot.plan).not.toBeNull();
    expect(snapshot.todaySessions).toHaveLength(1);
  });
});
