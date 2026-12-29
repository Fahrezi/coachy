/**
 * F04 jsdom driver helpers: render the real route tree, locate controls by their
 * accessible names, click rows/charts/scales without pinning one component's markup,
 * and read the screen the way the user sees it (text, roles, links, tables, figures).
 */
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AppRoutes } from '../../../apps/web/src/App';
import type { AppServices } from '../../../apps/web/src/app/services';

export interface FetchCall {
  readonly url: string;
  readonly init: unknown;
}

export interface FetchDouble {
  readonly mock: (input: unknown, init?: unknown) => Promise<unknown>;
  readonly calls: FetchCall[];
  urls(): readonly string[];
  nonHealthUrls(): readonly string[];
  restore(): void;
}

/** Same-origin `fetch` double: `/api/health` answers, everything else is recorded and rejected. */
export function stubFetch(options: { healthFails?: boolean } = {}): FetchDouble {
  const calls: FetchCall[] = [];

  const mock = async (input: unknown, init?: unknown): Promise<unknown> => {
    const url = typeof input === 'string' ? input : String(input);
    calls.push({ url, init });

    if (url.includes('/api/health') && options.healthFails !== true) {
      return { ok: true, status: 200, json: async () => ({ status: 'ok', service: 'coach-api' }) };
    }

    throw new Error(`network is forbidden in F04: ${url}`);
  };

  const original = globalThis.fetch;
  globalThis.fetch = mock as unknown as typeof fetch;

  return {
    mock,
    calls,
    urls: () => calls.map((call) => call.url),
    nonHealthUrls: () =>
      calls.map((call) => call.url).filter((url) => !url.includes('/api/health')),
    restore() {
      globalThis.fetch = original;
    },
  };
}

export type RenderResult = ReturnType<typeof render>;

export function renderAppAt(path: string, services: AppServices): RenderResult {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes services={services} />
    </MemoryRouter>,
  );
}

export function clean(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function mainEl(): HTMLElement {
  return screen.getByRole('main');
}

export function mainText(): string {
  return clean(mainEl().textContent);
}

export function h1s(): HTMLElement[] {
  return screen.queryAllByRole('heading', { level: 1 });
}

export function buttonName(button: HTMLButtonElement): string {
  return clean(button.getAttribute('aria-label') ?? button.textContent);
}

export function buttonsIn(root: ParentNode = mainEl()): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
}

export function buttonsMatching(
  nameRegex: RegExp,
  root: ParentNode = mainEl(),
): HTMLButtonElement[] {
  return buttonsIn(root).filter((button) => nameRegex.test(buttonName(button)));
}

export function describeButtons(root: ParentNode = mainEl()): string {
  return buttonsIn(root)
    .map((button) => `${buttonName(button)}${button.disabled ? ' [disabled]' : ''}`)
    .join(' | ');
}

export function queryButton(
  nameRegex: RegExp,
  root: ParentNode = mainEl(),
): HTMLButtonElement | null {
  const matches = buttonsMatching(nameRegex, root);
  return matches.find((button) => !button.disabled) ?? matches[0] ?? null;
}

export function findButton(nameRegex: RegExp, root: ParentNode = mainEl()): HTMLButtonElement {
  const matches = buttonsMatching(nameRegex, root);
  const found = matches[0];

  if (found === undefined) {
    throw new Error(
      `No button matching ${nameRegex}. Buttons on screen: ${describeButtons(root) || '(none)'}`,
    );
  }

  return found;
}

export function linkHrefs(root: ParentNode = mainEl()): string[] {
  return Array.from(root.querySelectorAll<HTMLAnchorElement>('a')).map(
    (anchor) => anchor.getAttribute('href') ?? '',
  );
}

export function alertsIn(root: ParentNode = mainEl()): string[] {
  return Array.from(root.querySelectorAll('[role="alert"]'))
    .map((element) => clean(element.textContent))
    .filter((text) => text.length > 0);
}

export function statusTexts(root: ParentNode = mainEl()): string[] {
  return Array.from(root.querySelectorAll('[role="status"]'))
    .map((element) => clean(element.textContent))
    .filter((text) => text.length > 0);
}

export function countOccurrences(haystack: string, needle: string): number {
  if (needle === '') return 0;
  return haystack.split(needle).length - 1;
}

/** Best-effort accessible name from labels, aria-label, aria-labelledby or title. */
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

  const ariaLabel = element.getAttribute('aria-label') ?? '';

  return clean(
    [labelText, ariaLabel, labelledByText, element.textContent ?? '']
      .filter((part) => part.length > 0)
      .join(' '),
  );
}

