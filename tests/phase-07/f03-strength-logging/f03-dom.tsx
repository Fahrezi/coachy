/**
 * F03 — jsdom harness for the 7C strength session logging acceptance suites.
 *
 * Only test tooling lives here: contract resolution, render helpers, control
 * finders, the interaction counter DR-85 substitutes for scripted seconds, and
 * re-exports of the F01/F02 structural checks (tap targets, 375 px, tripwires) so
 * every suite of the phase measures the same way. Every assertion lives in the
 * `*.acceptance.test.ts(x)` files.
 *
 * Sources, never the implementation: the F03 card
 * (`F03-strength-logging.md`: REQ-F03-1..10, AC-F03-1..11), DR-84 (`?strength=`
 * renders the session inside `/reviews`, no new route), DR-85 (interaction count,
 * not wall clock), DR-86 (services injected; drafts in the F01 store) and DR-87
 * (`REVIEW_TRANSLATION_EN` for every option label, `REVIEW_UI_EN` for chrome).
 *
 * Finders are deliberately name-tolerant: every option label is looked up in the
 * translation files (the card's single source) or in `STRENGTH_TEMPLATES`, and a
 * control is resolved by its accessible name, so a screen may use a `<button>`, a
 * radio group, a chip or a `<select>` without this suite pinning a widget the card
 * does not fix. A miss fails with the full list of control names, so a wording
 * mismatch is a one-line diagnosis rather than a silent pass.
 */
import { fireEvent, waitFor, type RenderResult } from '@testing-library/react';
import { createElement, type ComponentType } from 'react';

import {
  REVIEW_TRANSLATION_EN,
  strengthSkipReasonSchema,
  type BodyArea,
  type StrengthTemplate,
} from '@coach/shared';

import * as exerciseCardModule from '../../../apps/web/src/reviews/strength/ExerciseCard';
import * as screenModule from '../../../apps/web/src/reviews/strength/StrengthSessionScreen';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import type { ReviewDraft } from '../../../apps/web/src/reviews/draft';

import { exercisesIn, lastDraft, requireExport, type F03Harness } from './f03-fixtures';
import {
  accessibleName,
  appConsoleCalls,
  chooseOption,
  control,
  controlName,
  controlsNamed,
  createInteractionCounter,
  exactName,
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
  saveButton,
  tappableCount,
  tappableViolations,
  textSegments,
  allTranslationStrings,
  uiStrings,
  visibleText,
} from '../f02-run-review/f02-dom';

export {
  accessibleName,
  allTranslationStrings,
  appConsoleCalls,
  chooseOption,
  control,
  controlName,
  controlsNamed,
  createInteractionCounter,
  exactName,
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
  renderReviewsPage,
  saveButton,
  tappableCount,
  tappableViolations,
  textSegments,
  uiStrings,
  visibleText,
};

/* -------------------------------------------------------------------------- */
/* Components under test (card §Scope In)                                     */
/* -------------------------------------------------------------------------- */

type ScreenComponent = ComponentType<Record<string, unknown>>;

/** The strength session screen (`reviews/strength/StrengthSessionScreen.tsx`). */
export const StrengthSessionScreen: ScreenComponent = requireExport<ScreenComponent>(
  screenModule,
  ['StrengthSessionScreen'],
  'apps/web/src/reviews/strength/StrengthSessionScreen.tsx',
  /Screen$/,
);

/** One exercise card (`reviews/strength/ExerciseCard.tsx`). */
export const ExerciseCard: ScreenComponent = requireExport<ScreenComponent>(
  exerciseCardModule,
  ['ExerciseCard'],
  'apps/web/src/reviews/strength/ExerciseCard.tsx',
  /Card$/,
);

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

export interface F03RenderOptions {
  /** The route the screen is mounted at (`/reviews`, DR-84). */
  readonly url?: string;
  readonly onSaved?: () => void | Promise<void>;
}

/**
 * Render the strength session screen for one session.
 *
 * The props follow the F02 screen's contract (`session`, `services`, optional
 * `onSaved`): the card fixes the module and the behaviour, and the seam of DR-86
 * hands the store, the clock and the zone in — the screen never builds one.
 */
