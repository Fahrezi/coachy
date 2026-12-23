/**
 * F02 — jsdom harness for the 7B run review acceptance suites.
 *
 * Only test tooling lives here: contract resolution, render helpers, control
 * finders, the interaction counter DR-85 substitutes for scripted seconds, and
 * re-exports of the F01 structural checks (tap targets, 375 px, tripwires) so the
 * two suites measure the same way. Every assertion lives in the
 * `*.acceptance.test.tsx` files.
 *
 * Sources, never the implementation: the feature card
 * (`F02-run-review.md`: REQ-F02-1..10, AC-F02-1..12), DR-84 (the flow renders
 * inside `/reviews`, selected by `?review=`, no new route), DR-85 (interaction
 * count, not wall clock), DR-86 (services injected; drafts in the F01 store) and
 * DR-87 (labels from `REVIEW_TRANSLATION_EN`, chrome from `REVIEW_UI_EN`).
 *
 * Finders are deliberately name-tolerant: every option label is looked up in the
 * translation files (the card's single source), and a control is resolved by its
 * accessible name, so a screen may use a `<button>`, a radio group or a chip
 * without the suite pinning a tag that neither the card nor the spec fixes.
 */
import { fireEvent, render, waitFor, type RenderResult } from '@testing-library/react';
import { createElement, useState, type ComponentType, type ReactElement } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';

import { REVIEW_TRANSLATION_EN } from '@coach/shared';

import reviewsPageModule from '../../../apps/web/src/routes/ReviewsPage';
import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';
import * as noteFieldModule from '../../../apps/web/src/reviews/components/NoteField';
import * as painBlockModule from '../../../apps/web/src/reviews/components/PainBlock';
import * as scaleRowModule from '../../../apps/web/src/reviews/components/ScaleRow';
import * as chipGroupModule from '../../../apps/web/src/reviews/components/ChipGroup';
import * as runReviewDetailsModule from '../../../apps/web/src/reviews/run/RunReviewDetails';
import * as runReviewScreenModule from '../../../apps/web/src/reviews/run/RunReviewScreen';

import { flattenStrings, requireExport, type RunReviewFormLike } from './f02-fixtures';
import {
  ReviewServicesProvider,
  accessibleName,
  appConsoleCalls,
  fixedWidthViolations,
  installTripwires,
  normaliseText,
  tapTargetHeightPx,
  tapTargets,
  textSegments,
  visibleText,
} from '../f01-review-data-seam/f01-dom';

export {
  ReviewServicesProvider,
  accessibleName,
  appConsoleCalls,
  fixedWidthViolations,
  installTripwires,
  normaliseText,
  tapTargetHeightPx,
  tapTargets,
  textSegments,
  visibleText,
};

/* -------------------------------------------------------------------------- */
/* Components under test (card §Interface Contract)                          */
/* -------------------------------------------------------------------------- */

/** A component under test: the card fixes the module and the props, not the export style. */
type ScreenComponent = ComponentType<Record<string, unknown>>;

export const RunReviewScreen: ScreenComponent = requireExport<ScreenComponent>(
  runReviewScreenModule,
  ['RunReviewScreen'],
  'apps/web/src/reviews/run/RunReviewScreen.tsx',
  /Screen$/,
);

export const RunReviewDetails: ScreenComponent = requireExport<ScreenComponent>(
  runReviewDetailsModule,
  ['RunReviewDetails'],
  'apps/web/src/reviews/run/RunReviewDetails.tsx',
  /Details$/,
);

export const ChipGroup: ScreenComponent = requireExport<ScreenComponent>(
  chipGroupModule,
  ['ChipGroup'],
  'apps/web/src/reviews/components/ChipGroup.tsx',
  /^ChipGroup$/,
);

export const ScaleRow: ScreenComponent = requireExport<ScreenComponent>(
  scaleRowModule,
  ['ScaleRow'],
  'apps/web/src/reviews/components/ScaleRow.tsx',
  /^ScaleRow$/,
);

export const PainBlock: ScreenComponent = requireExport<ScreenComponent>(
  painBlockModule,
  ['PainBlock'],
  'apps/web/src/reviews/components/PainBlock.tsx',
  /^PainBlock$/,
);