function groupName(group: HTMLElement): string {
  const legend = group.querySelector('legend')?.textContent ?? '';
  const labelledBy = group.getAttribute('aria-labelledby');
  const labelledByText =
    labelledBy === null
      ? ''
      : labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ');

  return clean(
    [group.getAttribute('aria-label'), labelledByText, legend].filter(Boolean).join(' '),
  );
}

export function findGroup(nameRegex: RegExp, root: ParentNode = mainEl()): HTMLElement | null {
  const groups = Array.from(
    root.querySelectorAll<HTMLElement>('fieldset, [role="group"], [role="radiogroup"]'),
  );
  return groups.find((group) => nameRegex.test(groupName(group))) ?? null;
}

/** Choose an option by number from a `<select>` matching the label, if there is one. */
function pickSelectValue(scope: ParentNode | null, labelRegex: RegExp, value: number): boolean {
  const select =
    scope === null
      ? queryControl(labelRegex, { tag: 'select' })
      : (scope.querySelector<HTMLSelectElement>('select') ??
        queryControl(labelRegex, { tag: 'select' }));

  if (select === null) {
    return false;
  }

  const option = Array.from(select.options).find(
    (candidate) =>
      new RegExp(`(?:^|\\D)${value}(?:\\D|$)`).test(clean(candidate.textContent)) ||
      candidate.value === String(value),
  );

  if (option === undefined) {
    return false;
  }

  fireEvent.change(select, { target: { value: option.value } });
  return true;
}

/** Click the option `value` of the scale/group with the matching legend (1-5, 0-3, 1-10). */
export function pickScaleValue(legendRegex: RegExp, value: number): void {
  const group = findGroup(legendRegex);

  if (group === null) {
    if (pickSelectValue(null, legendRegex, value)) {
      return;
    }
    throw new Error(
      `No fieldset/group matching ${legendRegex}. Main text: ${mainText().slice(0, 400)}`,
    );
  }

  const numberPatternForValue = new RegExp(`(?:^|\\D)${value}(?:\\D|$)`);
  const buttons = Array.from(group.querySelectorAll<HTMLButtonElement>('button'));
  const button =
    buttons.find(
      (candidate) =>
        numberPatternForValue.test(buttonName(candidate)) ||
        numberPatternForValue.test(accessibleLabel(candidate)),
    ) ?? buttons[value - 1];

  if (button !== undefined) {
    fireEvent.click(button);
    return;
  }

  const radios = Array.from(group.querySelectorAll<HTMLInputElement>('input[type="radio"]'));
  const radio =
    radios.find((candidate) => numberPatternForValue.test(accessibleLabel(candidate))) ??
    radios[value - 1];

  if (radio !== undefined) {
    fireEvent.click(radio);
    return;
  }

  if (pickSelectValue(group, legendRegex, value)) {
    return;
  }

  throw new Error(
    `No option ${value} in the group matching ${legendRegex}. Buttons: ${buttons
      .map((candidate) => buttonName(candidate))
      .join(' | ')}`,
  );
}

/** Click the first visible chip/button whose accessible name contains `label`. */
export function clickButtonWithLabel(label: string, root: ParentNode = mainEl()): void {
  const needle = clean(label).toLowerCase();
  const button = buttonsIn(root).find(
    (candidate) =>
      buttonName(candidate).toLowerCase().includes(needle) ||
      accessibleLabel(candidate).toLowerCase().includes(needle),
  );

  if (button === undefined) {
    throw new Error(
      `No button containing "${label}". Buttons: ${describeButtons(root) || '(none)'}`,
    );
  }

  fireEvent.click(button);
}

export type FormControl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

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
  options: { root?: ParentNode; tag?: string } = {},
): FormControl[] {
  return allControls(options.root).filter((control) => {
    if (options.tag !== undefined && control.tagName.toLowerCase() !== options.tag) {
      return false;
    }
    return labelRegex.test(accessibleLabel(control));
  });
}

export function findControl(
  labelRegex: RegExp,
  options: { root?: ParentNode; tag?: string; index?: number } = {},
): FormControl {
  const matches = matchingControls(labelRegex, options);
  const wanted = options.index ?? 0;
  const control = matches[wanted];

  if (control === undefined) {
    const available = allControls(options.root)
      .map((item) => `${item.tagName.toLowerCase()}[${accessibleLabel(item)}]`)
      .join(', ');
    throw new Error(
      `No form control matching ${labelRegex} (index ${wanted}). Available controls: ${
        available || '(none)'
      }`,
    );
  }

  return control;
}

export function queryControl(
  labelRegex: RegExp,
  options: { root?: ParentNode; tag?: string; index?: number } = {},
): FormControl | null {
  const matches = matchingControls(labelRegex, options);
  return matches[options.index ?? 0] ?? null;
}

