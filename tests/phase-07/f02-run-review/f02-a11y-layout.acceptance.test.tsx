/**
 * F02 — layout, tap targets, keyboard, colour-independence and copy sources
 * (AC-F02-11, AC-F02-6 render side; REQ-F02-9; Review §4).
 *
 * Contract under test: the screen fits 375 px with no fixed width above 320 px,
 * every control is at least 44 px tall, every control is keyboard operable (a
 * native control or an explicit `tabindex`), state is announced with
 * `aria-pressed`/`aria-checked` and carried by words — never by colour alone — and
 * every label comes from `REVIEW_UI_EN` or `REVIEW_TRANSLATION_EN`. Free text
 * (the session title, the note) renders as text, and nothing calls the network or
 * logs.
 *
 * jsdom, not a browser (DR-85): these are structural assertions on the rendered
 * DOM and the class/aria contract, exactly what a browser test would pin. A real
 * pointer/visual pass is Phase 9 (`B-06-11`), recorded not waived.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import {
  CHALLENGE_LABELS,
  allTranslationStrings,
  appConsoleCalls,
  chooseOption,
  controlName,
  ensureDetailsOpen,
  feltStrengthButton,
  feltStrengthLabel,
  fieldLabel,
  fixedWidthViolations,
  installTripwires,
  interactiveElements,
  isDisabled,
  isPressed,
  renderScreen,
  rpeButton,
  rpeDescriptorLabel,
  saveButton,
  tappableCount,
  tappableViolations,
  textSegments,
  visibleText,
  waitForQuickLayer,
} from './f02-dom';
import {
  createHarness,
  flattenStrings,
  makePlan,
  makeSession,
  matchesTranslationValue,
  runToday,
  XSS_TITLE,
} from './f02-fixtures';

const FELT_VALUES = [1, 2, 3, 4, 5] as const;

describe('AC-F02-11 — 44 px tap targets and a 375 px layout', () => {
  it('gives every quick-layer control at least 44 px and stays fluid', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);

    expect(
      tappableCount(container),
      'the five faces, ten RPE values, Save and "Add details"',
    ).toBeGreaterThanOrEqual(16);
    expect(
      tappableViolations(container).map(
        (target) => `${target.label} [${String(target.className)}] = ${String(target.heightPx)}px`,
      ),
      'every tappable control needs at least 44 px',
    ).toEqual([]);

    expect(fixedWidthViolations(container.innerHTML)).toEqual([]);
  });

  it('keeps the opened details layer at 44 px per control and fluid at 375 px', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);
    await ensureDetailsOpen(container);

    expect(
      tappableViolations(container).map(
        (target) => `${target.label} [${String(target.className)}] = ${String(target.heightPx)}px`,
      ),
      'every tappable control needs at least 44 px, in the details layer too',
    ).toEqual([]);

    expect(fixedWidthViolations(container.innerHTML)).toEqual([]);
  });
});

describe('AC-F02-11 — keyboard operability', () => {
  it('makes every control focusable and labels every field', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);
    await ensureDetailsOpen(container);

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

describe('AC-F02-11 — selection is never colour-only', () => {
  it('announces the selected rating, RPE and challenge with aria state and words', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);
    await ensureDetailsOpen(container);

    const felt = feltStrengthButton(container, 4);
    fireEvent.click(felt);
    await waitFor(() => {
      expect(isPressed(felt), 'the rating must be announced as selected').toBe(true);
    });

    const rpe = rpeButton(container, 7);
    fireEvent.click(rpe);
    await waitFor(() => {
      expect(isPressed(rpe), 'the RPE must be announced as selected').toBe(true);
    });

    const chipLabel = CHALLENGE_LABELS[0] as string;
    const chip = chooseOption(container, chipLabel);
    await waitFor(() => {
      expect(isPressed(chip), 'the challenge chip must be announced as selected').toBe(true);
    });

    // The meaning is in the words, not in the colour: the RPE control says its number
    // and its descriptor, and the faces say their label (Review §4).
    expect(visibleText(rpe).toLowerCase()).toContain(rpeDescriptorLabel(7).toLowerCase());
    expect(visibleText(felt)).toContain(feltStrengthLabel(4));
    expect(visibleText(chip)).toContain(chipLabel);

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

describe('AC-F02-11 — every label comes from the translation files', () => {
  it('owns "Save" and "Add details" in REVIEW_UI_EN and copies no option label', async () => {
    const ui = flattenStrings(REVIEW_UI_EN);
    expect(ui.length, 'REVIEW_UI_EN must carry the run review chrome').toBeGreaterThan(0);
    expect(
      ui.some((value) => /^save$/i.test(value.trim())),
      `"Save" must live in REVIEW_UI_EN, got ${JSON.stringify(ui)}`,
    ).toBe(true);
    expect(
      ui.some((value) => /add details/i.test(value)),
      `"Add details" must live in REVIEW_UI_EN, got ${JSON.stringify(ui)}`,
    ).toBe(true);

    const session = runToday();
    const { services } = createHarness({ plans: [makePlan([session])] });
    const { container } = renderScreen(services, session);

    await waitForQuickLayer(container);

    const translations = allTranslationStrings();
    const unexplained = textSegments(container).filter(
      (segment) =>
        !segment.includes(session.title) &&
        !/^[\d\s.,:/+-]+$/.test(segment) &&
        !translations.some((value) => matchesTranslationValue(segment, value)),
    );

    expect(unexplained, `text with no translation source: ${JSON.stringify(unexplained)}`).toEqual(
      [],
    );
  });
});

describe('AC-F02-6 / AC-F02-11 — untrusted text renders as text, and the flow is offline', () => {
  it('renders a script payload in the session title as text with no network and no log', async () => {
    const tripwires = installTripwires();
    const hostile = makeSession({ id: runToday().id, date: '2026-12-07', title: XSS_TITLE });
    const { services } = createHarness({ plans: [makePlan([hostile])] });
    const { container } = renderScreen(services, hostile);

    await waitForQuickLayer(container);

    expect(visibleText(container)).toContain(XSS_TITLE);
    expect(container.querySelectorAll('script, img, svg, iframe, object, embed')).toHaveLength(0);
    expect(container.querySelectorAll('[onerror], [onload], [onclick]')).toHaveLength(0);

    // The quick layer is usable and the Save gate still works with a hostile title.
    expect(isDisabled(saveButton(container))).toBe(true);
    for (const value of FELT_VALUES) {
      expect(feltStrengthButton(container, value)).not.toBeNull();
    }

    expect(tripwires.networkCalls).toEqual([]);
    expect(appConsoleCalls(tripwires.consoleCalls)).toEqual([]);

    tripwires.restore();
  });
});
