/**
 * F02 jsdom driver helpers: render the real route tree, find labelled controls
 * without depending on one component's internal DOM, and drive the six wizard
 * steps through the user-visible controls.
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '../../../apps/web/src/App';
import type { AppServices } from '../../../apps/web/src/app/services';
import {
  APPENDIX_A_GOAL,
  APPENDIX_A_PROFILE,
  TIME_ZONE,
  formatTimeInput,
  type FitnessProfileInput,
  type GoalInput,
  type TestServices,
} from './f02-fixtures';

export type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

export function renderAppAt(path: string, services: AppServices): ReturnType<typeof render> {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes services={services} />
    </MemoryRouter>,
  );
}

export function mainEl(): HTMLElement {
  return screen.getByRole('main');
}

export function mainText(): string {
  return mainEl().textContent ?? '';
}

export function currentPathText(): string {
  return window.location.pathname;
}

function clean(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

/** Best-effort accessible name from label, aria-label, aria-labelledby, placeholder or name. */
export function accessibleLabel(element: Element): string {
  const labels = (element as HTMLInputElement).labels;
  const labelText =
    labels !== undefined && labels !== null
      ? Array.from(labels)
          .map((label) => label.textContent ?? '')
          .join(' ')
      : '';
  const labelledBy = element.getAttribute('aria-labelledby');
  const labelledByText =
    labelledBy === null
      ? ''
      : labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ');
  return clean(
    [
      labelText,
      element.getAttribute('aria-label'),
      labelledByText,
      element.getAttribute('placeholder'),
      element.getAttribute('name'),
      element.getAttribute('title'),
    ]
      .filter((part) => part !== null && part !== '')
      .join(' '),
  );
}

export function allControls(root: ParentNode = mainEl()): FormControl[] {
  return Array.from(root.querySelectorAll<FormControl>('input, select, textarea')).filter(
    (control) => {
      if (control.getAttribute('type') === 'hidden') return false;
      if (control.getAttribute('aria-hidden') === 'true') return false;
      return true;
    },
  );
}

export function matchingControls(
  labelRegex: RegExp,
  options: {
    root?: ParentNode;
    tag?: string;
    type?: string;
    index?: number;
  } = {},
): FormControl[] {
  const matches = allControls(options.root).filter((control) => {
    if (options.tag !== undefined && control.tagName.toLowerCase() !== options.tag) {
      return false;
    }
    if (options.type !== undefined && control.getAttribute('type') !== options.type) {
      return false;
    }
    return labelRegex.test(accessibleLabel(control));
  });
  return matches;
}

export function queryControl(
  labelRegex: RegExp,
  options: {
    root?: ParentNode;
    tag?: string;
    type?: string;
    index?: number;
  } = {},
): FormControl | null {
  const matches = matchingControls(labelRegex, options);
  if (matches.length === 0) return null;
  return matches[options.index ?? 0] ?? null;
}

export function hasControl(labelRegex: RegExp, root: ParentNode = mainEl()): boolean {
  return queryControl(labelRegex, { root }) !== null;
}

export function findControl(
  labelRegex: RegExp,
  options: {
    root?: ParentNode;
    tag?: string;
    type?: string;
    index?: number;
  } = {},
): FormControl {
  const matches = matchingControls(labelRegex, options);
  const wanted = options.index ?? 0;
  const control = matches[wanted];
  if (control === undefined) {
    const available = allControls(options.root)
      .map((item) => `${item.tagName.toLowerCase()}[${accessibleLabel(item)}]`)
      .join(', ');
    throw new Error(
      `No form control matching ${labelRegex} (index ${wanted}). Available controls: ${available || '(none)'}`,
    );
  }
  return control;
}