export function setControlValue(control: FormControl, value: string): void {
  fireEvent.change(control, { target: { value } });
}

export function deepestWithText(text: string, root: ParentNode = mainEl()): HTMLElement | null {
  const candidates = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((element) =>
    (element.textContent ?? '').includes(text),
  );
  const deepest = candidates.filter(
    (element) =>
      !Array.from(element.children).some((child) => (child.textContent ?? '').includes(text)),
  );

  return deepest[deepest.length - 1] ?? null;
}

/**
 * The row-like element for one title: the nearest semantic row, else the nearest clickable
 * ancestor (a session may be a `<li>` card or a `<button>` row).
 */
export function rowForText(text: string, root: ParentNode = mainEl()): HTMLElement | null {
  const leaf = deepestWithText(text, root);

  if (leaf === null) {
    return null;
  }

  let element: HTMLElement | null = leaf;
  let clickableFallback: HTMLElement | null = null;

  while (element !== null && element !== root) {
    if (element.matches('li, article, tr, [role="listitem"]')) {
      return element;
    }

    if (
      clickableFallback === null &&
      (element.matches('button, a') || element.querySelector('button, a') !== null)
    ) {
      clickableFallback = element;
    }

    element = element.parentElement;
  }

  return clickableFallback ?? leaf.parentElement;
}

/** Click the control of one session row (inline detail or `/plan?session=<id>`). */
export function openSession(title: string): void {
  const row = rowForText(title) ?? deepestWithText(title);

  if (row === null) {
    throw new Error(`No session row for "${title}". Main text: ${mainText().slice(0, 400)}`);
  }

  const clickable = row.matches('button, a')
    ? row
    : (row.querySelector<HTMLElement>('button, a') ?? row);
  fireEvent.click(clickable);
}

/**
 * True when some ancestor smaller than `<main>` holds every token: a status word in a
 * row (no other session title in it) or a group/containers for the pain map.
 */
export function nestedContainerWith(
  tokens: readonly string[],
  root: ParentNode = mainEl(),
): HTMLElement | null {
  const wanted = tokens.map((token) => token.toLowerCase());
  const candidates = Array.from(root.querySelectorAll<HTMLElement>('*')).filter((element) => {
    if (element === root) return false;
    const text = clean(element.textContent).toLowerCase();
    return wanted.every((token) => text.includes(token));
  });

  const deepest = candidates.filter(
    (element) =>
      !Array.from(element.children).some((child) => {
        const text = clean(child.textContent).toLowerCase();
        return wanted.every((token) => text.includes(token));
      }),
  );

  return deepest[0] ?? null;
}

/**
 * True when the smallest ancestor of `title` that mentions the status word holds no
 * other session title (proves the status word sits in that session's row).
 */
export function rowHasStatus(
  title: string,
  statusRegex: RegExp,
  allTitles: readonly string[],
): boolean {
  const leaf = deepestWithText(title);

  if (leaf === null) {
    return false;
  }

  let element: HTMLElement | null = leaf;

  while (element !== null && element !== mainEl()) {
    const text = clean(element.textContent);

    if (statusRegex.test(text)) {
      const others = allTitles.filter(
        (candidate) => candidate !== title && text.includes(candidate),
      );
      if (others.length === 0) {
        return true;
      }
    }

    element = element.parentElement;
  }

  return false;
}

/** True when an ancestor of the text (inside main) contains an SVG chart. */
export function hasAncestorWithSvg(text: string, root: ParentNode = mainEl()): boolean {
  const leaf = deepestWithText(text, root);

  if (leaf === null) {
    return false;
  }

  let element: HTMLElement | null = leaf;

  while (element !== null && element !== root) {
    if (element.querySelector('svg') !== null) {
      return true;
    }
    element = element.parentElement;
  }

  return false;
}

export function figures(root: ParentNode = mainEl()): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('figure'));
}

export function figureText(figure: HTMLElement): string {
  return clean(figure.textContent);
}

/**
 * The numeric values a chart series actually plots: every `[data-series="<id>"]` element that
 * carries `data-value` (grouped bars) or its `[data-value]` descendants (line/dot series).
 */
export function seriesValues(seriesId: string, root: ParentNode = mainEl()): number[] {
  const values: number[] = [];

  for (const node of Array.from(root.querySelectorAll<Element>(`[data-series="${seriesId}"]`))) {
    if (node.hasAttribute('data-value')) {
      values.push(Number(node.getAttribute('data-value')));
    }
    for (const child of Array.from(node.querySelectorAll<Element>('[data-value]'))) {
      values.push(Number(child.getAttribute('data-value')));
    }
  }

  return values;
}

