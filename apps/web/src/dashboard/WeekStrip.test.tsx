import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { TEST_TODAY, makePlan } from './fixtures';
import { WeekStrip } from './WeekStrip';

const TEXT = UI_TRANSLATION_EN.dashboard;

afterEach(() => {
  cleanup();
});

describe('WeekStrip', () => {
  it('renders the Monday-to-Sunday week around today with today current and selected', () => {
    render(
      <WeekStrip
        plan={makePlan()}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onSelectDate={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { level: 2, name: TEXT.weekStripHeading })).toBeTruthy();
    const list = screen.getByRole('list');
    expect(list.className).toContain('grid-cols-7');
    expect(list.className).toContain('gap-0.5');
    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(7);
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toStrictEqual([
      'Mon 30, rest day',
      'Tue 01, rest day',
      'Wed 02, rest day',
      'Thu 03, rest day',
      'Fri 04, rest day',
      'Sat 05, planned sessions: 1',
      'Sun 06, planned sessions: 1',
    ]);

    const today = buttons[6];
    expect(today?.getAttribute('aria-current')).toBe('date');
    expect(today?.getAttribute('aria-pressed')).toBe('true');
    expect(buttons[0]?.getAttribute('aria-current')).toBeNull();
    expect(buttons[0]?.getAttribute('aria-pressed')).toBe('false');
  });

  it('selects a day on click and shows the selected style on that day', () => {
    const onSelectDate = vi.fn();
    const { rerender } = render(
      <WeekStrip
        plan={makePlan()}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onSelectDate={onSelectDate}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Sat 05, planned sessions: 1' }));
    expect(onSelectDate).toHaveBeenCalledWith('2026-12-05');

    rerender(
      <WeekStrip
        plan={makePlan()}
        todayLocalDate={TEST_TODAY}
        selectedDate="2026-12-05"
        onSelectDate={onSelectDate}
      />,
    );
    const saturday = screen.getByRole('button', { name: 'Sat 05, planned sessions: 1' });
    expect(saturday.getAttribute('aria-pressed')).toBe('true');
    expect(saturday.className).toContain('border-[var(--accent)]');
    expect(saturday.className).not.toContain('bg-[var(--accent)]');
    const sunday = screen.getByRole('button', { name: 'Sun 06, planned sessions: 1' });
    expect(sunday.getAttribute('aria-current')).toBe('date');
    expect(sunday.className).toContain('bg-[var(--accent)]');
    expect(sunday.className).not.toContain('border-[var(--accent)]');
  });

  it('treats every day as a rest day when there is no plan and keeps 44 px targets', () => {
    const { container } = render(
      <WeekStrip
        plan={null}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onSelectDate={vi.fn()}
      />,
    );

    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('aria-label')).toContain('rest day');
      expect(button.className).toContain('min-h-11');
      expect(button.className).toContain('min-w-0');
      expect(button.className).toContain('w-full');
      expect(button.className).toContain('focus-visible:outline-2');
    }
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);
  });

  it('renders nothing for an invalid local date', () => {
    const { container } = render(
      <WeekStrip
        plan={makePlan()}
        todayLocalDate="not-a-date"
        selectedDate="not-a-date"
        onSelectDate={vi.fn()}
      />,
    );

    expect(container.innerHTML).toBe('');
  });

  it('shows a short session hint on days with sessions', () => {
    render(
      <WeekStrip
        plan={makePlan()}
        todayLocalDate={TEST_TODAY}
        selectedDate={TEST_TODAY}
        onSelectDate={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Sat 05, planned sessions: 1' }).textContent,
    ).toContain(TEXT.weekStripHintQuality);
    expect(
      screen.getByRole('button', { name: 'Sun 06, planned sessions: 1' }).textContent,
    ).toContain(TEXT.weekStripHintLong);
    expect(screen.getByRole('button', { name: 'Mon 30, rest day' }).textContent).not.toContain(
      TEXT.weekStripHintQuality,
    );
  });
});