export function controlValue(labelRegex: RegExp, options: { index?: number } = {}): string {
  if (options.index === undefined) {
    const duration = durationControls(labelRegex);
    if (duration !== null) {
      const [hours, minutes, seconds] = duration.map((control) =>
        (control as HTMLInputElement).value.trim(),
      );
      if ((hours ?? '') === '' && (minutes ?? '') === '' && (seconds ?? '') === '') {
        return '';
      }
      return `${(hours ?? '').padStart(2, '0')}:${(minutes ?? '').padStart(2, '0')}:${(
        seconds ?? ''
      ).padStart(2, '0')}`;
    }
  }

  const control = findControl(labelRegex, options);
  if (control instanceof HTMLSelectElement) {
    return control.value;
  }
  return control.value;
}

function buttonName(button: HTMLButtonElement): string {
  return clean(button.getAttribute('aria-label') ?? button.textContent);
}

export function queryButton(
  nameRegex: RegExp,
  root: ParentNode = mainEl(),
): HTMLButtonElement | null {
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
  return buttons.find((button) => nameRegex.test(buttonName(button))) ?? null;
}

export function findButton(nameRegex: RegExp, root: ParentNode = mainEl()): HTMLButtonElement {
  const button = queryButton(nameRegex, root);
  if (button === null) {
    const names = Array.from(root.querySelectorAll<HTMLButtonElement>('button'))
      .map((item) => buttonName(item))
      .join(' | ');
    throw new Error(`No button matching ${nameRegex}. Buttons: ${names || '(none)'}`);
  }
  return button;
}

export function alertTexts(root: ParentNode = mainEl()): string[] {
  return Array.from(root.querySelectorAll('[role="alert"]'))
    .map((element) => clean(element.textContent))
    .filter((text) => text.length > 0);
}

export async function waitForAlert(): Promise<string> {
  let text = '';
  await waitFor(() => {
    const alerts = alertTexts();
    if (alerts.length === 0) throw new Error('expected a role="alert" message');
    text = alerts.join(' ');
  });
  return text;
}

function findGroup(nameRegex: RegExp): HTMLElement | null {
  const groups = Array.from(
    mainEl().querySelectorAll<HTMLElement>('fieldset, [role="group"], [role="radiogroup"]'),
  );
  for (const group of groups) {
    const labelledBy = group.getAttribute('aria-labelledby');
    const labelledByText =
      labelledBy === null
        ? ''
        : labelledBy
            .split(/\s+/)
            .map((id) => document.getElementById(id)?.textContent ?? '')
            .join(' ');
    const name = clean(
      [group.getAttribute('aria-label'), labelledByText, group.querySelector('legend')?.textContent]
        .filter((part) => part !== null && part !== '')
        .join(' '),
    );
    if (nameRegex.test(name)) return group;
  }
  return null;
}

function optionFor(select: HTMLSelectElement, optionRegex: RegExp): HTMLOptionElement | null {
  return (
    Array.from(select.options).find(
      (option) => optionRegex.test(clean(option.textContent)) || optionRegex.test(option.value),
    ) ?? null
  );
}

function selectOption(select: HTMLSelectElement, optionRegex: RegExp, label: string): void {
  const option = optionFor(select, optionRegex);
  if (option === null) {
    const options = Array.from(select.options)
      .map((item) => `${clean(item.textContent)} [${item.value}]`)
      .join(' | ');
    throw new Error(`No option matching ${optionRegex} for ${label}. Options: ${options}`);
  }
  fireEvent.change(select, { target: { value: option.value } });
}

function setValue(control: FormControl, value: string): void {
  fireEvent.change(control, { target: { value } });
}

function checkCheckbox(box: HTMLInputElement, checked = true): void {
  if (box.checked !== checked) fireEvent.click(box);
}

function distanceOptionRegex(meters: number): RegExp {
  if (meters === 42_195) return /^(?!.*half).*?(?:marathon|42[.,]?195|42195)/i;
  if (meters === 21_097.5) return /half|21[.,]?0975|21097[.,]?5/i;
  if (meters === 10_000) return /10\s*k|10[.,]?0+\s*km|10000/i;
  if (meters === 5_000) return /5\s*k|5[.,]?0+\s*km|5000/i;
  return /custom/i;
}

