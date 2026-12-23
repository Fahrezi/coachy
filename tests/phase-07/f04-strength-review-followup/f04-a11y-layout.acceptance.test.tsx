/**
 * F04 — 44 px targets, a 375 px layout, keyboard operability, colour-independent state, copy
 * sources and text-only rendering for the three F04 surfaces (AC-F04-7; REQ-F04-7, REQ-F04-8;
 * Review §4).
 *
 * Contract under test: the after-session block, the follow-up card and the history/chart fit
 * 375 px with no fixed width above 320 px, every tappable control is at least 44 px tall, every
 * control is keyboard operable (a native control or an explicit non-negative `tabindex`) and
 * labelled, state is announced with `aria-pressed` and carried by words — never by colour alone —
 * every label comes from `REVIEW_TRANSLATION_EN` (option text) or `REVIEW_UI_EN` (chrome), and
 * untrusted text (the note, an exercise id) renders as text with no network call and no log.
 *
 * jsdom, not a browser (DR-85): these are structural assertions on the rendered DOM and the
 * class/aria contract, exactly what a browser test would pin. A real pointer/visual pass stays
 * Phase 9 (`B-06-11`), recorded not waived.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';

import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import {
  ATTEMPT_RECENT_ID,
  EXERCISE_ID,
  XSS_NOTE,
  XSS_TITLE,
  attempt,
  attemptReview,
  chartSession,
  createF04Harness,
  flattenStrings,
  matchesTranslationValue,
  reviewForFollowUp,
  setRow,
} from './f04-fixtures';
import {
  afterField,
  appConsoleCalls,
  areaChipControl,
  chooseAreaChip,
  choosePainLabel,
  chooseSoreness,
  fieldLabel,
  fixedWidthViolations,
  installTripwires,
  interactiveElements,
  isPressed,
  renderChart,
  renderFollowUpCard,
  renderHistory,
  renderSessionReviewFields,
  sorenessControl,
  svgFacts,
  tappableCount,
  tappableViolations,
  textSegments,
  typeNote,
  visibleText,
  waitForFollowUpCard,
} from './f04-dom';

/** One tap-target violation, as the message a failing assertion needs. */
function describeTarget(target: {
  readonly label: string;
  readonly className: string | null;
  readonly heightPx: number;
}): string {
  return `${target.label} [${String(target.className)}] = ${String(target.heightPx)}px`;
}

/** Every control is keyboard operable and every field carries a label. */
function expectKeyboardAndLabels(container: HTMLElement): void {
  for (const element of interactiveElements(container)) {
    const tag = element.tagName.toLowerCase();
    const native = ['button', 'input', 'select', 'textarea', 'a'].includes(tag);
    const tabIndex = element.getAttribute('tabindex');
    const focusable = native || (tabIndex !== null && Number(tabIndex) >= 0);

    expect(
      focusable,
      `${tag} (${element.textContent?.trim().slice(0, 40) ?? ''}) must be keyboard operable`,
    ).toBe(true);
  }

  for (const field of [...container.querySelectorAll('input, select, textarea')]) {
    expect(
      fieldLabel(field).length,
      `unlabelled ${field.tagName.toLowerCase()}: ${field.outerHTML.slice(0, 80)}`,
    ).toBeGreaterThan(0);
  }
}

/** No control signals state through an inline colour. */
function expectNoInlineColour(container: HTMLElement): void {
  const inlineColour = [...container.querySelectorAll<HTMLElement>('[style]')].filter((element) =>
    /background|color/i.test(element.getAttribute('style') ?? ''),
  );

  expect(inlineColour.map((element) => element.outerHTML.slice(0, 80))).toEqual([]);
}

describe('AC-F04-7 — the after-session block: 44 px, 375 px, keyboard, labels', () => {
  it('gives every tappable control at least 44 px, stays fluid at 375 px and labels every control', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    // Open one pain entry so every control of the block (including the entry fields) is on screen.
    choosePainLabel(container, 'pain');

    expect(
      tappableCount(container),
      'the three scales, the challenge chips, the pain labels/entry and the note are tappable',
    ).toBeGreaterThanOrEqual(20);
    expect(
      tappableViolations(container).map(describeTarget),
      'every tappable control needs at least 44 px (REQ-F04-7)',
    ).toEqual([]);
    expect(fixedWidthViolations(container.innerHTML), 'nothing wider than 320 px is fixed').toEqual(
      [],
    );

    expectKeyboardAndLabels(container);
    expectNoInlineColour(container);
  });

  it('renders every option label from the translation files (no second copy of any shared label)', () => {
    const harness = createF04Harness();
    const { container } = renderSessionReviewFields(harness.services).result;
    const text = visibleText(container);

    for (const label of Object.values(REVIEW_TRANSLATION_EN.feltStrength)) {
      expect(text, `felt-strength label "${label}"`).toContain(label);
    }

    for (const label of Object.values(REVIEW_TRANSLATION_EN.strengthChallenges)) {
      expect(text, `strength challenge label "${label}"`).toContain(label);
    }

    for (const label of Object.values(REVIEW_TRANSLATION_EN.painLabels)) {
      expect(text, `pain label "${label}"`).toContain(label);
    }

    for (const label of Object.values(REVIEW_TRANSLATION_EN.rpeDescriptors)) {
      expect(text.toLowerCase(), `RPE descriptor "${label}"`).toContain(label.toLowerCase());
    }

    expect(text, 'the note label lives in REVIEW_UI_EN').toContain(REVIEW_UI_EN.note.label);
  });
});

