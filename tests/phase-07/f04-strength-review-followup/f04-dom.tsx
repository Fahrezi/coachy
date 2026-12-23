/**
 * F04 — jsdom harness for the 7C after-session review, the next-morning follow-up and the
 * per-exercise previous values + progress chart.
 *
 * Only test tooling lives here: render helpers, control finders for the block the card leaves
 * widget-free, readers for the value the controlled block reports, and the `svg` facts the chart
 * criteria read. Every assertion lives in the `*.acceptance.test.ts(x)` files.
 *
 * Sources, never the implementation: the F04 card (`F04-strength-review-followup.md`:
 * REQ-F04-1..8, AC-F04-1..9), DR-84 (`/reviews` + Home cards, no new route), DR-85 (jsdom, not
 * Playwright), DR-86 (services injected; drafts in the F01 store), DR-87 (`REVIEW_TRANSLATION_EN`
 * for every option label, `REVIEW_UI_EN` for chrome) and DR-92 (the stale `/reviews` copy).
 *
 * Finders are deliberately name-tolerant: every option label is looked up in the translation
 * files (the card's single source), a control is resolved by its accessible name, and a group by
 * its legend or `aria-label`, so a screen may use a `<button>`, a radio group, a chip or a
 * `<select>` without this suite pinning a widget the card does not fix. A miss fails with the
 * full list of control names, so a wording mismatch is a one-line diagnosis rather than a silent
 * pass.
 */
import { fireEvent, waitFor, type RenderResult } from '@testing-library/react';
import { createElement, useState, type ReactElement } from 'react';
import { expect } from 'vitest';

import {
  PAIN_LABELS,
  REVIEW_TRANSLATION_EN,
  STRENGTH_CHALLENGE_IDS,
  type BodyArea,
  type NextDayArea,
  type PainEffect,
  type PainSide,
  type StrengthChallengeId,
} from '@coach/shared';

import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';

import { flattenStrings } from '../f01-review-data-seam/f01-fixtures';
import { renderCards } from '../f01-review-data-seam/f01-dom';
import {
  accessibleName,
  allTranslationStrings,
  appConsoleCalls,
  chooseOption,
  control,
  controlName,
  controlsNamed,
  exactName,
  feltStrengthButton,
  fieldLabel,
  fixedWidthViolations,
  groupFor,
  installTripwires,
  interactiveElements,
  isDisabled,
  isPressed,
  linksIn,
  nameHasNumber,
  normaliseText,
  optionLabels,
  optionOffered,
  renderInSeam,
  renderReviewsPage,
  rpeButton,
  saveButton,
  tappableCount,
  tappableViolations,
  textSegments,
  uiStrings,
  visibleText,
  waitForText,
} from '../f02-run-review/f02-dom';
import {
  chooseSkipReason,
  confirmToggle,
  escapeRegExp,
  exerciseCard,
  liveMessages,
  nameOf,
  renderStrengthScreen,
  saveControl,
  setValue,
  skipControl,
  waitForStrengthScreen,
  weightInput,
} from '../f03-strength-logging/f03-dom';

import {
  ExerciseChart,
  ExerciseHistory,
  FollowUpCard,
  SessionReviewFields,
  TEMPLATE_A,
  type F04Harness,
} from './f04-fixtures';

export {
  accessibleName,
  allTranslationStrings,
  appConsoleCalls,
  chooseOption,
  chooseSkipReason,
  confirmToggle,
  control,
  controlName,
  controlsNamed,
  escapeRegExp,
  exactName,
  exerciseCard,
  feltStrengthButton,
  fieldLabel,
  fixedWidthViolations,
  groupFor,
  installTripwires,
  interactiveElements,
  isDisabled,
  isPressed,
  linksIn,
  liveMessages,
  nameHasNumber,
  nameOf,
  normaliseText,
  optionLabels,
  optionOffered,
  renderCards,
  renderInSeam,
  renderReviewsPage,
  renderStrengthScreen,
  rpeButton,
  saveButton,
  saveControl,
  setValue,
  skipControl,
  tappableCount,
  tappableViolations,
  textSegments,
  uiStrings,
  visibleText,
  waitForStrengthScreen,
  waitForText,
  weightInput,
};