function isKilometreLabel(label: string): boolean {
  // An explicit metre unit means metres; otherwise the app's distance fields
  // are kilometre-first (km is also the safer default for a bare "Distance").
  return !/\b(?:meters?|metres?)\b|\(\s*m\s*\)/i.test(label);
}

function setDistanceValue(control: FormControl, meters: number): void {
  const label = accessibleLabel(control);
  const value = isKilometreLabel(label) ? meters / 1000 : meters;
  setValue(control, String(value));
}

/** Choose a target distance preset (or fill the custom numeric field). */
export function fillTargetDistance(meters: number): void {
  const group = findGroup(/target distance|race distance|goal distance/i);
  if (group !== null) {
    const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const match = radios.find((radio) => distanceOptionRegex(meters).test(accessibleLabel(radio)));
    if (match !== undefined) {
      fireEvent.click(match);
      return;
    }
  }

  const select = queryControl(/target distance|race distance|goal distance/i, {
    tag: 'select',
  });
  if (select !== null && select instanceof HTMLSelectElement) {
    const option = optionFor(select, distanceOptionRegex(meters));
    if (option !== null) {
      fireEvent.change(select, { target: { value: option.value } });
      return;
    }
    const custom = optionFor(select, /custom/i);
    if (custom !== null) {
      fireEvent.change(select, { target: { value: custom.value } });
      const customInput = queryControl(/custom.*(?:distance|meters?)|distance.*(?:meters?)/i);
      if (customInput !== null) {
        setDistanceValue(customInput, meters);
        return;
      }
    }
  }

  const radios = allControls().filter(
    (control) => control instanceof HTMLInputElement && control.type === 'radio',
  ) as HTMLInputElement[];
  const radio = radios.find((item) => distanceOptionRegex(meters).test(accessibleLabel(item)));
  if (radio !== undefined) {
    fireEvent.click(radio);
    return;
  }

  const numeric = findControl(/target distance|race distance|distance/i);
  setDistanceValue(numeric, meters);
}

function durationControls(labelRegex: RegExp): FormControl[] | null {
  const controls = matchingControls(labelRegex).filter(
    (control) => !(control instanceof HTMLSelectElement),
  );
  const grouped = new Map<string, { hours?: FormControl; minutes?: FormControl; seconds?: FormControl }>();

  for (const control of controls) {
    const match = /^(.*?)\b(hours?|minutes?|seconds?)\b/i.exec(accessibleLabel(control).trim());
    if (match === null) continue;
    const base = (match[1] ?? '').trim().toLowerCase();
    const part = (match[2] ?? '').toLowerCase();
    const bucket = grouped.get(base) ?? {};
    if (part.startsWith('h')) bucket.hours = control;
    else if (part.startsWith('m')) bucket.minutes = control;
    else bucket.seconds = control;
    grouped.set(base, bucket);
  }

  for (const bucket of grouped.values()) {
    if (bucket.hours !== undefined && bucket.minutes !== undefined && bucket.seconds !== undefined) {
      return [bucket.hours, bucket.minutes, bucket.seconds];
    }
  }

  return null;
}

export function fillTime(labelRegex: RegExp, seconds: number): void {
  const duration = durationControls(labelRegex);

  if (duration !== null) {
    const [hours = '00', minutes = '00', secs = '00'] = formatTimeInput(seconds).split(':');
    setValue(duration[0] ?? findControl(labelRegex), hours);
    setValue(duration[1] ?? findControl(labelRegex), minutes);
    setValue(duration[2] ?? findControl(labelRegex), secs);
    return;
  }

  const control = findControl(labelRegex);
  if (control instanceof HTMLSelectElement) {
    throw new Error(`Expected a time input for ${labelRegex}, found a select`);
  }
  setValue(control, formatTimeInput(seconds));
}

export function fillDate(labelRegex: RegExp, date: string): void {
  const control = findControl(labelRegex);
  if (control instanceof HTMLSelectElement) {
    throw new Error(`Expected a date input for ${labelRegex}, found a select`);
  }
  setValue(control, date);
}

