import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { clearAppliedInSession } from '../advice/engine';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { AdviceScreen } from './AdviceScreen';
import { HomeDashboard } from './HomeDashboard';
import { createSeededServices } from './fixtures';

/**
 * The engine error line on both screens (REQ-F03-2, AC-F03-2): a throwing `evaluate` writes
 * nothing and each screen shows the translated error line with Retry; the rest of the screen
 * still renders its stored data.
 */
vi.mock('@coach/coach-engine', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@coach/coach-engine')>();

  return {
    ...actual,
    evaluate: () => {
      throw new RangeError('engine exploded');
    },
  };
});

const TEXT = UI_TRANSLATION_EN;

afterEach(() => {
  cleanup();
  clearAppliedInSession();
});

describe('engine failure on the Home dashboard (AC-F03-2)', () => {
  it('shows the error line with Retry and writes nothing', async () => {
    const { services, fake } = createSeededServices();

    render(<HomeDashboard services={services} />);

    expect(await screen.findByText(TEXT.dashboard.engineError)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.states.retry })).toBeTruthy();
    expect(fake.rows.get('advice') ?? []).toHaveLength(0);
    expect(fake.writes).toStrictEqual([]);
    // The stored plan is still shown today.
    expect(screen.getByText('Easy shakeout')).toBeTruthy();
    expect(screen.getByText(TEXT.dashboard.adjustmentsEmpty)).toBeTruthy();
  });
});

describe('engine failure on the Advice tab (AC-F03-2)', () => {
  it('shows the error line with Retry and writes nothing', async () => {
    const { services, fake } = createSeededServices();

    render(<AdviceScreen services={services} />);

    expect(await screen.findByText(TEXT.advice.engineError)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.states.retry })).toBeTruthy();
    expect(fake.writes).toStrictEqual([]);
    expect(screen.getByText(TEXT.advice.adjustmentsEmpty)).toBeTruthy();
  });
});
