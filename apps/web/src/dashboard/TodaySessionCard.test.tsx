import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_TODAY, makeActivity, makePlan, sid } from './fixtures';
import { formatFriendlyDate } from '../ui/formatters';
import { TodaySessionCard } from './TodaySessionCard';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

describe('TodaySessionCard', () => {
  it("shows today's planned session with kind, distance, targets, status and a 44 px Complete action", () => {
    const onComplete = vi.fn();
    const onEdit = vi.fn();

    render(
      <TodaySessionCard
        plan={makePlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={onEdit}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.todayHeading })).toBeTruthy();
    expect(screen.getByText(`Today is ${formatFriendlyDate(TEST_TODAY)}`)).toBeTruthy();
    expect(screen.getByText('Easy shakeout')).toBeTruthy();
    expect(screen.getByText('Kind: easy')).toBeTruthy();
    expect(screen.getByText('Distance: 6 km')).toBeTruthy();
    expect(screen.getByText('easy: 6:00 /km')).toBeTruthy();
    expect(screen.getByText('marathon: 5:30 /km')).toBeTruthy();
    expect(screen.getByText(new RegExp(UI_TRANSLATION_EN.plan.statuses.pending))).toBeTruthy();
    expect(screen.queryByText('Intervals')).toBeNull();

    const complete = screen.getByRole('button', { name: TEXT.completeAction });
    expect(complete.className).toContain('min-h-11');
    expect(complete.className).toContain('bg-[var(--primary)]');
    expect(complete.className).toContain('focus-visible:outline');
    complete.focus();
    expect(document.activeElement).toBe(complete);

    fireEvent.click(complete);
    expect(onComplete).toHaveBeenCalledWith(sid(111));
    expect(onEdit).not.toHaveBeenCalled();
  });

  it('falls back to the next upcoming session when there is none today', () => {
    const onComplete = vi.fn();

    render(
      <TodaySessionCard
        plan={makePlan({ todaySession: false })}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText(TEXT.noSessionToday)).toBeTruthy();
    expect(
      screen.getByText(`Next session: ${formatFriendlyDate('2026-12-09')}`),
    ).toBeTruthy();
    expect(screen.getByText('Intervals')).toBeTruthy();
    expect(screen.queryByText('Easy shakeout')).toBeNull();
    expect(screen.queryByText('Long run')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: TEXT.completeAction }));
    expect(onComplete).toHaveBeenCalledWith(sid(120));
  });

  it('shows an honest no-plan state without any action', () => {
    render(
      <TodaySessionCard
        plan={null}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        onComplete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText(TEXT.noPlan)).toBeTruthy();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('switches Complete to Update once a linked activity exists and calls onEdit', () => {
    const onComplete = vi.fn();
    const onEdit = vi.fn();
    const linked = makeActivity({
      id: sid(900),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });

    render(
      <TodaySessionCard
        plan={makePlan()}
        activities={[linked]}
        todayLocalDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={onEdit}
      />,
    );

    const update = screen.getByRole('button', { name: TEXT.updateAction });
    expect(update.className).toContain('min-h-11');
    expect(screen.queryByRole('button', { name: TEXT.completeAction })).toBeNull();
    expect(screen.getByText(new RegExp(UI_TRANSLATION_EN.plan.statuses.done))).toBeTruthy();

    fireEvent.click(update);
    expect(onEdit).toHaveBeenCalledWith(sid(111));
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('keeps the layout fluid at 375 px', () => {
    const { container } = render(
      <TodaySessionCard
        plan={makePlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        onComplete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d+px\]/);
    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toContain('min-h-11');
    }
  });
});