/* -------------------------------------------------------------------------- */
/* The after-session block: the controlled value and its field names          */
/* -------------------------------------------------------------------------- */

/** The seven block fields of REQ-F04-1, by their Review §5 record names. */
export const AFTER_SESSION_FIELDS = [
  'strengthFeel',
  'rpe',
  'energyBefore',
  'challenges',
  'painLabel',
  'pain',
  'note',
] as const;

export type AfterSessionField = (typeof AFTER_SESSION_FIELDS)[number];

/** The card-fixed empty block: every rating unanswered, nothing preselected (Review §1.6). */
export const EMPTY_AFTER_SESSION: Readonly<Record<string, unknown>> = Object.freeze({
  strengthFeel: null,
  rpe: null,
  energyBefore: null,
  challenges: [],
  painLabel: null,
  pain: [],
  note: '',
});

export interface AfterSessionProbe {
  readonly result: RenderResult;
  /** The latest value the block reported through `onChange`. */
  latest(): Record<string, unknown>;
  /** Every value passed to `onChange`, in order. */
  readonly updates: Record<string, unknown>[];
}

/**
 * Render the after-session block as the controlled component the card describes
 * (`<SessionReviewFields value onChange />`) with a probe that keeps the latest value, so a
 * field's stored answer is observable without a save.
 */
export function renderSessionReviewFields(
  services: ReviewServices,
  initial: Record<string, unknown> = {},
): AfterSessionProbe {
  const updates: Record<string, unknown>[] = [];
  let latest: Record<string, unknown> = { ...EMPTY_AFTER_SESSION, ...initial };

  function Probe(): ReactElement {
    const [value, setValue] = useState<Record<string, unknown>>(latest);
    latest = value;

    return createElement(SessionReviewFields, {
      value,
      onChange: (next: Record<string, unknown>) => {
        if (next !== null && typeof next === 'object') {
          updates.push(next);
          latest = next;
          setValue(next);
        }
      },
    });
  }

  const result = renderInSeam(services, createElement(Probe));

  return { result, latest: () => latest, updates };
}

/** Is a value an answered field (already stripped, or a non-empty list)? */
function isAnswered(value: unknown): boolean {
  if (value === null || value === undefined || value === '') {
    return false;
  }

  return !(Array.isArray(value) && value.length === 0);
}

/** Read one key from a value record, preferring the container the block actually updated. */
export function afterField(probe: AfterSessionProbe, key: AfterSessionField): unknown {
  const value = probe.latest();
  const containers: unknown[] = [value, value.after, value.afterSession, value.block, value.review];
  const reads = containers
    .filter(
      (container): container is Record<string, unknown> =>
        Boolean(container) && typeof container === 'object',
    )
    .map((container) => container[key])
    .filter((read) => read !== undefined);

  const answered = reads.find(isAnswered);

  return answered === undefined ? reads[0] : answered;
}

/* -------------------------------------------------------------------------- */
/* Accessible-name and group helpers                                          */
/* -------------------------------------------------------------------------- */

/** A control's resolved label: its accessible name, else its label association. */
function labelOf(element: HTMLElement): string {
  return nameOf(element) || fieldLabel(element);
}

function controlLabels(scope: HTMLElement): string[] {
  return interactiveElements(scope).map((element) => labelOf(element));
}

/** The text of a group's own label: its `<legend>`, `aria-label` or `aria-labelledby`. */
function groupLabelOf(element: HTMLElement): string {
  if (element.tagName === 'FIELDSET') {
    const legend = element.querySelector('legend');
    const legendText = legend === null ? '' : normaliseText(legend.textContent ?? '');

    if (legendText !== '') {
      return legendText;
    }
  }

  const ariaLabel = element.getAttribute('aria-label');

  if (ariaLabel !== null && normaliseText(ariaLabel) !== '') {
    return normaliseText(ariaLabel);
  }

  const labelledBy = element.getAttribute('aria-labelledby');

  if (labelledBy !== null && normaliseText(labelledBy) !== '') {
    const document = element.ownerDocument;
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');

    if (normaliseText(text) !== '') {
      return normaliseText(text);
    }
  }

  return '';
}