export function fillText(labelRegex: RegExp, value: string, index = 0): void {
  const control = findControl(labelRegex, { index });
  if (control instanceof HTMLSelectElement) {
    selectOption(control, new RegExp(value, 'i'), String(labelRegex));
    return;
  }
  setValue(control, value);
}

/** Select an option from a select or radio group (e.g. injury history = none). */
export function chooseOption(labelRegex: RegExp, optionRegex: RegExp): void {
  const group = findGroup(labelRegex);
  if (group !== null) {
    const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
    const match = radios.find((radio) => optionRegex.test(accessibleLabel(radio)));
    if (match !== undefined) {
      fireEvent.click(match);
      return;
    }
  }

  const select = queryControl(labelRegex, { tag: 'select' });
  if (select !== null && select instanceof HTMLSelectElement) {
    selectOption(select, optionRegex, String(labelRegex));
    return;
  }

  const radio = allControls().find(
    (control) =>
      control instanceof HTMLInputElement &&
      control.type === 'radio' &&
      optionRegex.test(accessibleLabel(control)),
  ) as HTMLInputElement | undefined;
  if (radio !== undefined) {
    fireEvent.click(radio);
    return;
  }

  const control = findControl(labelRegex);
  if (control instanceof HTMLSelectElement) {
    selectOption(control, optionRegex, String(labelRegex));
    return;
  }
  throw new Error(`Could not choose ${optionRegex} for ${labelRegex}`);
}

function dayRegex(day: string): RegExp {
  const names: Record<string, string> = {
    mon: 'mon(?:day)?',
    tue: 'tue(?:sday)?',
    wed: 'wed(?:nesday)?',
    thu: 'thu(?:rsday)?',
    fri: 'fri(?:day)?',
    sat: 'sat(?:urday)?',
    sun: 'sun(?:day)?',
  };
  return new RegExp(`\\b${names[day] ?? day}\\b`, 'i');
}

/** Find one weekday checkbox in the run-days or strength-days fieldset. */
export function queryWeekdayCheckbox(
  kind: 'run' | 'strength',
  day: string,
): HTMLInputElement | null {
  const kindGroupRegex =
    kind === 'run'
      ? /run(?:ning)?\s*days?|run availability|days you can run/i
      : /strength\s*days?|strength availability|days.*strength/i;
  const scope: ParentNode | null = findGroup(kindGroupRegex);
  const allBoxes = () =>
    Array.from(mainEl().querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));

  if (scope !== null) {
    const boxes = Array.from(scope.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    const match = boxes.find((box) => dayRegex(day).test(accessibleLabel(box)));
    if (match !== undefined) return match;
  }

  const kindRegex = kind === 'run' ? /run/i : /strength/i;
  const candidates = allBoxes().filter((box) => dayRegex(day).test(accessibleLabel(box)));
  const match = candidates.find((box) =>
    kindRegex.test(`${box.id} ${box.name} ${accessibleLabel(box)}`),
  );
  if (match !== undefined) return match;
  if (candidates.length === 1 && scope === null) return candidates[0] ?? null;
  return null;
}

/** Toggle one weekday checkbox in the run-days or strength-days fieldset. */
export function setWeekday(
  kind: 'run' | 'strength',
  day: string,
  selected = true,
): HTMLInputElement {
  const match = queryWeekdayCheckbox(kind, day);
  if (match === null) {
    const allBoxes = Array.from(
      mainEl().querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    );
    throw new Error(
      `No ${kind} weekday checkbox for ${day}. Boxes: ${allBoxes
        .map((box) => `${box.id}/${box.name}[${accessibleLabel(box)}]`)
        .join(', ')}`,
    );
  }
  checkCheckbox(match, selected);
  return match;
}

