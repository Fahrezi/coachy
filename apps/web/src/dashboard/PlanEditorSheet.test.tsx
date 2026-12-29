import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Plan } from '@coach/shared';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_TODAY, makePlan, sid } from './fixtures';
import { PlanEditorSheet } from './PlanEditorSheet';

const TEXT = UI_TRANSLATION_EN.plan.editor;

afterEach(() => {
  cleanup();
});

function futureSession() {
  const plan = makePlan();
  const session = plan.weeks.flatMap((week) => week.sessions).find((item) => item.id === sid(120));
  if (session === undefined) throw new Error('fixture session missing');
  return { plan, session };
}

describe('PlanEditorSheet', () => {
  it('edits a future session and returns a new plan version with the manual-edit marker', async () => {
    const { plan, session } = futureSession();
    const onSave = vi.fn<(plan: Plan) => Promise<void>>(async () => undefined);
    const onClose = vi.fn();
    render(
      <PlanEditorSheet
        open
        plan={plan}
        session={session}
        todayLocalDate={TEST_TODAY}
        onClose={onClose}
        onSave={onSave}
      />,
    );

    fireEvent.change(screen.getByLabelText(TEXT.titleLabel), { target: { value: 'Tempo run' } });
    fireEvent.change(screen.getByLabelText(TEXT.distanceLabel), { target: { value: '7' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const nextPlan = onSave.mock.calls[0]?.[0];
    expect(nextPlan?.version).toBe(plan.version + 1);
    if (nextPlan === undefined) throw new Error('no saved plan');
    expect(nextPlan.editedSessionIds).toContain(session.id);
    const edited = nextPlan.weeks.flatMap((week) => week.sessions).find((item) => item.id === session.id);
    expect(edited?.title).toBe('Tempo run');
    expect(edited?.plannedDistanceM).toBe(7000);
    expect(onClose).toHaveBeenCalled();
  });

  it('deletes a future session', async () => {
    const { plan, session } = futureSession();
    const onSave = vi.fn<(plan: Plan) => Promise<void>>(async () => undefined);
    render(
      <PlanEditorSheet
        open
        plan={plan}
        session={session}
        todayLocalDate={TEST_TODAY}
        onClose={vi.fn()}
        onSave={onSave}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: TEXT.delete }));

    expect(await screen.findByText(TEXT.deleteConfirmQuestion)).toBeTruthy();
    expect(onSave).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const nextPlan = onSave.mock.calls[0]?.[0];
    expect(nextPlan?.weeks.flatMap((week) => week.sessions).some((item) => item.id === session.id)).toBe(false);
  });

  it('locks past sessions', () => {
    const { plan, session } = futureSession();
    render(
      <PlanEditorSheet
        open
        plan={plan}
        session={session}
        todayLocalDate="2027-02-01"
        onClose={vi.fn()}
        onSave={vi.fn()}
      />,
    );

    expect(screen.getByText(TEXT.pastLocked)).toBeTruthy();
    expect(screen.queryByRole('button', { name: TEXT.save })).toBeNull();
  });
});