const GROUP_SELECTOR = [
  'fieldset',
  '[role="group"]',
  '[role="radiogroup"]',
  '[aria-label]',
  '[aria-labelledby]',
].join(', ');

/**
 * The smallest labelled group of controls (a fieldset legend, a `role="group"` or an aria label)
 * whose own label matches `pattern`. Null when the block offers no such group.
 */
export function fieldsetByLegend(container: HTMLElement, pattern: RegExp): HTMLElement | null {
  const candidates = [...container.querySelectorAll<HTMLElement>(GROUP_SELECTOR)].filter(
    (element) => pattern.test(groupLabelOf(element)) && interactiveElements(element).length > 0,
  );

  if (candidates.length === 0) {
    return null;
  }

  return candidates.reduce((smallest, element) =>
    normaliseText(element.textContent ?? '').length <
    normaliseText(smallest.textContent ?? '').length
      ? element
      : smallest,
  );
}

/* -------------------------------------------------------------------------- */
/* The after-session block: one finder per field (REQ-F04-1)                  */
/* -------------------------------------------------------------------------- */

/** The felt-strength face of one value 1-5 (shared labels, same as the run meter). */
export function strengthFeelControl(container: HTMLElement, value: 1 | 2 | 3 | 4 | 5): HTMLElement {
  return feltStrengthButton(container, value);
}

export function chooseStrengthFeel(container: HTMLElement, value: 1 | 2 | 3 | 4 | 5): HTMLElement {
  const element = strengthFeelControl(container, value);

  fireEvent.click(element);

  return element;
}

/** Pick one RPE value 1-10: its descriptor + number button, else the number inside its group. */
export function chooseRpe(container: HTMLElement, value: number): HTMLElement {
  try {
    const element = rpeButton(container, value);

    fireEvent.click(element);
    return element;
  } catch (primary) {
    const scope = fieldsetByLegend(container, /rpe|how hard|effort/i) ?? container;
    const named = interactiveElements(scope).find((element) => {
      const name = labelOf(element);

      return name === String(value) || new RegExp(`^${String(value)}(\\D|$)`).test(name);
    });

    if (named !== undefined) {
      fireEvent.click(named);
      return named;
    }

    throw primary;
  }
}

/** The controls the energy-before scale offers (1-5). */
export function energyOptions(container: HTMLElement): HTMLElement[] {
  const scope = fieldsetByLegend(container, /energy/i);

  return scope === null ? [] : interactiveElements(scope);
}

/** Pick one energy-before value 1-5, by its number or by its position 1..5. */
export function chooseEnergy(container: HTMLElement, value: 1 | 2 | 3 | 4 | 5): HTMLElement {
  const scope = fieldsetByLegend(container, /energy/i);

  if (scope === null) {
    throw new Error(
      'no energy-before group (a fieldset legend or aria label naming energy); controls: ' +
        JSON.stringify(controlLabels(container)),
    );
  }

  const choices = interactiveElements(scope);
  const named = choices.find((element) => {
    const name = labelOf(element);

    return name === String(value) || new RegExp(`^${String(value)}(\\D|$)`).test(name);
  });
  const target = named ?? choices[value - 1];

  if (target === undefined) {
    throw new Error(
      `no energy-before control for value ${String(value)}; controls: ` +
        JSON.stringify(controlLabels(scope)),
    );
  }

  fireEvent.click(target);
  return target;
}

/** One strength challenge chip, by its shared `REVIEW_TRANSLATION_EN.strengthChallenges` label. */
export function strengthChallengeControl(
  container: HTMLElement,
  challenge: StrengthChallengeId,
): HTMLElement {
  const label = REVIEW_TRANSLATION_EN.strengthChallenges[challenge];
  const pool = interactiveElements(container);
  const exact = pool.find((element) => labelOf(element).toLowerCase() === label.toLowerCase());

  if (exact !== undefined) {
    return exact;
  }

  const loose = pool.find((element) =>
    new RegExp(`\\b${escapeRegExp(label)}\\b`, 'i').test(labelOf(element)),
  );

  if (loose !== undefined) {
    return loose;
  }

  throw new Error(
    `no challenge chip for ${challenge} ("${label}"); controls: ${JSON.stringify(controlLabels(container))}`,
  );
}