/** The dated points a line series plots (`data-date` + `data-value`), in DOM order. */
export function seriesPoints(
  seriesId: string,
  root: ParentNode = mainEl(),
): { readonly date: string; readonly value: number }[] {
  const points: { readonly date: string; readonly value: number }[] = [];

  for (const node of Array.from(
    root.querySelectorAll<Element>(`[data-series="${seriesId}"] [data-date]`),
  )) {
    points.push({
      date: node.getAttribute('data-date') ?? '',
      value: Number(node.getAttribute('data-value')),
    });
  }

  return points;
}

export function svgAccessibleName(svg: Element): string {
  const ariaLabel = svg.getAttribute('aria-label') ?? '';
  const labelledBy = svg.getAttribute('aria-labelledby');
  const labelledByText =
    labelledBy === null
      ? ''
      : labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ');
  const title = svg.querySelector('title')?.textContent ?? '';
  const desc = svg.querySelector('desc')?.textContent ?? '';

  return clean([ariaLabel, labelledByText, title, desc].filter(Boolean).join(' '));
}

/** Does the screen show `label` within a short distance of `count` (either order)? */
export function nearCount(text: string, label: string, count: number): boolean {
  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  const before = new RegExp(`${escaped}[^0-9]{0,40}${count}(?![0-9])`, 'i');
  const after = new RegExp(`(?<![0-9])${count}[^a-zA-Z]{0,20}${escaped}`, 'i');
  return before.test(text) || after.test(text);
}

export function numberPattern(value: number): RegExp {
  const text = String(value);
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^0-9])${escaped}(?:\\.0+)?(?:[^0-9]|$)`);
}

export function kmPattern(distanceM: number): RegExp {
  const km = distanceM / 1000;
  const text = String(km).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${text}(?:\\.0+)?\\s*km`, 'i');
}

/** Tolerant matcher for a target label (`easy_slow` -> `easy\W*slow`). */
export function labelPattern(label: string): RegExp | null {
  if (!/^[a-z_]+$/i.test(label)) {
    return null;
  }

  return new RegExp(label.split('_').join('\\W*'), 'i');
}

/** Switch the Trends tab (Training / Fitness / Recovery) by accessible name. */
export function selectTrendsTab(name: 'Training' | 'Fitness' | 'Recovery'): void {
  const tab = screen.getByRole('tab', { name });
  fireEvent.mouseDown(tab, { button: 0 });
  fireEvent.click(tab);
}

export async function waitForMainText(pattern: RegExp | string, message?: string): Promise<void> {
  await waitFor(() => {
    const text = mainText();
    const matched = typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);

    if (!matched) {
      throw new Error(
        `${message ?? 'Main text did not match'} ${String(pattern)}; main text: ${text.slice(0, 500)}`,
      );
    }
  });
}

export async function waitForCondition(predicate: () => boolean, message: string): Promise<void> {
  await waitFor(() => {
    if (!predicate()) {
      throw new Error(`${message}; main text: ${mainText().slice(0, 500)}`);
    }
  });
}

export function click(button: HTMLButtonElement): void {
  fireEvent.click(button);
}

export async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

/** 375 px hygiene and >= 44 px targets (mirrors the F03 acceptance helper). */
export function expectViewportHygiene(container: HTMLElement): void {
  const widths = Array.from(container.innerHTML.matchAll(/\b(?:min-|max-)?w-\[(\d{3,})px\]/g));
  for (const match of widths) {
    const pixels = Number(match[1]);
    if (pixels > 375) {
      throw new Error(`fixed width ${pixels}px does not fit 375px`);
    }
  }
  if (/\bw-screen\b|\bmin-w-screen\b/.test(container.innerHTML)) {
    throw new Error('w-screen does not fit 375 px');
  }
  if (container.querySelector('[style*="width"]') !== null) {
    throw new Error('inline pixel width does not fit 375 px');
  }

  const targets = Array.from(
    container.querySelectorAll<HTMLElement>('button, a, select, textarea'),
  );
  if (targets.length === 0) {
    throw new Error('expected at least one interactive target');
  }
  for (const target of targets) {
    if (target.closest('[hidden]') !== null) continue;
    const className = [
      target.className,
      target.parentElement?.className ?? '',
      target.closest('label')?.className ?? '',
    ].join(' ');
    if (!/(?:^|\s)(?:min-h-11|h-11)(?:\s|$)/.test(className)) {
      throw new Error(
        `target below 44 px: <${target.tagName.toLowerCase()} class="${target.className}">`,
      );
    }
  }
}