export const NoteField: ScreenComponent = requireExport<ScreenComponent>(
  noteFieldModule,
  ['NoteField'],
  'apps/web/src/reviews/components/NoteField.tsx',
  /^NoteField$/,
);

/** The `/reviews` page (the composition root of the flow, DR-84). */
export const ReviewsPage: ScreenComponent = reviewsPageModule as unknown as ScreenComponent;

/* -------------------------------------------------------------------------- */
/* Global hygiene                                                            */
/* -------------------------------------------------------------------------- */

// Every suite that imports this harness starts with a clean DOM and clean globals,
// so one test can never inherit another's rendered tree or stubbed network.
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/* Rendering                                                                 */
/* -------------------------------------------------------------------------- */

export interface RenderOptions {
  /** The route the flow is mounted at (`/reviews?review=<id>`, DR-84). */
  readonly url?: string;
  readonly onSaved?: (review: unknown) => void;
}

/** Render any element inside the services seam and a router at the review route. */
export function renderInSeam(
  services: ReviewServices,
  ui: ReactElement,
  url = '/reviews',
): RenderResult {
  return render(
    createElement(
      MemoryRouter,
      { initialEntries: [url] },
      createElement(ReviewServicesProvider, { value: services }, ui),
    ),
  );
}

/** Render the run review screen for one session (card: `<RunReviewScreen session services />`). */
export function renderScreen(
  services: ReviewServices,
  session: unknown,
  options: RenderOptions = {},
): RenderResult {
  return renderInSeam(
    services,
    createElement(RunReviewScreen, {
      session,
      services,
      onSaved: options.onSaved,
    }),
    options.url ?? '/reviews',
  );
}

/** Render the `/reviews` page at `url` with injected services (REQ-F02-10). */
export function renderReviewsPage(services: ReviewServices, url = '/reviews'): RenderResult {
  return renderInSeam(services, createElement(ReviewsPage, { services }), url);
}

export interface DetailsProbe {
  readonly result: RenderResult;
  /** The latest form value the details layer reported through `onChange`. */
  latest(): RunReviewFormLike;
  /** Every value passed to `onChange`, in order. */
  readonly updates: RunReviewFormLike[];
}

/**
 * Render the details layer as the controlled component the card describes
 * (`<RunReviewDetails value onChange />`) with a probe that keeps the latest
 * value, so a field's stored value is observable without a save.
 */
export function renderDetails(services: ReviewServices, initial: RunReviewFormLike): DetailsProbe {
  const updates: RunReviewFormLike[] = [];
  let latest: RunReviewFormLike = initial;

  function Probe(): ReactElement {
    const [value, setValue] = useState<RunReviewFormLike>(initial);
    latest = value;

    return createElement(RunReviewDetails, {
      value,
      onChange: (next: RunReviewFormLike) => {
        updates.push(next);
        latest = next;
        setValue(next);
      },
    });
  }

  const result = renderInSeam(services, createElement(Probe));

  return {
    result,
    latest: () => latest,
    updates,
  };
}

/* -------------------------------------------------------------------------- */
/* Interaction counting (DR-85: taps, not scripted seconds)                  */
/* -------------------------------------------------------------------------- */

export interface InteractionCounter {
  /** Every interaction recorded, in order, as `<kind>: <name>`. */
  readonly events: string[];
  total(): number;
  tap(element: Element): void;
  type(element: Element, value: string): void;
  /** Record an interaction that is not a DOM event (a tap that reached the screen). */
  note(label: string): void;
}

/**
 * Count user interactions: one per tap and one per value entry (a select, a
 * slider drag or a typed field is one input event). The quick path is judged on
 * this count, with the number pinned in the test name (DR-85).
 */
