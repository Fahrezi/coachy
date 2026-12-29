import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import type { AppServices } from '../app/services';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_NOW, TEST_TIME_ZONE, TEST_TODAY, makePlan } from './fixtures';
import { AddSessionSheet } from './AddSessionSheet';

const TEXT = UI_TRANSLATION_EN.plan.addSheet;

afterEach(() => {
  cleanup();
});

function fakeServices(): AppServices {
  return {
    adapter: {} as unknown as StorageAdapter,
    now: () => TEST_NOW,
    timeZone: TEST_TIME_ZONE,
  };
}

function renderSheet(onSave = vi.fn(), onClose = vi.fn()) {
  render(
    <AddSessionSheet
      open
      plan={makePlan()}
      weekNo={5}
      todayLocalDate={TEST_TODAY}
      services={fakeServices()}
      onClose={onClose}
      onSave={onSave}
    />,
  );
  return { onSave, onClose };
}

describe('AddSessionSheet', () => {
  it('adds a run session to the current week at today by default', async () => {
    const { onSave, onClose } = renderSheet();

    expect((screen.getByLabelText(TEXT.dateLabel) as HTMLInputElement).value).toBe(TEST_TODAY);

    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const nextPlan = onSave.mock.calls[0]?.[0] as ReturnType<typeof makePlan>;
    expect(nextPlan.version).toBe(2);
    const week = nextPlan.weeks.find((candidate) => candidate.weekNo === 5);
    const added = week?.sessions.find((session) => session.title === TEXT.defaultTitle);
    expect(added).toBeDefined();
    expect(added?.date).toBe(TEST_TODAY);
    expect(added?.slot).toBe('quality');
    expect(added?.plannedDistanceM).toBe(5000);
    expect(nextPlan.editedSessionIds).toContain(added?.id);
    expect(onClose).toHaveBeenCalled();
  });

  it('rejects a blank title without saving', () => {
    const { onSave } = renderSheet();

    fireEvent.change(screen.getByLabelText(TEXT.titleLabel), { target: { value: '   ' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    expect(screen.getByRole('alert').textContent).toBe(TEXT.error);
    expect(onSave).not.toHaveBeenCalled();
  });

  it('adds a strength session with template A and no distance', async () => {
    const { onSave } = renderSheet();

    fireEvent.change(screen.getByLabelText(TEXT.slotLabel), { target: { value: 'strength' } });
    expect(screen.queryByLabelText(TEXT.distanceLabel)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });
    const nextPlan = onSave.mock.calls[0]?.[0] as ReturnType<typeof makePlan>;
    const added = nextPlan.weeks
      .flatMap((week) => week.sessions)
      .find((session) => session.title === TEXT.defaultTitle);
    expect(added?.slot).toBe('strength');
    expect(added?.strengthTemplate).toBe('A');
    expect(added?.plannedDistanceM).toBe(0);
  });

  it('cancels without saving', () => {
    const { onSave, onClose } = renderSheet();

    fireEvent.click(screen.getByRole('button', { name: TEXT.cancel }));

    expect(onSave).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });
});