export function renderStrengthScreen(
  services: ReviewServices,
  session: unknown,
  options: F03RenderOptions = {},
): RenderResult {
  return renderInSeam(
    services,
    createElement(StrengthSessionScreen, {
      session,
      services,
      onSaved: options.onSaved,
    }),
    options.url ?? '/reviews',
  );
}

/** Wait until the screen has read its data and rendered at least one control. */
export async function waitForStrengthScreen(container: HTMLElement): Promise<void> {
  await waitFor(() => {
    if (interactiveElements(container).length === 0) {
      throw new Error(
        `the strength screen never rendered a control; text: ${JSON.stringify(visibleText(container))}`,
      );
    }
  });
}

/** Wait until `pattern` is in the rendered text, with the text in the failure message. */
export async function waitForText(container: HTMLElement, pattern: RegExp): Promise<void> {
  await waitFor(() => {
    if (!pattern.test(visibleText(container))) {
      throw new Error(
        `expected ${String(pattern)} in the rendered text, got ${JSON.stringify(
          visibleText(container),
        )}`,
      );
    }
  });
}

/** Wait for a draft write that satisfies `predicate` (autosave is asynchronous). */
export async function waitForDraft(
  harness: F03Harness,
  predicate: (draft: ReviewDraft) => boolean,
): Promise<ReviewDraft> {
  await waitFor(() => {
    const draft = lastDraft(harness);

    if (draft === null || !predicate(draft)) {
      throw new Error(
        `no draft matched; drafts written: ${JSON.stringify(harness.savedDrafts, null, 2)}`,
      );
    }
  });

  return lastDraft(harness) as ReviewDraft;
}