function setExperience(months: number): void {
  const years = queryControl(/\byears?\b/i);
  const month = queryControl(/\bmonths?\b/i);
  if (years !== null && month !== null) {
    setValue(years, String(Math.floor(months / 12)));
    setValue(month, String(months % 12));
    return;
  }
  if (month !== null) {
    setValue(month, String(months));
    return;
  }
  const experience = findControl(/experience/i);
  setValue(experience, String(months));
}

export interface FillStepOptions {
  goal?: GoalInput;
  profile?: FitnessProfileInput;
}

export function fillGoalStep(goal: GoalInput = APPENDIX_A_GOAL): void {
  fillTargetDistance(goal.distance_m);
  fillTime(/target time|goal time|finish time/i, goal.time_s);
  fillDate(/race date/i, goal.raceDate);
  if (goal.bGoalTimeS !== undefined) {
    fillTime(/b[ -]?goal/i, goal.bGoalTimeS);
  }
}

export function fillProfileStep(
  profile: FitnessProfileInput = APPENDIX_A_PROFILE,
  optional: { restingHr?: number; maxHr?: number; age?: number } = {},
): void {
  if (!hasControl(/result.*distance|race.*distance|distance/i)) {
    const add = queryButton(/add.*result/i);
    if (add !== null) fireEvent.click(add);
  }

  const result = profile.results[0];
  if (result !== undefined) {
    const distance = findControl(/result.*distance|race.*distance|distance/i);
    setDistanceValue(distance, result.distance_m);
    fillTime(/result.*time|race.*time|\btime\b/i, result.time_s);
    fillDate(/result.*date|race.*date|\bdate\b/i, result.date);
    const allOut = Array.from(
      mainEl().querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
    ).find((box) => /all[ -]?out/i.test(accessibleLabel(box)));
    if (allOut === undefined) throw new Error('No all-out checkbox found on step 2');
    checkCheckbox(allOut, result.allOut);
  }

  fillText(/longest.*run/i, String(profile.longestRecentRunKm));
  fillText(
    /average weekly|avg.*weekly|weekly.*(?:distance|km|volume)/i,
    String(profile.avgWeeklyKm4w),
  );
  setExperience(profile.experienceMonths);
  chooseOption(/injur/i, new RegExp(profile.injuryHistory, 'i'));

  if (optional.restingHr !== undefined)
    fillText(/resting.*(?:hr|heart)/i, String(optional.restingHr));
  if (optional.maxHr !== undefined) fillText(/max.*(?:hr|heart)/i, String(optional.maxHr));
  if (optional.age !== undefined) fillText(/\bage\b/i, String(optional.age));
}

export function fillAvailabilityStep(
  runDays: readonly string[] = APPENDIX_A_PROFILE.runDays,
  strengthDays: readonly string[] = APPENDIX_A_PROFILE.strengthDays,
): void {
  for (const day of runDays) setWeekday('run', day, true);
  for (const day of strengthDays) setWeekday('strength', day, true);
}

const STEP_CHECKS: Record<number, () => boolean> = {
  1: () => hasControl(/target time|goal time|target distance/i),
  2: () => hasControl(/longest.*run/i),
  3: () =>
    findGroup(/run(?:ning)?\s*days?|run availability|days you can run/i) !== null ||
    Array.from(mainEl().querySelectorAll<HTMLInputElement>('input[type="checkbox"]')).some((box) =>
      dayRegex('sat').test(accessibleLabel(box)),
    ),
  4: () => /current\s*vdot|goal\s*vdot|b[ -]?goal/i.test(mainText()),
  5: () =>
    mainEl().querySelector('input[type="file"]') !== null ||
    /upload|built[ -]?in/i.test(mainText()),
  6: () => queryButton(/save plan/i) !== null || hasControl(/start date/i),
};

export async function waitForStep(step: number): Promise<void> {
  await waitFor(() => {
    if (!STEP_CHECKS[step]?.()) {
      throw new Error(
        `Step ${step} content did not appear; main text: ${mainText().slice(0, 300)}`,
      );
    }
  });
}

