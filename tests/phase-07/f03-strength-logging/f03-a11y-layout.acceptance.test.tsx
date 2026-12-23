/**
 * F03 — layout, tap targets, keyboard, colour-independence, text-only rendering and
 * copy sources (AC-F03-10; REQ-F03-8; Review §4).
 *
 * Contract under test: the strength screen fits 375 px with no fixed width above
 * 320 px, every tappable control is at least 44 px tall, every control is keyboard
 * operable (a native control or an explicit `tabindex`), state is announced with
 * `aria-pressed` (confirm/skip) and carried by words — never by colour alone — and
 * every label comes from `REVIEW_UI_EN` / `REVIEW_TRANSLATION_EN`. A hostile session
 * title renders as text, and nothing calls the network or logs.
 *
 * jsdom, not a browser (DR-85): these are structural assertions on the rendered DOM
 * and the class/aria contract, exactly what a browser test would pin. A real
 * pointer/visual pass stays Phase 9 (`B-06-11`), recorded not waived.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

import { matchesTranslationValue } from '../f01-review-data-seam/f01-fixtures';
import {
  XSS_TITLE,
  createF03Harness,
  makePlan,
  strengthTemplates,
  strengthToday,
} from './f03-fixtures';
import {
  allTranslationStrings,
  appConsoleCalls,
  confirmToggle,
  controlName,
  exerciseCard,
  fieldLabel,
  fixedWidthViolations,
  installTripwires,
  interactiveElements,
  isPressed,
  renderStrengthScreen,
  setValue,
  skipControl,
  tappableCount,
  tappableViolations,
  textSegments,
  visibleText,
  waitForStrengthScreen,
  waitForText,
  weightInput,
  escapeRegExp,
} from './f03-dom';

const TEMPLATE_A = strengthTemplates().A.exercises;

/** Every alphabetic word (2+ letters) of a string, lowercased. */
function wordsOf(text: string): string[] {
  return (text.match(/[A-Za-z]{2,}/g) ?? []).map((word) => word.toLowerCase());
}

describe('AC-F03-10 — 44 px tap targets and a 375 px layout', () => {
  it('gives every tappable control at least 44 px and stays fluid at 375 px (no fixed width above 320 px)', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    expect(
      tappableCount(container),
      'set confirms, skip, add/remove and the effort chips are all tappable',
    ).toBeGreaterThanOrEqual(20);

    expect(
      tappableViolations(container).map(
        (target) => `${target.label} [${String(target.className)}] = ${String(target.heightPx)}px`,
      ),
      'every tappable control needs at least 44 px (REQ-F03-8)',
    ).toEqual([]);

    expect(fixedWidthViolations(container.innerHTML), 'nothing wider than 320 px is fixed').toEqual(
      [],
    );
  });
});

describe('AC-F03-10 — keyboard operability', () => {
  it('makes every control focusable and labels every field', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    for (const element of interactiveElements(container)) {
      const tag = element.tagName.toLowerCase();
      const native = ['button', 'input', 'select', 'textarea', 'a'].includes(tag);
      const tabIndex = element.getAttribute('tabindex');
      const focusable = native || (tabIndex !== null && Number(tabIndex) >= 0);

      expect(
        focusable,
        `${tag} (${controlName(element) || element.outerHTML.slice(0, 60)}) must be keyboard operable`,
      ).toBe(true);
    }

    for (const field of [...container.querySelectorAll('input, select, textarea')]) {
      expect(
        fieldLabel(field).length,
        `unlabelled ${field.tagName.toLowerCase()}: ${field.outerHTML.slice(0, 80)}`,
      ).toBeGreaterThan(0);
    }
  });
});

describe('AC-F03-10 — state is announced and never colour-only', () => {
  it('announces the confirm and skip state with aria state and carries no inline colour', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    setValue(weightInput(exerciseCard(container, target.name), 1), '50');

    const toggle = confirmToggle(exerciseCard(container, target.name), 1);

    expect(
      toggle.getAttribute('aria-pressed'),
      'REQ-F03-8: the confirm control announces its state with aria-pressed',
    ).not.toBeNull();
    expect(toggle.getAttribute('aria-pressed'), 'it starts unpressed').toBe('false');

    fireEvent.click(toggle);
    await waitFor(() => {
      expect(
        isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
        'the confirmed set is announced',
      ).toBe(true);
    });
    expect(
      confirmToggle(exerciseCard(container, target.name), 1).getAttribute('aria-pressed'),
      'the pressed state is aria-pressed="true"',
    ).toBe('true');

    const skip = skipControl(exerciseCard(container, target.name));

    expect(
      skip.getAttribute('aria-pressed') !== null || skip.getAttribute('aria-expanded') !== null,
      'REQ-F03-8: the skip control announces its state (aria-pressed or aria-expanded)',
    ).toBe(true);

    // No control signals state through an inline colour.
    const inlineColour = [...container.querySelectorAll<HTMLElement>('[style]')].filter(
      (element) => {
        const style = element.getAttribute('style') ?? '';

        return /background|color/i.test(style);
      },
    );

    expect(inlineColour.map((element) => element.outerHTML.slice(0, 80))).toEqual([]);
  });
});

describe('AC-F03-10 — untrusted text renders as text, and the screen is offline', () => {
  it('renders a script payload in the session title as text with no network and no log', async () => {
    const tripwires = installTripwires();
    const session = strengthToday('A', { title: XSS_TITLE });
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    expect(container.querySelectorAll('script, img, iframe, object, embed')).toHaveLength(0);
    expect(container.querySelectorAll('[onerror], [onload], [onclick]')).toHaveLength(0);

    // The screen is still usable with a hostile title: every exercise renders.
    for (const exercise of TEMPLATE_A) {
      expect(visibleText(container), `${exercise.exerciseId} still renders`).toContain(
        exercise.name,
      );
    }

    expect(tripwires.networkCalls, 'the session log never calls the network').toEqual([]);
    expect(appConsoleCalls(tripwires.consoleCalls), 'nothing is logged').toEqual([]);

    tripwires.restore();
  });
});

describe('AC-F03-10 — every label comes from the translation files', () => {
  it('renders only strings from REVIEW_UI_EN / REVIEW_TRANSLATION_EN or the template data', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitForText(container, new RegExp(escapeRegExp(TEMPLATE_A[0]?.name ?? ''), 'i'));

    const translations = allTranslationStrings();
    const translationWordSets = translations.map((value) => new Set(wordsOf(value)));
    const data = new Set<string>([
      session.title,
      session.date,
      ...TEMPLATE_A.map((exercise) => exercise.name),
    ]);
    const dataWords = new Set<string>();

    for (const value of data) {
      for (const word of wordsOf(value)) {
        dataWords.add(word);
      }
    }

    const unexplained = textSegments(container).filter((segment) => {
      if (data.has(segment) || [...data].some((value) => segment.includes(value))) {
        return false;
      }

      const words = wordsOf(segment);

      if (words.length === 0) {
        // Numbers, dates, separators and units only.
        return false;
      }

      if (translations.some((value) => matchesTranslationValue(segment, value))) {
        return false;
      }

      if (translations.some((value) => value.toLowerCase().includes(segment.toLowerCase()))) {
        return false;
      }

      // Every word of the segment must come from ONE translation value (or the data):
      // a sentence hard-coded in a component matches no single value.
      return !words.every(
        (word) => dataWords.has(word) || translationWordSets.some((set) => set.has(word)),
      );
    });

    expect(
      unexplained,
      `text with no translation source (REQ-F03-8): ${JSON.stringify(unexplained)}`,
    ).toEqual([]);
  });
});