describe('AC-F04-7 — the follow-up card: 44 px, 375 px, keyboard, translation copy', () => {
  it('gives every tappable control at least 44 px, stays fluid at 375 px and announces the chosen state', async () => {
    const harness = createF04Harness({ strengthReviews: [reviewForFollowUp()] });
    const { container } = renderFollowUpCard(harness.services);

    await waitForFollowUpCard(container);

    chooseSoreness(container, 1);
    chooseAreaChip(container, 'calves');

    expect(tappableViolations(container).map(describeTarget)).toEqual([]);
    expect(fixedWidthViolations(container.innerHTML)).toEqual([]);
    expect(
      tappableCount(container),
      'soreness options, area chips, save and dismiss',
    ).toBeGreaterThanOrEqual(10);
    expectKeyboardAndLabels(container);
    expectNoInlineColour(container);
    expect(
      isPressed(sorenessControl(container, 1)),
      'the soreness choice is announced (never colour-only)',
    ).toBe(true);
    expect(isPressed(areaChipControl(container, 'calves'))).toBe(true);
  });

  it('renders only text from the translation files', async () => {
    const harness = createF04Harness({ strengthReviews: [reviewForFollowUp()] });
    const { container } = renderFollowUpCard(harness.services);

    await waitForFollowUpCard(container);

    const text = visibleText(container);

    expect(text).toMatch(/how do your legs feel today\?/i);

    for (const word of Object.values(REVIEW_TRANSLATION_EN.legSoreness)) {
      expect(text.toLowerCase(), `soreness word "${word}"`).toContain(word.toLowerCase());
    }

    for (const label of Object.values(REVIEW_TRANSLATION_EN.nextDayAreas)) {
      expect(text.toLowerCase(), `area chip "${label}"`).toContain(label.toLowerCase());
    }

    const translations = [
      ...flattenStrings(REVIEW_UI_EN),
      ...flattenStrings(REVIEW_TRANSLATION_EN),
    ];
    const unexplained = textSegments(container).filter((segment) => {
      if (/^[\d\s.,:/×x()+-]+$/.test(segment) || /^2026-\d\d-\d\d$/.test(segment)) {
        return false;
      }

      if (translations.some((value) => matchesTranslationValue(segment, value))) {
        return false;
      }

      if (translations.some((value) => value.toLowerCase().includes(segment.toLowerCase()))) {
        return false;
      }

      const words = (segment.match(/[A-Za-z]{2,}/g) ?? []).map((word) => word.toLowerCase());

      if (words.length === 0) {
        return false;
      }

      // Every word of the segment must come from ONE translation value: a hard-coded
      // sentence in a component matches no single value.
      return !translations.some((value) => {
        const allowed = new Set(
          (value.match(/[A-Za-z]{2,}/g) ?? []).map((word) => word.toLowerCase()),
        );

        return words.every((word) => allowed.has(word));
      });
    });

    expect(
      unexplained,
      `text with no translation source (REQ-F04-7): ${JSON.stringify(unexplained)}`,
    ).toEqual([]);
  });
});

describe('AC-F04-7 / AC-F04-8 — untrusted text renders as text, and the surfaces stay offline', () => {
  it('keeps a script payload in the note and a hostile exercise id inert, with no network and no log', () => {
    const tripwires = installTripwires();
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    typeNote(container, XSS_NOTE);
    expect(String(afterField(probe, 'note')), 'the note keeps its text').toContain('script');
    expect(container.querySelectorAll('script, img, iframe, object, embed')).toHaveLength(0);
    expect(container.querySelectorAll('[onerror], [onload], [onclick]')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/<script/i);

    const hostileReview = attemptReview(ATTEMPT_RECENT_ID, '2026-12-06', [
      attempt(XSS_TITLE, [setRow(8, 45)]),
    ]);
    const history = renderHistory(harness.services, [hostileReview], XSS_TITLE);

    expect(history.container.querySelectorAll('script, img, iframe, object, embed')).toHaveLength(
      0,
    );
    expect(history.container.querySelectorAll('[onerror], [onload]')).toHaveLength(0);
    expect(history.container.innerHTML).not.toMatch(/<script/i);

    const chart = renderChart(harness.services, [chartSession('2026-12-06', 8, 45)], XSS_TITLE);

    expect(chart.container.querySelectorAll('script, img, iframe, object, embed')).toHaveLength(0);
    expect(chart.container.innerHTML).not.toMatch(/<script/i);
    expect(
      svgFacts(chart.container).svg,
      'the chart still renders for a hostile exercise id',
    ).not.toBeNull();

    // The known exercise still reads its own history without any markup element appearing.
    const known = renderHistory(
      harness.services,
      [attemptReview(ATTEMPT_RECENT_ID, '2026-12-06', [attempt(EXERCISE_ID, [setRow(8, 45)])])],
      EXERCISE_ID,
    );

    expect(known.container.querySelectorAll('script, img')).toHaveLength(0);

    expect(appConsoleCalls(tripwires.consoleCalls), 'nothing is logged').toEqual([]);
    expect(tripwires.networkCalls, 'nothing leaves the device').toEqual([]);

    tripwires.restore();
  });
});