export async function waitForMainText(pattern: RegExp | string): Promise<void> {
  await waitFor(() => {
    const text = mainText();
    const matched = typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);
    if (!matched) throw new Error(`Main text did not match ${String(pattern)}`);
  });
}

export async function goNext(services: TestServices, nextStep: number): Promise<void> {
  const next = findButton(/^\s*(?:next|continue)\b/i);
  fireEvent.click(next);
  await waitForStep(nextStep);
  services.advanceMs(1000);
}

export async function goBack(services: TestServices, previousStep: number): Promise<void> {
  const back = findButton(/^\s*back\b/i, document.body);
  fireEvent.click(back);
  await waitForStep(previousStep);
  services.advanceMs(1000);
}

export function hasBuiltinPreview(): boolean {
  const text = mainText();
  return (
    /Marathon, 2 runs per week/i.test(text) && /\bbase\b/i.test(text) && /\btaper\b/i.test(text)
  );
}

export async function chooseBuiltinTemplate(): Promise<void> {
  if (hasBuiltinPreview()) return;

  const select = queryControl(/template/i, { tag: 'select' });
  if (select !== null && select instanceof HTMLSelectElement) {
    const option = optionFor(select, /marathon|built[ -]?in/i);
    if (option !== null) {
      fireEvent.change(select, { target: { value: option.value } });
    }
  } else {
    const radios = allControls().filter(
      (control) => control instanceof HTMLInputElement && control.type === 'radio',
    ) as HTMLInputElement[];
    const builtInRadio = radios.find((radio) =>
      /built[ -]?in|marathon/i.test(accessibleLabel(radio)),
    );
    if (builtInRadio !== undefined) {
      fireEvent.click(builtInRadio);
      const innerSelect = queryControl(/marathon|built[ -]?in|template/i, { tag: 'select' });
      if (innerSelect !== null && innerSelect instanceof HTMLSelectElement) {
        const option = optionFor(innerSelect, /marathon|built[ -]?in/i);
        if (option !== null) fireEvent.change(innerSelect, { target: { value: option.value } });
      }
    } else {
      const button = queryButton(/built[ -]?in|use.*template|marathon.*template/i);
      if (button !== null) fireEvent.click(button);
    }
  }

  await waitFor(() => {
    if (!hasBuiltinPreview()) {
      throw new Error('Built-in template preview did not appear');
    }
  });
}

export function fileInput(): HTMLInputElement {
  const input = mainEl().querySelector<HTMLInputElement>('input[type="file"]');
  if (input === null) throw new Error('No file input on the current screen');
  return input;
}

export function uploadFile(file: File): void {
  fireEvent.change(fileInput(), { target: { files: [file] } });
}

export function maybeRefreshPlanPreview(): void {
  const button = queryButton(/preview plan|update preview|regenerate/i);
  if (button !== null) fireEvent.click(button);
}

/** Drive steps 1..targetStep from a freshly rendered `/onboarding`. */
export async function advanceToStep(
  targetStep: 1 | 2 | 3 | 4 | 5 | 6,
  services: TestServices,
  options: FillStepOptions & {
    optionalHr?: { restingHr?: number; maxHr?: number; age?: number };
  } = {},
): Promise<void> {
  const goal = options.goal ?? APPENDIX_A_GOAL;
  const profile = options.profile ?? APPENDIX_A_PROFILE;

  fillGoalStep(goal);
  if (targetStep === 1) return;
  await goNext(services, 2);

  fillProfileStep(profile, options.optionalHr ?? {});
  if (targetStep === 2) return;
  await goNext(services, 3);

  fillAvailabilityStep(profile.runDays, profile.strengthDays);
  if (targetStep === 3) return;
  await goNext(services, 4);

  if (targetStep === 4) return;
  await goNext(services, 5);

  if (targetStep === 5) return;
  await chooseBuiltinTemplate();
  await goNext(services, 6);
}

export function optionalTimeZone(): string {
  return TIME_ZONE;
}
