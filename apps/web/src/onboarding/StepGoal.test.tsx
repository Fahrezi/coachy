import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { emptyGoalForm, type GoalFormValues } from './goalForm';
import { StepGoal } from './StepGoal';

afterEach(() => {
  cleanup();
});

function renderStepGoal(
  values: GoalFormValues,
  overrides: Partial<Parameters<typeof StepGoal>[0]> = {},
): ReturnType<typeof render> {
  return render(
    <StepGoal
      values={values}
      onChange={vi.fn()}
      errors={[]}
      demoLoaded={false}
      onContinue={vi.fn()}
      onLoadDemo={vi.fn()}
      {...overrides}
    />,
  );
}

describe('StepGoal', () => {
  it('renders four race distance cards in one row and places Continue before the demo link', () => {
    renderStepGoal({
      ...emptyGoalForm(),
      distancePreset: '42195',
      time: { hours: '04', minutes: '00', seconds: '00' },
    });

    expect(screen.getByRole('heading', { name: 'Set your goal' })).toBeTruthy();
    const distanceGroup = screen.getByRole('group', { name: 'Target race distance' });
    expect(distanceGroup.querySelector('.grid-cols-4')).toBeTruthy();
    for (const label of ['5K', '10K', 'Half', 'Marathon']) {
      expect(screen.getByRole('radio', { name: label })).toBeTruthy();
    }
    const marathon = screen.getByRole('radio', { name: 'Marathon' }) as HTMLInputElement;
    expect(marathon.checked).toBe(true);
    expect(marathon.closest('label')?.className).toContain('bg-[var(--color-primary)]');
    expect(marathon.closest('label')?.className).toContain('text-[var(--color-on-primary)]');
    const fiveK = screen.getByRole('radio', { name: '5K' }).closest('label');
    expect(fiveK?.className).toContain('bg-[var(--color-on-primary)]');
    expect(fiveK?.className).toContain('text-[var(--color-primary)]');
    expect(screen.queryByText(/Custom distance/i)).toBeNull();
    expect(screen.getByRole('group', { name: 'Target time' })).toBeTruthy();
    expect(screen.getByLabelText('Target time Hours').getAttribute('inputmode')).toBe('numeric');
    expect(screen.getByLabelText('Target time Hours').getAttribute('placeholder')).toBe('00');
    expect(screen.getByText(/B goal time/)).toBeTruthy();
    expect(screen.getByText('(optional)')).toBeTruthy();

    const continueButton = screen.getByRole('button', { name: 'Continue' });
    const demoButton = screen.getByRole('button', { name: 'Load example profile (demo)' });
    expect(
      continueButton.compareDocumentPosition(demoButton) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText('For a marathon, e.g. 4:00:00.')).toBeTruthy();
  });

  it('shows the B goal error under its field and marks its inputs invalid', () => {
    renderStepGoal(
      {
        ...emptyGoalForm(),
        distancePreset: '42195',
        time: { hours: '04', minutes: '00', seconds: '00' },
        bGoalTime: { hours: '04', minutes: '00', seconds: '00' },
      },
      { errors: ['bGoalSlower'] },
    );

    const bGoalHours = screen.getByLabelText('B goal time Hours');
    expect(bGoalHours.getAttribute('aria-invalid')).toBe('true');
    expect(bGoalHours.getAttribute('aria-describedby')).toContain('onboarding-goal-b-goal-error');
    expect(screen.getByRole('alert').textContent).toContain(
      'B goal time must be slower than your target time.',
    );
    expect(screen.getByText('Slower than your target time (04:00:00).')).toBeTruthy();
  });

  it('shows the distance error under the card row and marks the radios invalid', () => {
    renderStepGoal(emptyGoalForm(), { errors: ['distance'] });

    expect(screen.getByRole('alert').textContent).toContain(
      'Enter a target distance from 1 to 200000 meters.',
    );
    for (const label of ['5K', '10K', 'Half', 'Marathon']) {
      expect(screen.getByRole('radio', { name: label }).getAttribute('aria-invalid')).toBe('true');
    }
  });

  it('selects a distance card, calls onContinue from the form and updates the time hint', () => {
    const onChange = vi.fn();
    const onContinue = vi.fn();
    const { rerender } = renderStepGoal(emptyGoalForm(), { onChange, onContinue });

    fireEvent.change(screen.getByLabelText('Target time Hours'), { target: { value: '4a' } });
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        time: expect.objectContaining({ hours: '4' }),
      }),
    );

    fireEvent.click(screen.getByRole('radio', { name: '5K' }));
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ distancePreset: '5000', customDistance: '' }),
    );

    fireEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(onContinue).toHaveBeenCalledTimes(1);

    rerender(
      <StepGoal
        values={{ ...emptyGoalForm(), distancePreset: '5000' }}
        onChange={vi.fn()}
        errors={[]}
        demoLoaded={false}
        onContinue={vi.fn()}
        onLoadDemo={vi.fn()}
      />,
    );
    expect(screen.getByText('For 5K, e.g. 0:25:00.')).toBeTruthy();
  });
});
