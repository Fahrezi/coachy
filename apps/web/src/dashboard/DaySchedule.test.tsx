import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { planSchema, type Plan } from '@coach/shared';

import { glossaryTerm } from '../ui/glossary';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { formatFriendlyDate } from '../ui/formatters';
import { DaySchedule } from './DaySchedule';
import { TEST_TODAY, makeActivity, makePlan, sid } from './fixtures';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

function strengthPlan(): Plan {
  const base = makePlan();

  return planSchema.parse({
    ...base,
    weeks: base.weeks.map((week, index) =>
      index === 4
        ? {
            ...week,
            sessions: [
              {
                id: sid(115),
                weekNo: 5,
                day: 'sun',
                date: TEST_TODAY,
                slot: 'strength',
                kind: 'strength',
                title: 'Strength A',
                plannedDistanceM: 0,
                targets: [],
                strengthTemplate: 'A',
                templateSessionId: null,
              },
            ],
          }
        : week,
    ),
  });
}

describe('DaySchedule', () => {
  it("shows today's session with a beginner meaning, targets, tooltips and Complete", () => {
    const onComplete = vi.fn();
    const onEdit = vi.fn();

    render(
      <DaySchedule
        plan={makePlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={onEdit}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.todayHeading })).toBeTruthy();
    expect(screen.getByText(`Today is ${formatFriendlyDate(TEST_TODAY)}`)).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Easy shakeout' })).toBeTruthy();
    expect(screen.getByText(TEXT.meaning.easy)).toBeTruthy();
    expect(screen.getByText('Kind: easy')).toBeTruthy();
    expect(screen.getByText('Distance: 6 km')).toBeTruthy();
    expect(screen.getByText('easy: 6:00 /km')).toBeTruthy();
    expect(screen.getByText('marathon: 5:30 /km')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Easy pace?' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Marathon pace?' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'What is Easy pace?' }));
    expect(screen.getByRole('tooltip').textContent).toContain(glossaryTerm('easyPace').short);

    const complete = screen.getByRole('button', { name: TEXT.completeAction });
    expect(complete.className).toContain('min-h-11');
    expect(complete.className).toContain('bg-[var(--primary)]');
    fireEvent.click(complete);
    expect(onComplete).toHaveBeenCalledWith(sid(111));
    expect(onEdit).not.toHaveBeenCalled();
  });

  it('renders another selected day with that day session and meaning', () => {
    render(
      <DaySchedule
        plan={makePlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        selectedDate="2026-12-05"
        onComplete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.selectedDayHeading })).toBeTruthy();
    expect(screen.getByText(`Viewing ${formatFriendlyDate('2026-12-05')}`)).toBeTruthy();
    expect(screen.getByText('Intervals')).toBeTruthy();
    expect(screen.getByText(TEXT.meaning.interval)).toBeTruthy();
    expect(screen.getByText('interval: 5:00 /km')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'What is Interval pace?' })).toBeTruthy();
    expect(screen.queryByText('Easy shakeout')).toBeNull();
  });

  it('shows an honest rest day with the next session preview', () => {
    render(
      <DaySchedule
        plan={makePlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        selectedDate="2026-12-01"
        onComplete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText(TEXT.restDayHeading)).toBeTruthy();
    expect(screen.getByText(TEXT.restDayBody)).toBeTruthy();
    expect(
      screen.getByText(`Next session: ${formatFriendlyDate('2026-12-05')}`),
    ).toBeTruthy();
    expect(screen.getByText('Intervals')).toBeTruthy();
    expect(screen.queryByRole('button', { name: TEXT.completeAction })).toBeNull();
  });

  it('shows no plan with an onboarding link and no buttons', () => {
    render(
      <DaySchedule
        plan={null}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onComplete={vi.fn()}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText(TEXT.noPlan)).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: UI_TRANSLATION_EN.plan.onboardingLink })
        .getAttribute('href'),
    ).toBe('/onboarding');
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });

  it('renders a strength session with its template, link and meaning', () => {
    const onComplete = vi.fn();

    render(
      <DaySchedule
        plan={strengthPlan()}
        activities={[]}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={vi.fn()}
      />,
    );

    expect(screen.getByText('Strength A')).toBeTruthy();
    expect(screen.getByText(TEXT.meaning.strength)).toBeTruthy();
    expect(screen.getByText('Strength template: A')).toBeTruthy();
    const link = screen.getByRole('link', { name: TEXT.openStrength });
    expect(link.getAttribute('href')).toBe('/strength');
    expect(link.className).toContain('min-h-11');
    fireEvent.click(screen.getByRole('button', { name: TEXT.completeAction }));
    expect(onComplete).toHaveBeenCalledWith(sid(115));
  });

  it('switches Complete to Update when a linked activity exists', () => {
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
      <DaySchedule
        plan={makePlan()}
        activities={[linked]}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onComplete={onComplete}
        onEdit={onEdit}
      />,
    );

    const update = screen.getByRole('button', { name: TEXT.updateAction });
    expect(screen.queryByRole('button', { name: TEXT.completeAction })).toBeNull();
    fireEvent.click(update);
    expect(onEdit).toHaveBeenCalledWith(sid(111));
    expect(onComplete).not.toHaveBeenCalled();
  });
});