export function createInteractionCounter(): InteractionCounter {
  const events: string[] = [];

  return {
    events,
    total: () => events.length,
    tap: (element: Element): void => {
      events.push(`tap: ${normaliseText(accessibleName(element) || element.tagName)}`);
      fireEvent.click(element);
    },
    type: (element: Element, value: string): void => {
      events.push(`type: ${normaliseText(accessibleName(element) || element.tagName)} = ${value}`);
      fireEvent.change(element, { target: { value } });
    },
    note: (label: string): void => {
      events.push(`tap: ${label}`);
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Translation helpers (REQ-F02-9/AC-F02-11: labels from the translation files) */
/* -------------------------------------------------------------------------- */

/** Every string value of `REVIEW_UI_EN` (the web chrome), flattened. */
export function uiStrings(): string[] {
  return flattenStrings(REVIEW_UI_EN);
}

/** Every label of `REVIEW_TRANSLATION_EN` (every option label), flattened. */
export function optionLabels(): string[] {
  return flattenStrings(REVIEW_TRANSLATION_EN);
}

/** Every translated string the shipped UI may render, chrome first. */
export function allTranslationStrings(): string[] {
  return [...uiStrings(), ...optionLabels()];
}

/** The one `REVIEW_UI_EN` value matching `pattern`; throws when the key is missing. */
export function uiString(pattern: RegExp): string {
  const found = uiStrings().filter((value) => pattern.test(value));

  if (found.length === 0) {
    throw new Error(
      `no REVIEW_UI_EN value matches ${String(pattern)}; values: ${JSON.stringify(uiStrings())}`,
    );
  }

  return found[0] as string;
}

/* -------------------------------------------------------------------------- */
/* Control finders                                                           */
/* -------------------------------------------------------------------------- */

/** Every element a user can operate, including role-based controls. */
const INTERACTIVE_SELECTOR = [
  'button',
  'input',
  'select',
  'textarea',
  'a[href]',
  '[role="button"]',
  '[role="radio"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="option"]',
  '[aria-pressed]',
].join(', ');

export function interactiveElements(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR)];
}

/** A control's accessible name, whitespace-collapsed. */
export function controlName(element: Element): string {
  return normaliseText(accessibleName(element));
}

/** Controls whose accessible name matches `pattern`. */
export function controlsNamed(container: HTMLElement, pattern: RegExp | string): HTMLElement[] {
  return interactiveElements(container).filter((element) => {
    const name = controlName(element);

    return typeof pattern === 'string' ? name === pattern : pattern.test(name);
  });
}

/** The single control matching `pattern`, or a diagnostic listing every control. */
export function control(container: HTMLElement, pattern: RegExp | string): HTMLElement {
  const matches = controlsNamed(container, pattern);

  if (matches.length !== 1) {
    throw new Error(
      `expected exactly one control matching ${String(pattern)}, found ${String(matches.length)}; ` +
        `controls: ${JSON.stringify(
          interactiveElements(container).map((element) => controlName(element)),
        )}`,
    );
  }

  return matches[0] as HTMLElement;
}

/** Every link target in the tree, in document order (the pending list, DR-84). */
export function linksIn(container: HTMLElement): string[] {
  return [...container.querySelectorAll('a')].map((anchor) => anchor.getAttribute('href') ?? '');
}

/**
 * Is this option offered at all?
 *
 * A control announced by the label (a chip/button/radio), a `<label>` with that
 * text (a wrapped radio) or an `<option>` of that text (a `<select>`) all count:
 * the card fixes the value and its translated label, not the widget.
 */
export function optionOffered(container: HTMLElement, label: string): boolean {
  if (controlsNamed(container, exactName(label)).length > 0) {
    return true;
  }

  for (const option of [...container.querySelectorAll('option')]) {
    if (normaliseText(option.textContent ?? '') === label) {
      return true;
    }
  }

  for (const element of [...container.querySelectorAll('label')]) {
    if (normaliseText(element.textContent ?? '') === label) {
      return true;
    }
  }

  return false;
}

/**
 * Pick one labelled option, whatever the widget: a named control is clicked, an
 * `<option>` of a `<select>` is selected by its text, and a `<label>`-wrapped radio
 * is clicked through the label (which is what a user does).
 */
export function chooseOption(container: HTMLElement, label: string): HTMLElement {
  const matched = controlsNamed(container, exactName(label));

  if (matched.length === 1) {
    const target = matched[0] as HTMLElement;
    fireEvent.click(target);
    return target;
  }

  for (const select of [...container.querySelectorAll('select')]) {
    const element = select as HTMLSelectElement;
    const option = [...element.options].find(
      (candidate) => normaliseText(candidate.textContent ?? '') === label,
    );

    if (option !== undefined) {
      fireEvent.change(element, { target: { value: option.value } });
      return element;
    }
  }

  const labels = [...container.querySelectorAll('label')].filter(
    (element) => normaliseText(element.textContent ?? '') === label,
  );

  if (labels.length === 1) {
    const target = labels[0] as HTMLElement;
    fireEvent.click(target);
    return target;
  }

  throw new Error(
    `no option "${label}" (controls: ${JSON.stringify(
      interactiveElements(container).map((element) => controlName(element)),
    )})`,
  );
}

/** Does a control's accessible name carry `value` as a whole number? */
export function nameHasNumber(name: string, value: number): boolean {
  return new RegExp(`(^|\\D)${String(value)}(\\D|$)`).test(name);
}

/** An exact-name pattern for one translated label (`Escaped` so "8 km" is not a regex). */
export function exactName(label: string): RegExp {
  return new RegExp(`^${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
}

/** The felt-strength label of one value (Review §2.1; id order is the shared enum). */
const FELT_IDS = ['very_weak', 'weak', 'ok', 'strong', 'very_strong'] as const;

export function feltStrengthLabel(value: 1 | 2 | 3 | 4 | 5): string {
  return REVIEW_TRANSLATION_EN.feltStrength[FELT_IDS[value - 1]];
}

/**
 * The felt-strength face button of one value.
 *
 * The shared label is the primary match (`Very weak` … `Very strong`); a screen
 * that prefixes the number (`3 OK`) is accepted as long as the number matches the
 * same face, so the suite pins the label and not the layout.
 */
export function feltStrengthButton(container: HTMLElement, value: 1 | 2 | 3 | 4 | 5): HTMLElement {
  const label = feltStrengthLabel(value);
  const exact = controlsNamed(container, new RegExp(`^${label}$`, 'i'));

  if (exact.length >= 1) {
    return exact[0] as HTMLElement;
  }

  const prefixed = controlsNamed(container, new RegExp(`\\b${label}$`, 'i')).filter((element) =>
    nameHasNumber(controlName(element), value),
  );

  if (prefixed.length >= 1) {
    return prefixed[0] as HTMLElement;
  }

  throw new Error(
    `no felt-strength control for ${String(value)} (${label}); controls: ` +
      JSON.stringify(interactiveElements(container).map((element) => controlName(element))),
  );
}

/** The RPE descriptor label of one value 1-10 (REVIEW_TRANSLATION_EN, one source). */
export function rpeDescriptorLabel(value: number): string {
  const descriptor = REVIEW_TRANSLATION_EN.rpeDescriptors;

  if (value >= 1 && value <= 2) {
    return descriptor.very_easy;
  }
  if (value <= 4) {
    return descriptor.easy;
  }
  if (value <= 6) {
    return descriptor.moderate;
  }
  if (value <= 8) {
    return descriptor.hard;
  }

  return value === 9 ? descriptor.very_hard : descriptor.maximal;
}

/**
 * The RPE button of one value 1-10: it must show its number **and** its
 * descriptor, so the meaning never depends on the position or a colour (card
 * REQ-F02-1, Review §4 "no color-only").
 */
export function rpeButton(container: HTMLElement, value: number): HTMLElement {
  const descriptor = rpeDescriptorLabel(value);
  const candidates = controlsNamed(container, new RegExp(descriptor, 'i')).filter((element) =>
    nameHasNumber(controlName(element), value),
  );

  if (candidates.length >= 1) {
    return candidates[0] as HTMLElement;
  }

  throw new Error(
    `no RPE control for ${String(value)} (${descriptor}); controls: ` +
      JSON.stringify(interactiveElements(container).map((element) => controlName(element))),
  );
}

/** All RPE controls present, resolved by value (1-10). */
export function rpeButtons(container: HTMLElement): HTMLElement[] {
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((value) => rpeButton(container, value));
}

/** The controls a user **taps to choose**: buttons, links, radios, checkboxes and role controls. */
const TAPPABLE_SELECTOR = [
  'button',
  'a[href]',
  'input[type="radio"]',
  'input[type="checkbox"]',
  '[role="button"]',
  '[role="radio"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="option"]',
  '[aria-pressed]',
].join(', ');

/**
 * Tappable controls smaller than 44 px, measured from their sizing classes.
 *
 * Text inputs and sliders are excluded on purpose: their native box is not a tap
 * choice, and their 44 px height is a styling concern the Phase 9 visual pass
 * (`B-06-11`) measures for real; the choice controls — the ones the owner taps
 * during a 15-second review — are the ones this pin holds.
 */
export function tappableViolations(
  container: HTMLElement,
): { label: string; heightPx: number; className: string | null }[] {
  return [...container.querySelectorAll<HTMLElement>(TAPPABLE_SELECTOR)]
    .map((element) => ({
      label: controlName(element) || element.tagName,
      heightPx: tapTargetHeightPx(element.getAttribute('class')),
      className: element.getAttribute('class'),
    }))
    .filter((target) => target.heightPx < 44);
}

/**
 * Every tap target of the card with the height it offers, including role-based
 * controls that the F01 native-selector helper cannot see.
 */
export function tappableCount(container: HTMLElement): number {
  return container.querySelectorAll(TAPPABLE_SELECTOR).length;
}

/** The Save button (Review §4 quick path; chrome copy from `REVIEW_UI_EN`). */
export function saveButton(container: HTMLElement): HTMLElement {
  return control(container, /^save$/i);
}

/** The "Add details" control (Review §4). */
export function addDetailsButton(container: HTMLElement): HTMLElement {
  return control(container, /add details/i);
}

/** Every challenge chip label, in Review §2.3 order. */
export const CHALLENGE_LABELS: readonly string[] = Object.values(
  REVIEW_TRANSLATION_EN.challenges,
).map((entry) => entry.label);

/**
 * The label a form field exposes: `aria-label`, then `aria-labelledby`, then a
 * wrapping `<label>`, then `label[for]`, then its placeholder/name, then its text.
 * `accessibleName` alone cannot see a `label[for]` association, which is the
 * normal way a slider or a select is labelled.
 */
export function fieldLabel(element: Element): string {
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

  const wrapping = element.closest('label');
  if (wrapping !== null && normaliseText(wrapping.textContent ?? '') !== '') {
    return normaliseText(wrapping.textContent ?? '');
  }

  const id = element.getAttribute('id');
  if (id !== null && id !== '') {
    const document = element.ownerDocument;
    const label = document.querySelector(`label[for=${JSON.stringify(id)}]`);
    if (label !== null && normaliseText(label.textContent ?? '') !== '') {
      return normaliseText(label.textContent ?? '');
    }
  }

  const placeholder = element.getAttribute('placeholder');
  if (placeholder !== null && normaliseText(placeholder) !== '') {
    return normaliseText(placeholder);
  }

  const name = element.getAttribute('name');
  if (name !== null && normaliseText(name) !== '') {
    return normaliseText(name);
  }

  return controlName(element);
}

/** Does the element, its text or any descendant control's label match `pattern`? */
function matchesKeyword(element: HTMLElement, pattern: RegExp): boolean {
  if (pattern.test(normaliseText(element.textContent ?? ''))) {
    return true;
  }

  if (pattern.test(fieldLabel(element))) {
    return true;
  }

  return [
    ...element.querySelectorAll<HTMLElement>(
      '[aria-label], [placeholder], input, select, textarea',
    ),
  ].some((control) => pattern.test(fieldLabel(control)));
}

/**
 * The innermost labelled group of controls: the smallest element whose text or
 * whose controls' labels match `pattern` and that contains at least one
 * interactive element. Used to scope the sleep/soreness/severity sections
 * without pinning a tag or a class.
 */
export function groupFor(container: HTMLElement, pattern: RegExp): HTMLElement | null {
  const candidates = [...container.querySelectorAll<HTMLElement>('*')].filter(
    (element) =>
      matchesKeyword(element, pattern) && element.querySelector(INTERACTIVE_SELECTOR) !== null,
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

/**
 * Choose one value of a labelled scale (sleep 1-5, soreness 0-3, severity 0-10):
 * a `<select>`, a `range` slider, a radio group or a set of buttons are all
 * accepted, because the card fixes the value and the label, not the widget.
 */
export function chooseScaleValue(
  container: HTMLElement,
  keyword: RegExp,
  value: number,
): HTMLElement {
  // 1. A field whose own label names the scale and that can take the value directly.
  const fields = [...container.querySelectorAll<HTMLElement>('input, select, textarea')].filter(
    (field) => keyword.test(fieldLabel(field)),
  );

  for (const field of fields) {
    if (field.tagName === 'SELECT') {
      fireEvent.change(field, { target: { value: String(value) } });
      return field;
    }

    const range = field as HTMLInputElement;
    if (range.type === 'range' && Number(range.max || '10') >= value) {
      fireEvent.change(range, { target: { value: String(value) } });
      return field;
    }

    if (range.type === 'number' || range.type === 'text') {
      fireEvent.change(range, { target: { value: String(value) } });
      return field;
    }
  }

  // 2. A labelled group of buttons/radios, one value each.
  const scope = groupFor(container, keyword) ?? container;
  const candidates = interactiveElements(scope).filter((element) =>
    nameHasNumber(controlName(element) || fieldLabel(element), value),
  );

  if (candidates.length === 0) {
    throw new Error(
      `no control for value ${String(value)} inside ${String(keyword)}; controls: ` +
        JSON.stringify(interactiveElements(scope).map((element) => controlName(element))),
    );
  }

  const target = candidates[0] as HTMLElement;
  fireEvent.click(target);

  return target;
}

/* -------------------------------------------------------------------------- */
/* Selection state                                                           */
/* -------------------------------------------------------------------------- */

/** Is the control disabled (`disabled` attribute or `aria-disabled`)? */
export function isDisabled(element: Element): boolean {
  return (
    (element as HTMLButtonElement).disabled === true ||
    element.getAttribute('aria-disabled') === 'true'
  );
}

/** Is the control announced as selected (`aria-pressed`/`aria-checked`)? */
export function isPressed(element: Element): boolean {
  return (
    element.getAttribute('aria-pressed') === 'true' ||
    element.getAttribute('aria-checked') === 'true' ||
    (element as HTMLInputElement).checked === true
  );
}

/** Every control currently announced as selected. */
export function pressedControls(container: HTMLElement): HTMLElement[] {
  return interactiveElements(container).filter((element) => isPressed(element));
}

/* -------------------------------------------------------------------------- */
/* Async settling                                                            */
/* -------------------------------------------------------------------------- */

/**
 * Wait until the run review screen has read its data and rendered the quick
 * layer (the injected store resolves in a microtask, so the suite waits for the
 * faces rather than for a timeout).
 */
export async function waitForQuickLayer(container: HTMLElement): Promise<void> {
  await waitFor(() => {
    if (controlsNamed(container, new RegExp(feltStrengthLabel(3), 'i')).length === 0) {
      throw new Error(
        `the quick layer never rendered; text: ${JSON.stringify(visibleText(container))}`,
      );
    }
  });
}

/** Wait until `predicate` holds, with the rendered text in the failure message. */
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

/**
 * Make sure the "Add details" layer is open.
 *
 * The card names an "Add details" control; a screen may also render the layer
 * expanded, so the control is clicked only when the details options are not on
 * screen yet.
 */
export async function ensureDetailsOpen(container: HTMLElement): Promise<void> {
  const open = (): boolean =>
    optionOffered(container, REVIEW_TRANSLATION_EN.completionValues.as_planned);

  if (!open()) {
    const add = controlsNamed(container, /add details/i)[0];
    if (add !== undefined) {
      fireEvent.click(add);
    }
  }

  await waitFor(() => {
    if (!open()) {
      throw new Error(
        `the details layer never opened; text: ${JSON.stringify(visibleText(container))}`,
      );
    }
  });
}
