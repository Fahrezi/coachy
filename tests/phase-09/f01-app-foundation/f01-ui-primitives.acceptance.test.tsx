/**
 * F01 — UI primitives, formatters and the one translation file (AC-F01-8,
 * AC-F01-9; REQ-F01-8, REQ-F01-9; DR-110 F).
 *
 * Covers `LoadingLine`, `ErrorLine` (Retry), `EmptyLine`, `ChartFrame` (title,
 * ariaLabel, text summary, optional table, no animation, no colour-only
 * meaning), the number/pace/date formatters delegating to `@coach/shared`, and
 * the `UI_TRANSLATION_EN` shape/static AI line/placeholder formatting.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { formatPace as sharedFormatPace, toLocalDate } from '@coach/shared';

import { ChartFrame } from '../../../apps/web/src/ui/ChartFrame';
import {
  formatDistanceKm,
  formatLocalDate,
  formatNumber,
  formatPace,
} from '../../../apps/web/src/ui/formatters';
import { EmptyLine, ErrorLine, LoadingLine } from '../../../apps/web/src/ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import { XSS_IMG, XSS_PAYLOAD } from './f01-fixtures';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AC-F01-8 — state primitives render the required text and Retry action', () => {
  it('LoadingLine and EmptyLine use the translation defaults, status role and dark classes', () => {
    render(
      <>
        <LoadingLine />
        <EmptyLine />
      </>,
    );

    const loading = screen.getByRole('status');
    expect(loading.textContent).toBe(UI_TRANSLATION_EN.states.loading);
    expect(loading.className).toContain('var(--');
    expect(screen.getByText(UI_TRANSLATION_EN.states.empty).className).toContain('var(--');
  });

  it('ErrorLine shows the alert, a >=44 px Retry button with token styling and calls onRetry', () => {
    const onRetry = vi.fn();
    render(<ErrorLine onRetry={onRetry} />);

    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe(UI_TRANSLATION_EN.states.error);
    const retry = screen.getByRole('button', { name: UI_TRANSLATION_EN.states.retry });
    expect(retry.className).toContain('min-h-11');
    expect(retry.className).toContain('focus-visible:outline');
    fireEvent.click(retry);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('every state primitive renders hostile strings as text with no markup or inline handler', () => {
    const { container } = render(
      <div>
        <LoadingLine text={XSS_PAYLOAD} />
        <EmptyLine text={XSS_IMG} />
        <ErrorLine onRetry={() => undefined} text={XSS_PAYLOAD} retryLabel={XSS_IMG} />
      </div>,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(screen.getByText(XSS_PAYLOAD, { selector: 'p[role="status"]' })).toBeTruthy();
    expect(screen.getByText(XSS_IMG, { selector: 'p' })).toBeTruthy();
    expect(screen.getByRole('button', { name: XSS_IMG })).toBeTruthy();
  });
});

describe('AC-F01-8 — ChartFrame contract', () => {
  it('exposes title, ariaLabel, text summary and table fallback with token styling', () => {
    render(
      <ChartFrame
        title="Weekly volume"
        ariaLabel="Weekly running volume for six weeks"
        summary="Six weeks, 42 km total."
        table={<table aria-label="Volume table" />}
      >
        <polyline points="0,100 320,20" />
      </ChartFrame>,
    );

    expect(screen.getByText('Weekly volume')).toBeTruthy();
    const chart = screen.getByRole('img', { name: 'Weekly running volume for six weeks' });
    expect(chart.tagName.toLowerCase()).toBe('svg');
    expect(chart.getAttribute('aria-label')).toBe('Weekly running volume for six weeks');
    expect(screen.getByText('Six weeks, 42 km total.')).toBeTruthy();
    expect(screen.getByRole('table', { name: 'Volume table' })).toBeTruthy();
    const figure = chart.closest('figure');
    expect(figure?.className).toContain('var(--');
    expect(figure?.className).not.toMatch(/animate-/);
    expect(chart.querySelector('animate')).toBeNull();
  });

  it('omits the table group when no fallback is supplied and has no fixed width', () => {
    const { container } = render(
      <ChartFrame title="Pace" ariaLabel="Pace chart" summary="Pace is stable.">
        <circle cx="10" cy="10" r="4" />
      </ChartFrame>,
    );

    expect(screen.queryByRole('group')).toBeNull();
    expect(container.innerHTML).not.toMatch(/\b(?:min-|max-)?w-\[\d{3,}px\]/);
    expect(container.querySelector('[style*="width"]')).toBeNull();
  });

  it('renders hostile title/labels/summary as text, never as HTML', () => {
    const { container } = render(
      <ChartFrame title={XSS_PAYLOAD} ariaLabel={XSS_IMG} summary={XSS_PAYLOAD} />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelectorAll('svg')).toHaveLength(1);
    expect(screen.getByRole('img', { name: XSS_IMG })).toBeTruthy();
    expect(screen.getAllByText(XSS_PAYLOAD)).toHaveLength(2);
  });
});

describe('AC-F01-8 — formatters delegate to @coach/shared and return text placeholders', () => {
  it('formatPace and formatLocalDate delegate to the shared helpers verbatim', () => {
    for (const seconds of [240, 270, 330, 480]) {
      expect(formatPace(seconds)).toBe(sharedFormatPace(seconds));
    }
    const instant = '2026-12-06T05:00:00.000Z';
    expect(formatLocalDate(instant, 'Asia/Jakarta')).toBe(toLocalDate(instant, 'Asia/Jakarta'));
    expect(formatLocalDate(instant, 'Europe/Berlin')).toBe(toLocalDate(instant, 'Europe/Berlin'));
  });

  it('formatDistanceKm handles metric and imperial and placeholders bad input', () => {
    expect(formatDistanceKm(5000)).toBe('5 km');
    expect(formatDistanceKm(5000, 'metric')).toBe('5 km');
    expect(formatDistanceKm(5000, 'imperial')).toBe('3.1 mi');
    expect(formatDistanceKm(-1)).toBe('—');
    expect(formatDistanceKm(Number.NaN)).toBe('—');
    expect(formatDistanceKm(Number.POSITIVE_INFINITY)).toBe('—');
  });

  it('formatNumber formats finite values and formatPace/formatLocalDate placeholders bad input', () => {
    expect(formatNumber(5)).toBe('5');
    expect(formatNumber(5.26)).toBe('5.3');
    expect(formatNumber(5.26, 0)).toBe('5');
    expect(formatNumber(Number.NaN)).toBe('—');
    expect(formatPace(Number.NaN)).toBe('—');
    expect(formatPace(-1)).toBe('—');
    expect(formatLocalDate('2026-12-06T05:00:00.000Z', 'Mars/Olympus')).toBe('—');
  });
});

describe('AC-F01-8 — one translation file with the contracted shape', () => {
  it('exports exactly the contracted groups with the seven nav labels in order', () => {
    // Phase 09 F04 QA re-pin (DR-111 C, exact and additive): F04 adds the additive
    // `activity`, `plan`, `reviewMarkers`, `strengthLog`, `trends` and `weeklyReview`
    // groups; every earlier group stays and no other top-level group may appear.
    // Phase 10 F02 QA re-pin (DR-123 C, exact and additive): the calendar download UI
    // adds the additive `calendar` group; every earlier group stays.
    expect(Object.keys(UI_TRANSLATION_EN).sort()).toEqual([
      'activity',
      'advice',
      'calendar',
      'charts',
      'common',
      'dashboard',
      'engine',
      'fitness',
      'glossary',
      'nav',
      'onboarding',
      'plan',
      'planUpdate',
      'reviewMarkers',
      'settings',
      'states',
      'strengthLog',
      'trends',
      'weeklyReview',
    ]);
    expect([
      UI_TRANSLATION_EN.nav.home,
      UI_TRANSLATION_EN.nav.plan,
      UI_TRANSLATION_EN.nav.progress,
      UI_TRANSLATION_EN.nav.updatePlan,
      UI_TRANSLATION_EN.nav.more,
      UI_TRANSLATION_EN.nav.advice,
      UI_TRANSLATION_EN.nav.strength,
      UI_TRANSLATION_EN.nav.fitness,
      UI_TRANSLATION_EN.nav.settings,
    ]).toEqual(['Home', 'Plan', 'Progress', 'Update', 'More', 'Advice', 'Strength', 'Fitness', 'Settings']);
  });

  it('keeps the static AI line exact and contains no empty string, gateway or provider copy', () => {
    expect(UI_TRANSLATION_EN.settings.aiNotInBuild).toBe('AI coach is not part of this build.');
    const strings: string[] = [];
    const collect = (node: unknown): void => {
      if (typeof node === 'string') {
        strings.push(node);
      } else if (node !== null && typeof node === 'object') {
        for (const value of Object.values(node)) {
          collect(value);
        }
      }
    };
    collect(UI_TRANSLATION_EN);
    expect(strings.length).toBeGreaterThan(0);
    for (const value of strings) {
      expect(value.trim()).not.toBe('');
    }
    expect(JSON.stringify(UI_TRANSLATION_EN)).not.toMatch(
      /gateway|openai|api[ _-]?key|provider key/i,
    );
  });

  it('formatUiText substitutes known placeholders and leaves unknown ones visible', () => {
    expect(formatUiText('Added {added}, skipped {skipped}', { added: '4' })).toBe(
      'Added 4, skipped {skipped}',
    );
    expect(formatUiText('no placeholders', {})).toBe('no placeholders');
  });
});