/** Tap one strength challenge chip (its pressed state is announced with `aria-pressed`). */
export function toggleChallengeChip(
  container: HTMLElement,
  challenge: StrengthChallengeId,
): HTMLElement {
  const element = strengthChallengeControl(container, challenge);

  fireEvent.click(element);
  return element;
}

/** Choose the pain-block label (`No pain` / `Slight niggle` / `Pain`) by its shared label. */
export function choosePainLabel(
  container: HTMLElement,
  label: 'none' | 'niggle' | 'pain',
): HTMLElement {
  const text = REVIEW_TRANSLATION_EN.painLabels[label];
  const scope =
    fieldsetByLegend(
      container,
      new RegExp(escapeRegExp(REVIEW_UI_EN.painBlock.labelLegend), 'i'),
    ) ?? container;

  return chooseOption(scope, text);
}

/** The per-entry `Area` selects of the open pain entries, in order (one per entry). */
export function painAreaSelects(container: HTMLElement): HTMLSelectElement[] {
  return [...container.querySelectorAll<HTMLSelectElement>('select')].filter(
    (select) => fieldLabel(select).toLowerCase() === REVIEW_UI_EN.painBlock.area.toLowerCase(),
  );
}

/** The `Add another pain entry` control of the shared pain block. */
export function addPainEntry(container: HTMLElement): HTMLElement {
  const add = controlsNamed(
    container,
    new RegExp(escapeRegExp(REVIEW_UI_EN.painBlock.addEntry), 'i'),
  )[0];

  if (add === undefined) {
    throw new Error(
      `no "${REVIEW_UI_EN.painBlock.addEntry}" control; controls: ` +
        JSON.stringify(controlLabels(container)),
    );
  }

  fireEvent.click(add);
  return add;
}

function selectWithLabel(container: HTMLElement, label: string): HTMLSelectElement | null {
  return (
    [...container.querySelectorAll<HTMLSelectElement>('select')].find(
      (select) => fieldLabel(select).toLowerCase() === label.toLowerCase(),
    ) ?? null
  );
}

/** The severity slider of one pain entry (its own label, never the joint-discomfort one). */
function painSeverityInput(container: HTMLElement): HTMLInputElement {
  const inputs = [...container.querySelectorAll<HTMLInputElement>('input')].filter(
    (input) => input.type === 'range' || input.type === 'number',
  );
  const exact = inputs.find(
    (input) => fieldLabel(input).toLowerCase() === REVIEW_UI_EN.painBlock.severity.toLowerCase(),
  );
  const chosen =
    exact ??
    inputs.find(
      (input) => /severity/i.test(fieldLabel(input)) && !/joint/i.test(fieldLabel(input)),
    );

  if (chosen === undefined) {
    throw new Error(
      `no pain severity field; inputs: ${JSON.stringify(inputs.map((input) => fieldLabel(input)))}`,
    );
  }

  return chosen;
}

/** Fill the required fields of the open pain entry: area, side, severity and effect. */
export function fillPainEntry(
  container: HTMLElement,
  values: {
    readonly area: BodyArea;
    readonly side: PainSide;
    readonly severity: number;
    readonly effect: PainEffect;
  },
): void {
  const area = selectWithLabel(container, REVIEW_UI_EN.painBlock.area);

  if (area === null) {
    throw new Error(
      `no "${REVIEW_UI_EN.painBlock.area}" select; selects: ${JSON.stringify(
        [...container.querySelectorAll('select')].map((select) => fieldLabel(select)),
      )}`,
    );
  }

  fireEvent.change(area, { target: { value: values.area } });
  chooseOption(container, REVIEW_TRANSLATION_EN.painSides[values.side]);
  fireEvent.change(painSeverityInput(container), { target: { value: String(values.severity) } });

  const effect = selectWithLabel(container, REVIEW_UI_EN.painBlock.effect);

  if (effect === null) {
    throw new Error(
      `no "${REVIEW_UI_EN.painBlock.effect}" select; selects: ${JSON.stringify(
        [...container.querySelectorAll('select')].map((select) => fieldLabel(select)),
      )}`,
    );
  }

  fireEvent.change(effect, { target: { value: values.effect } });
}