/** Wait for a strength review write (a save that stages instead writes none). */
export async function waitForSavedReview(harness: F03Harness): Promise<void> {
  await waitFor(() => {
    if (harness.savedReviews.length === 0) {
      throw new Error(
        'the screen wrote no StrengthReview; ' +
          `drafts written: ${String(harness.savedDrafts.length)}`,
      );
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Draft readers                                                              */
/* -------------------------------------------------------------------------- */

/** The form of a draft row. */
export function draftForm(draft: ReviewDraft | null): Record<string, unknown> {
  return (draft?.form ?? {}) as Record<string, unknown>;
}

/** The exercises a draft row carries. */
export function draftExercises(draft: ReviewDraft | null): readonly Record<string, unknown>[] {
  return exercisesIn(draftForm(draft).exercises);
}

/** One exercise of a draft row, by `exerciseId`. */
export function draftExercise(
  draft: ReviewDraft | null,
  exerciseId: string,
): Record<string, unknown> | null {
  return draftExercises(draft).find((exercise) => exercise.exerciseId === exerciseId) ?? null;
}

/* -------------------------------------------------------------------------- */
/* Accessible names and text                                                  */
/* -------------------------------------------------------------------------- */

/** A control's accessible name, whitespace-collapsed. */
export function nameOf(element: Element): string {
  return normaliseText(accessibleName(element));
}

/** Escape one literal string for a RegExp (exercise names are data, not a pattern). */
export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The five skip reason ids of Review §3.1, read from the shared schema (never re-typed). */
const SKIP_REASON_IDS: readonly string[] = [...strengthSkipReasonSchema.options];

/* -------------------------------------------------------------------------- */
/* Exercise cards                                                             */
/* -------------------------------------------------------------------------- */

/**
 * The smallest region of the screen that carries `name` (an exercise name of the
 * chosen template) and holds at least one control: one exercise card.
 */
export function exerciseCard(container: HTMLElement, name: string): HTMLElement {
  const card = groupFor(container, new RegExp(escapeRegExp(name), 'i'));

  if (card === null) {
    throw new Error(
      `no exercise card for "${name}" rendered; text: ${JSON.stringify(visibleText(container))}`,
    );
  }

  return card;
}

/* -------------------------------------------------------------------------- */
/* Set rows: confirm toggle, reps and weight fields                           */
/* -------------------------------------------------------------------------- */

const TOGGLE_SELECTOR = [
  '[aria-pressed]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[aria-checked]',
  'input[type="checkbox"]',
].join(', ');

const FORM_LABELS: readonly string[] = Object.values(REVIEW_TRANSLATION_EN.strengthForm).map(
  (value) => value.toLowerCase(),
);

const DIFFICULTY_LABELS: readonly string[] = Object.values(
  REVIEW_TRANSLATION_EN.strengthDifficulty,
).map((value) => value.toLowerCase());

/** A bare effort number chip (`2`, `4 or more`, `3 or more`). */
const EFFORT_NUMBER_NAME = /^(?:[0-4]|[34] or more)$/i;

function isOptionChip(element: HTMLElement): boolean {
  const name = nameOf(element).toLowerCase();

  return (
    FORM_LABELS.includes(name) || DIFFICULTY_LABELS.includes(name) || EFFORT_NUMBER_NAME.test(name)
  );
}

/** A chip that names the `form` or `difficulty` answer (never a 0-4 number chip). */
function isWordOptionChip(element: HTMLElement): boolean {
  const name = nameOf(element).toLowerCase();

  return FORM_LABELS.includes(name) || DIFFICULTY_LABELS.includes(name);
}

/** A toggle whose name says it is a set confirm control (`Confirm set 2`, `Set 2 done`). */
export function isConfirmLike(element: HTMLElement): boolean {
  return (
    element.matches(TOGGLE_SELECTOR) && /\bsets?\b|confirm|done|complete|log/i.test(nameOf(element))
  );
}

/**
 * The confirm toggles of one exercise card, in document order (one per set).
 *
 * A toggle that names its set (`Confirm set 1`) is preferred; a card that names its
 * toggles only by number falls back to the toggles that are not an effort option
 * (the form, difficulty and 0-4/3-or-more chips).
 */
export function setToggles(card: HTMLElement): HTMLElement[] {
  const toggles = [...card.querySelectorAll<HTMLElement>(TOGGLE_SELECTOR)];
  const named = toggles.filter((element) =>
    /\bsets?\b|confirm|done|complete|log/i.test(nameOf(element)),
  );

  if (named.length > 0) {
    return named;
  }

  return toggles.filter((element) => !isOptionChip(element));
}

/** The confirm toggle of set `setNo` (1-based). */
export function confirmToggle(card: HTMLElement, setNo: number): HTMLElement {
  const pool = setToggles(card);
  const exact = pool.filter((element) =>
    new RegExp(`(?:set|#)\\s*${String(setNo)}\\b`, 'i').test(nameOf(element)),
  );

  if (exact.length >= 1) {
    return exact[0] as HTMLElement;
  }

  const numbered = pool.filter((element) => nameHasNumber(nameOf(element), setNo));

  if (numbered.length >= 1) {
    return numbered[0] as HTMLElement;
  }

  if (pool.length >= setNo) {
    return pool[setNo - 1] as HTMLElement;
  }

  throw new Error(
    `no confirm control for set ${String(setNo)}; controls: ` +
      JSON.stringify(interactiveElements(card).map((element) => nameOf(element))),
  );
}

/** The value-taking inputs of a card (checkboxes, radios and sliders are not text fields). */
function valueInputs(card: HTMLElement): HTMLInputElement[] {
  return [...card.querySelectorAll<HTMLInputElement>('input')].filter(
    (input) => !['checkbox', 'radio', 'hidden', 'range', 'submit', 'button'].includes(input.type),
  );
}

/** The per-set weight inputs of one exercise card, in set order. */
export function weightInputs(card: HTMLElement): HTMLInputElement[] {
  const inputs = valueInputs(card);
  const primary = inputs.filter(
    (input) => /weight/i.test(fieldLabel(input)) && !/reserve|extra/i.test(fieldLabel(input)),
  );

  if (primary.length > 0) {
    return primary;
  }

  return inputs.filter((input) => /kg|load/i.test(fieldLabel(input)));
}

/** The per-set reps inputs of one exercise card, in set order. */
export function repsInputs(card: HTMLElement): HTMLInputElement[] {
  return valueInputs(card).filter(
    (input) =>
      /\breps?\b/i.test(fieldLabel(input)) && !/reserve|rir|extra/i.test(fieldLabel(input)),
  );
}

/** The weight input of set `setNo` (1-based). */
export function weightInput(card: HTMLElement, setNo: number): HTMLInputElement {
  const inputs = weightInputs(card);
  const input = inputs[setNo - 1];

  if (input === undefined) {
    throw new Error(
      `no weight input for set ${String(setNo)} (found ${String(inputs.length)}); inputs: ` +
        JSON.stringify(valueInputs(card).map((element) => fieldLabel(element))),
    );
  }

  return input;
}

/** The reps input of set `setNo` (1-based). */
export function repsInput(card: HTMLElement, setNo: number): HTMLInputElement {
  const inputs = repsInputs(card);
  const input = inputs[setNo - 1];

  if (input === undefined) {
    throw new Error(
      `no reps input for set ${String(setNo)} (found ${String(inputs.length)}); inputs: ` +
        JSON.stringify(valueInputs(card).map((element) => fieldLabel(element))),
    );
  }

  return input;
}

/** Type a value into a field (a controlled input's change event). */
export function setValue(input: HTMLInputElement, value: string): void {
  fireEvent.change(input, { target: { value } });
}

/** Add a set to an exercise card (the control that names adding one). */
export function addSetControl(card: HTMLElement): HTMLElement {
  const named = controlsNamed(card, /add (a )?set|new set|\+ ?set|\badd\b/i);
  const withSet = named.filter((element) => /set/i.test(nameOf(element)));
  const pool = withSet.length > 0 ? withSet : named;

  if (pool.length === 0) {
    throw new Error(
      `no add-set control; controls: ${JSON.stringify(
        interactiveElements(card).map((element) => nameOf(element)),
      )}`,
    );
  }

  return pool[0] as HTMLElement;
}

/** Remove a set: the control labelled for set `setNo`, else the `setNo`-th remove control. */
export function removeSetControl(card: HTMLElement, setNo: number): HTMLElement {
  const removers = interactiveElements(card).filter((element) =>
    /remove|delete/i.test(nameOf(element)),
  );
  const named = removers.filter((element) => /\bsets?\b|#/i.test(nameOf(element)));
  const pool = named.length > 0 ? named : removers;

  if (pool.length === 0) {
    throw new Error(
      `no remove control; controls: ${JSON.stringify(
        interactiveElements(card).map((element) => nameOf(element)),
      )}`,
    );
  }

  const numbered = pool.filter((element) => nameHasNumber(nameOf(element), setNo));

  if (numbered.length >= 1) {
    return numbered[0] as HTMLElement;
  }

  const byNumber = pool.filter((element) =>
    new RegExp(`(?:set|#)\\s*${String(setNo)}\\b`, 'i').test(nameOf(element)),
  );

  if (byNumber.length >= 1) {
    return byNumber[0] as HTMLElement;
  }

  const positional = pool[setNo - 1] ?? pool[0];

  if (positional === undefined) {
    throw new Error(
      `no remove control for set ${String(setNo)}; controls: ` +
        JSON.stringify(interactiveElements(card).map((element) => nameOf(element))),
    );
  }

  return positional as HTMLElement;
}

/* -------------------------------------------------------------------------- */
/* Skip                                                                       */
/* -------------------------------------------------------------------------- */

/** The control that opens the skip reasons (never the "un-skip" one). */
export function skipControl(card: HTMLElement): HTMLElement {
  const matches = interactiveElements(card).filter(
    (element) => /skip/i.test(nameOf(element)) && !/^un-?skip/i.test(nameOf(element)),
  );

  if (matches.length === 0) {
    throw new Error(
      `no skip control; controls: ${JSON.stringify(
        interactiveElements(card).map((element) => nameOf(element)),
      )}`,
    );
  }

  return matches[0] as HTMLElement;
}

/**
 * Choose one skip reason from whatever widget the card offers: a `<select>` whose
 * option values are the skip reason ids is chosen by value (exact); a chip group is
 * clicked on its first option (the caller then reads the stored reason).
 *
 * Returns the reason id chosen when it is known, else `null`.
 */
export function chooseSkipReason(card: HTMLElement): string | null {
  for (const select of [...card.querySelectorAll<HTMLSelectElement>('select')]) {
    const values = [...select.options].map((option) => option.value);
    const reason = SKIP_REASON_IDS.find((candidate) => values.includes(candidate));

    if (reason !== undefined) {
      fireEvent.change(select, { target: { value: reason } });
      return reason;
    }
  }

  const chips = [
    ...card.querySelectorAll<HTMLElement>(
      'button, [role="button"], [role="radio"], [aria-pressed], [aria-checked], input[type="radio"]',
    ),
  ].filter(
    (element) =>
      !/skip|save|cancel|close|remove/i.test(nameOf(element)) &&
      !isConfirmLike(element) &&
      !isOptionChip(element),
  );

  if (chips.length === 0) {
    throw new Error(
      `no skip reason offered; controls: ${JSON.stringify(
        interactiveElements(card).map((element) => nameOf(element)),
      )}`,
    );
  }

  fireEvent.click(chips[0] as HTMLElement);
  return null;
}

/** Un-skip: the explicit un-skip control, else the skip toggle / the select's empty option. */
export function unskipControl(card: HTMLElement): void {
  const explicit = interactiveElements(card).find((element) =>
    /un-?skip|resume|undo|restore|not skipped|change reason/i.test(nameOf(element)),
  );

  if (explicit !== undefined) {
    fireEvent.click(explicit);
    return;
  }

  for (const select of [...card.querySelectorAll<HTMLSelectElement>('select')]) {
    const options = [...select.options];
    const values = options.map((option) => option.value);

    if (SKIP_REASON_IDS.some((reason) => values.includes(reason))) {
      const none = options.find((option) => !SKIP_REASON_IDS.includes(option.value));

      if (none !== undefined) {
        fireEvent.change(select, { target: { value: none.value } });
        return;
      }
    }
  }

  fireEvent.click(skipControl(card));
}

/* -------------------------------------------------------------------------- */
/* The per-exercise effort block                                              */
/* -------------------------------------------------------------------------- */

const EFFORT_NAME =
  /reserve|rir|extra|clean|breaking|easier|expected|harder|discomfort|joint|severity|\barea\b|form|difficulty/i;

/** The controls of the effort block (reps in reserve, extra sets, form, difficulty, joint). */
export function effortControls(card: HTMLElement): HTMLElement[] {
  return interactiveElements(card).filter(
    (element) => EFFORT_NAME.test(nameOf(element)) || EFFORT_NUMBER_NAME.test(nameOf(element)),
  );
}

/** The effort controls currently disabled — the AC-F03-6 state before any set is done. */
export function disabledEffortControls(card: HTMLElement): HTMLElement[] {
  return effortControls(card).filter((element) => isDisabled(element));
}

/**
 * Tap one value of a labelled scale (reps in reserve 0-4, extra sets 0-3, joint
 * severity 0-10): a labelled `<select>`/slider/number field is set directly, a chip
 * group is tapped on the chip that names the value and is not a set confirm toggle.
 */
export function chooseEffortAnswer(card: HTMLElement, keyword: RegExp, value: number): HTMLElement {
  const fields = [...card.querySelectorAll<HTMLElement>('input, select, textarea')].filter(
    (field) => keyword.test(fieldLabel(field)),
  );

  for (const field of fields) {
    if (field.tagName === 'SELECT') {
      fireEvent.change(field, { target: { value: String(value) } });
      return field;
    }

    const input = field as HTMLInputElement;

    if (['range', 'number', 'text'].includes(input.type)) {
      fireEvent.change(input, { target: { value: String(value) } });
      return field;
    }
  }

  const scope = groupFor(card, keyword) ?? card;
  const chips = [
    ...scope.querySelectorAll<HTMLElement>(
      'button, [role="button"], [role="radio"], [aria-pressed], [aria-checked]',
    ),
  ].filter((element) => !isConfirmLike(element) && !isWordOptionChip(element));

  const byValue = chips.filter((element) =>
    new RegExp(`^${String(value)}(\\D|$)`).test(nameOf(element)),
  );

  if (byValue.length >= 1) {
    fireEvent.click(byValue[0] as HTMLElement);
    return byValue[0] as HTMLElement;
  }

  const numbered = chips.filter((element) => nameHasNumber(nameOf(element), value));

  if (numbered.length >= 1) {
    fireEvent.click(numbered[0] as HTMLElement);
    return numbered[0] as HTMLElement;
  }

  throw new Error(
    `no control for ${String(keyword)} value ${String(value)}; controls: ` +
      JSON.stringify(interactiveElements(scope).map((element) => nameOf(element))),
  );
}

/** The reps-in-reserve answer `value` (0-4) of one exercise card. */
export function chooseRepsInReserve(card: HTMLElement, value: number): HTMLElement {
  return chooseEffortAnswer(card, /reserve|rir/i, value);
}

/** The extra-sets-possible answer `value` (0-3) of one exercise card. */
export function chooseExtraSets(card: HTMLElement, value: number): HTMLElement {
  return chooseEffortAnswer(card, /extra/i, value);
}

/** The form answer (`clean` / `ok` / `breaking_down`), by its shared label. */
export function chooseFormAnswer(
  card: HTMLElement,
  value: keyof typeof REVIEW_TRANSLATION_EN.strengthForm,
): HTMLElement {
  return chooseOption(card, REVIEW_TRANSLATION_EN.strengthForm[value]);
}

/** The difficulty answer (`easier` / `as_expected` / `harder`), by its shared label. */
export function chooseDifficultyAnswer(
  card: HTMLElement,
  value: keyof typeof REVIEW_TRANSLATION_EN.strengthDifficulty,
): HTMLElement {
  return chooseOption(card, REVIEW_TRANSLATION_EN.strengthDifficulty[value]);
}

/** The joint-discomfort area, by its shared `BODY_AREAS` label. */
export function chooseJointArea(card: HTMLElement, area: BodyArea): HTMLElement {
  return chooseOption(card, REVIEW_TRANSLATION_EN.bodyAreas[area]);
}

/** The joint-discomfort severity (0-10). */
export function chooseJointSeverity(card: HTMLElement, severity: number): HTMLElement {
  return chooseEffortAnswer(card, /joint|discomfort|severity/i, severity);
}

/* -------------------------------------------------------------------------- */
/* Template picker (REQ-F03-2)                                                */
/* -------------------------------------------------------------------------- */

const TEMPLATE_LETTER = /(?:^|[^A-Za-z])([ABC])(?:[^A-Za-z]|$)/;

function letterOf(text: string, extra = ''): StrengthTemplate | null {
  for (const candidate of [extra, text]) {
    const match = TEMPLATE_LETTER.exec(candidate);

    if (match !== null) {
      return match[1] as StrengthTemplate;
    }
  }

  return null;
}

export interface TemplateChoice {
  readonly letter: StrengthTemplate;
  readonly label: string;
  pick(): void;
}

/**
 * The choices the visible A/B/C picker offers: a `<select>` with one option per
 * template, or three controls each naming a letter. Resolved by the letter each
 * choice names, so the wording around it is not pinned.
 */
export function templateChoices(container: HTMLElement): TemplateChoice[] {
  for (const select of [...container.querySelectorAll<HTMLSelectElement>('select')]) {
    const choices: TemplateChoice[] = [];

    for (const option of [...select.options]) {
      const label = normaliseText(option.textContent ?? '');
      const letter = letterOf(label, option.value);

      if (letter !== null) {
        choices.push({
          letter,
          label,
          pick: (): void => {
            fireEvent.change(select, { target: { value: option.value } });
          },
        });
      }
    }

    if (new Set(choices.map((choice) => choice.letter)).size >= 3) {
      return firstPerLetter(choices);
    }
  }

  const candidates = [
    ...container.querySelectorAll<HTMLElement>(
      'button, [role="button"], [role="radio"], [aria-pressed], [aria-checked], input[type="radio"]',
    ),
  ];
  const choices: TemplateChoice[] = [];

  for (const candidate of candidates) {
    const label = nameOf(candidate) || normaliseText((candidate as HTMLInputElement).value ?? '');
    const letter = letterOf(label);

    if (letter !== null) {
      choices.push({
        letter,
        label,
        pick: (): void => {
          fireEvent.click(candidate);
        },
      });
    }
  }

  return firstPerLetter(choices);
}

function firstPerLetter(choices: readonly TemplateChoice[]): TemplateChoice[] {
  const seen = new Set<StrengthTemplate>();

  return choices.filter((choice) => {
    if (seen.has(choice.letter)) {
      return false;
    }

    seen.add(choice.letter);
    return true;
  });
}

/* -------------------------------------------------------------------------- */
/* Small conveniences                                                         */
/* -------------------------------------------------------------------------- */

/** The Save control of the screen, or `null` when the screen offers none. */
export function saveControl(container: HTMLElement): HTMLElement | null {
  return controlsNamed(container, /^save$/i)[0] ?? null;
}

/** Every alert/status/live line currently rendered. */
export function liveMessages(container: HTMLElement): string[] {
  return [...container.querySelectorAll('[role="alert"], [role="status"], [aria-live]')]
    .map((element) => visibleText(element as HTMLElement))
    .filter((text) => text !== '');
}