/** The note textarea (labelled from `REVIEW_UI_EN.note.label`). */
export function noteField(container: HTMLElement): HTMLTextAreaElement {
  const areas = [...container.querySelectorAll<HTMLTextAreaElement>('textarea')];
  const labelled = areas.find(
    (area) => fieldLabel(area).toLowerCase() === REVIEW_UI_EN.note.label.toLowerCase(),
  );
  const chosen = labelled ?? areas[0];

  if (chosen === undefined) {
    throw new Error(`no note textarea; controls: ${JSON.stringify(controlLabels(container))}`);
  }

  return chosen;
}

/** Type into the note field (one input event, exactly what a user does). */
export function typeNote(container: HTMLElement, text: string): void {
  fireEvent.change(noteField(container), { target: { value: text } });
}

/** One set of after-session answers, as a save test would give them. */
export interface AfterAnswers {
  readonly strengthFeel?: 1 | 2 | 3 | 4 | 5;
  readonly rpe?: number;
  readonly energyBefore?: 1 | 2 | 3 | 4 | 5;
  readonly challenges?: readonly StrengthChallengeId[];
  readonly painLabel?: 'none' | 'niggle' | 'pain';
  readonly pain?: {
    readonly area: BodyArea;
    readonly side: PainSide;
    readonly severity: number;
    readonly effect: PainEffect;
  };
  readonly note?: string;
}

/** Answer the after-session block on a rendered screen (each answer a real interaction). */
export function answerAfterSession(container: HTMLElement, answers: AfterAnswers): void {
  if (answers.strengthFeel !== undefined) {
    chooseStrengthFeel(container, answers.strengthFeel);
  }

  if (answers.rpe !== undefined) {
    chooseRpe(container, answers.rpe);
  }

  if (answers.energyBefore !== undefined) {
    chooseEnergy(container, answers.energyBefore);
  }

  for (const challenge of answers.challenges ?? []) {
    toggleChallengeChip(container, challenge);
  }

  if (answers.painLabel !== undefined) {
    choosePainLabel(container, answers.painLabel);

    if (answers.pain !== undefined) {
      fillPainEntry(container, answers.pain);
    }
  }

  if (answers.note !== undefined) {
    typeNote(container, answers.note);
  }
}

/* -------------------------------------------------------------------------- */
/* Filling the F03 session log (the payload F04 composes with its block)      */
/* -------------------------------------------------------------------------- */

/** The template exercises the session screen renders (template A by default). */
export function templateExerciseSpecs(): readonly {
  readonly name: string;
  readonly plannedSets: number;
}[] {
  return TEMPLATE_A;
}

/** Confirm the first set of one exercise of the screen (2 interactions). */
export async function completeFirstSet(
  container: HTMLElement,
  name: string,
  weightKg = 40,
): Promise<void> {
  setValue(weightInput(exerciseCard(container, name), 1), String(weightKg));
  fireEvent.click(confirmToggle(exerciseCard(container, name), 1));
  await waitFor(() => {
    expect(isPressed(confirmToggle(exerciseCard(container, name), 1))).toBe(true);
  });
}

/** Log and confirm every set of every template-A exercise (the full session happy path). */
export async function completeAllSets(container: HTMLElement, weightKg = 40): Promise<void> {
  for (const spec of TEMPLATE_A) {
    for (let setNo = 1; setNo <= spec.plannedSets; setNo += 1) {
      setValue(weightInput(exerciseCard(container, spec.name), setNo), String(weightKg));
      fireEvent.click(confirmToggle(exerciseCard(container, spec.name), setNo));
      await waitFor(() => {
        if (!isPressed(confirmToggle(exerciseCard(container, spec.name), setNo))) {
          throw new Error(
            `set ${String(setNo)} of ${spec.name} was not confirmed; text: ` +
              JSON.stringify(visibleText(container)),
          );
        }
      });
    }
  }
}

/** Tap the screen's Save control, failing with the control list when there is none. */
export function clickSave(container: HTMLElement): void {
  const save = saveControl(container);

  if (save === null) {
    throw new Error(
      `the screen offers no Save control; controls: ${JSON.stringify(controlLabels(container))}`,
    );
  }

  fireEvent.click(save);
}

/* -------------------------------------------------------------------------- */
/* The follow-up card (REQ-F04-4)                                             */
/* -------------------------------------------------------------------------- */

/** The card copy the feature card fixes: "How do your legs feel today?". */
export const FOLLOW_UP_QUESTION_PATTERN = /how do your legs feel today\?/i;

/** The follow-up question as it sits in the web chrome file; throws when it is missing. */
export function followUpQuestionCopy(): string {
  const found = flattenStrings(REVIEW_UI_EN).filter((value) =>
    FOLLOW_UP_QUESTION_PATTERN.test(value),
  );

  if (found.length === 0) {
    throw new Error(
      'REVIEW_UI_EN must carry the follow-up card copy "How do your legs feel today?" ' +
        '(card §Allowed Files, REQ-F04-4); values: ' +
        JSON.stringify(flattenStrings(REVIEW_UI_EN)),
    );
  }

  return found[0] as string;
}

export interface FollowUpRenderOptions {
  readonly onSaved?: () => void | Promise<void>;
}

/** Render the next-morning follow-up card through the injected services seam. */
export function renderFollowUpCard(
  services: ReviewServices,
  options: FollowUpRenderOptions = {},
): RenderResult {
  return renderInSeam(
    services,
    createElement(FollowUpCard, { services, onSaved: options.onSaved }),
  );
}

/** Wait until the follow-up question is on screen (the card has read the store). */
export async function waitForFollowUpCard(container: HTMLElement): Promise<void> {
  await waitFor(() => {
    if (!FOLLOW_UP_QUESTION_PATTERN.test(visibleText(container))) {
      throw new Error(
        `the follow-up card never rendered its question; text: ${JSON.stringify(
          visibleText(container),
        )}`,
      );
    }
  });
}

/** One leg-soreness option control (0-3), by its shared `REVIEW_TRANSLATION_EN.legSoreness` word. */
export function sorenessControl(container: HTMLElement, value: 0 | 1 | 2 | 3): HTMLElement {
  const word = REVIEW_TRANSLATION_EN.legSoreness[String(value) as '0' | '1' | '2' | '3'];

  if (word === undefined) {
    throw new Error(
      `REVIEW_TRANSLATION_EN.legSoreness has no word for ${String(value)}; keys: ` +
        JSON.stringify(Object.keys(REVIEW_TRANSLATION_EN.legSoreness)),
    );
  }

  const pool = interactiveElements(container);
  const byWord = pool.filter((element) => {
    const name = labelOf(element);

    return (
      new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i').test(name) ||
      (name !== '' && name.toLowerCase() === word.toLowerCase())
    );
  });
  const precise = byWord.find((element) => {
    const name = labelOf(element);

    return (
      name.toLowerCase() === word.toLowerCase() ||
      nameHasNumber(name, value) ||
      name.toLowerCase() === `${String(value)} ${word}`.toLowerCase()
    );
  });

  if (precise !== undefined) {
    return precise;
  }

  const scope = fieldsetByLegend(container, /soreness|legs/i);

  if (scope !== null) {
    const choice = interactiveElements(scope)[value];

    if (choice !== undefined) {
      return choice;
    }
  }

  if (byWord.length > 0) {
    return byWord[0] as HTMLElement;
  }

  throw new Error(
    `no leg-soreness control for ${String(value)} ("${word}"); controls: ` +
      JSON.stringify(controlLabels(container)),
  );
}

/** Pick one leg-soreness value 0-3 (its word is the shared label, never colour-only). */
export function chooseSoreness(container: HTMLElement, value: 0 | 1 | 2 | 3): HTMLElement {
  const element = sorenessControl(container, value);

  fireEvent.click(element);
  return element;
}

/** One optional area chip, by its shared `REVIEW_TRANSLATION_EN.nextDayAreas` label. */
export function areaChipControl(container: HTMLElement, area: NextDayArea): HTMLElement {
  const label = REVIEW_TRANSLATION_EN.nextDayAreas[area];

  if (label === undefined) {
    throw new Error(
      `REVIEW_TRANSLATION_EN.nextDayAreas has no label for ${area}; keys: ` +
        JSON.stringify(Object.keys(REVIEW_TRANSLATION_EN.nextDayAreas)),
    );
  }

  const pool = interactiveElements(container);
  const exact = pool.find((element) => labelOf(element).toLowerCase() === label.toLowerCase());

  if (exact !== undefined) {
    return exact;
  }

  const loose = pool.find((element) =>
    new RegExp(`\\b${escapeRegExp(label)}\\b`, 'i').test(labelOf(element)),
  );

  if (loose !== undefined) {
    return loose;
  }

  throw new Error(
    `no area chip for ${area} ("${label}"); controls: ${JSON.stringify(controlLabels(container))}`,
  );
}

/** Tap one optional area chip. */
export function chooseAreaChip(container: HTMLElement, area: NextDayArea): HTMLElement {
  const element = areaChipControl(container, area);

  fireEvent.click(element);
  return element;
}

/** The follow-up card's Save control (its visible label is the chrome "Save"). */
export function followUpSaveControl(container: HTMLElement): HTMLElement {
  const exact = controlsNamed(container, /^save$/i)[0];
  const loose = controlsNamed(container, /^save\b/i)[0] ?? controlsNamed(container, /\bsave\b/i)[0];
  const chosen = exact ?? loose;

  if (chosen === undefined) {
    throw new Error(
      `the follow-up card offers no Save control (REQ-F04-4); controls: ` +
        JSON.stringify(controlLabels(container)),
    );
  }

  return chosen;
}

/** The dismiss control of the follow-up card (it writes nothing). */
export function followUpDismissControl(container: HTMLElement): HTMLElement {
  const matches = controlsNamed(
    container,
    /dismiss|not now|maybe later|later|close|skip|no thanks|hide/i,
  );

  if (matches.length === 0) {
    throw new Error(
      `the follow-up card offers no dismiss control (REQ-F04-4); controls: ` +
        JSON.stringify(controlLabels(container)),
    );
  }

  return matches[0] as HTMLElement;
}

/* -------------------------------------------------------------------------- */
/* ExerciseHistory and ExerciseChart (REQ-F04-5, REQ-F04-6)                   */
/* -------------------------------------------------------------------------- */

/** Render `<ExerciseHistory reviews exerciseId />` inside the seam (it may read no store). */
export function renderHistory(
  services: ReviewServices,
  reviews: readonly unknown[],
  exerciseId: string,
): RenderResult {
  return renderInSeam(services, createElement(ExerciseHistory, { reviews, exerciseId }));
}

/** Render `<ExerciseChart sessions exerciseId />` inside the seam (it may read no store). */
export function renderChart(
  services: ReviewServices,
  sessions: readonly unknown[],
  exerciseId: string,
): RenderResult {
  return renderInSeam(services, createElement(ExerciseChart, { sessions, exerciseId }));
}

/** The "no history yet" state the card requires for a first-ever exercise (REQ-F04-5). */
export const EMPTY_HISTORY_PATTERN =
  /no history|no previous|history yet|first time|no attempts|nothing yet/i;

/** The chrome value that states "no history yet"; throws when REVIEW_UI_EN has none. */
export function emptyHistoryCopy(): string {
  const found = flattenStrings(REVIEW_UI_EN).filter((value) => EMPTY_HISTORY_PATTERN.test(value));

  if (found.length === 0) {
    throw new Error(
      'REVIEW_UI_EN must carry a "no history yet" state for the per-exercise history ' +
        '(REQ-F04-5); values: ' +
        JSON.stringify(flattenStrings(REVIEW_UI_EN)),
    );
  }

  return found[0] as string;
}

export interface SvgFacts {
  /** The chart's inline `<svg>`, or `null` when nothing was plotted. */
  readonly svg: SVGSVGElement | null;
  /** Shape marks inside the `<svg>` (circles, rects, lines, polylines, polygons, paths). */
  readonly markCount: number;
  /** Every x coordinate the marks expose (`cx`, `x`, `x1`, polyline/polygon point x). */
  readonly xs: readonly number[];
  /** The accessible text summary: `<title>`/`<desc>`, an aria label or a hidden table. */
  readonly summary: string;
  /** Whether an accessible summary exists and carries text. */
  readonly hasAccessibleSummary: boolean;
}

/**
 * What a chart rendered: its inline `<svg>`, its plotted marks, the x coordinates and the
 * accessible text summary (REQ-F04-6: `<title>`/`<desc>` or a visually-hidden table).
 */
export function svgFacts(container: HTMLElement): SvgFacts {
  const svg = container.querySelector<SVGSVGElement>('svg');
  const summaryParts: string[] = [];
  let hasAccessibleSummary = false;

  if (svg !== null) {
    for (const element of [...svg.querySelectorAll('title, desc')]) {
      const text = normaliseText(element.textContent ?? '');

      if (text !== '') {
        summaryParts.push(text);
        hasAccessibleSummary = true;
      }
    }

    const ariaLabel = normaliseText(svg.getAttribute('aria-label') ?? '');

    if (ariaLabel !== '') {
      summaryParts.push(ariaLabel);
      hasAccessibleSummary = true;
    }
  }

  for (const element of [
    ...container.querySelectorAll(
      'table, [role="table"], [class*="sr-only"], [class*="visually-hidden"], [hidden]',
    ),
  ]) {
    const text = normaliseText(element.textContent ?? '');

    if (text !== '') {
      summaryParts.push(text);
      hasAccessibleSummary = true;
    }
  }

  const shapes =
    svg === null
      ? []
      : [...svg.querySelectorAll('circle, ellipse, rect, line, polyline, polygon, path')];
  const xs: number[] = [];
  const push = (raw: string | null): void => {
    if (raw === null || raw.trim() === '') {
      return;
    }

    const value = Number(raw);

    if (Number.isFinite(value)) {
      xs.push(value);
    }
  };

  if (svg !== null) {
    for (const element of [...svg.querySelectorAll('circle')]) {
      push(element.getAttribute('cx'));
    }

    for (const element of [...svg.querySelectorAll('rect')]) {
      push(element.getAttribute('x'));
    }

    for (const element of [...svg.querySelectorAll('line')]) {
      push(element.getAttribute('x1'));
    }

    for (const element of [...svg.querySelectorAll('polyline, polygon')]) {
      const points = (element.getAttribute('points') ?? '').trim().split(/\s+/).filter(Boolean);

      for (const pair of points) {
        const [x] = pair.split(',');
        push(x ?? null);
      }
    }
  }

  return {
    svg,
    markCount: shapes.length,
    xs,
    summary: summaryParts.join(' '),
    hasAccessibleSummary,
  };
}

/* -------------------------------------------------------------------------- */
/* Async settling and the saved-write readers                                 */
/* -------------------------------------------------------------------------- */

/** Let the pending microtasks (the injected store's promises) settle once. */
export async function flushAsync(): Promise<void> {
  // A macrotask tick: every microtask the injected store queued has drained and React has
  // committed the state it produced, so "still renders nothing" is a real observation.
  await new Promise<void>((resolve) => {
    setTimeout(resolve, 10);
  });
}

/** Wait until a strength review has been written through the store. */
export async function waitForSavedReview(harness: F04Harness): Promise<void> {
  await waitFor(() => {
    if (harness.savedReviews.length === 0) {
      throw new Error(
        'no StrengthReview was written; ' + `drafts written: ${String(harness.savedDrafts.length)}`,
      );
    }
  });
}

/** Wait until a next-morning follow-up has been written through the store. */
export async function waitForSavedFollowUp(harness: F04Harness): Promise<void> {
  await waitFor(() => {
    if (harness.savedFollowUps.length === 0) {
      throw new Error('no NextDayFollowUp was written; calls: ' + JSON.stringify(harness.calls));
    }
  });
}

/** Every strength challenge id the block may offer (REQ-F04-1, shared enum). */
export const STRENGTH_CHALLENGES: readonly StrengthChallengeId[] = [...STRENGTH_CHALLENGE_IDS];

/** Every pain label id the shared block may offer (Review §2.2). */
export const PAIN_LABEL_IDS: readonly string[] = [...PAIN_LABELS];
