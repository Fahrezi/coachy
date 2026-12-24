/**
 * F03 jsdom driver helpers: render the real route tree, find labelled controls
 * without depending on one component's internal DOM, and read the screen as the
 * user sees it (text, roles, links, disabled state).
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

/**
 * Install a same-origin `fetch` double: `/api/health` answers like the Worker
 * (or fails on demand) and every other request is recorded and rejected, so a
 * forbidden network call fails the test instead of silently succeeding.
 */
export function stubFetch(options: { healthFails?: boolean } = {}): FetchDouble {
  const calls: FetchCall[] = [];

  const mock = async (input: unknown, init?: unknown): Promise<unknown> => {
    const url = typeof input === 'string' ? input : String(input);
    calls.push({ url, init });

    if (url.includes('/api/health') && options.healthFails !== true) {
      return { ok: true, status: 200, json: async () => ({ status: 'ok', service: 'coach-api' }) };
    }

    throw new Error(`network is forbidden in F03: ${url}`);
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

export function renderAppAt(path: string, services: AppServices): ReturnType<typeof render> {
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

export function accessibleLabel(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label') ?? '';
  const labelledBy = element.getAttribute('aria-labelledby');
  const labelledByText =
    labelledBy === null
      ? ''
      : labelledBy
          .split(/\s+/)
          .map((id) => document.getElementById(id)?.textContent ?? '')
          .join(' ');

  return clean(
    [ariaLabel, labelledByText, element.textContent ?? '']
      .filter((part) => part.length > 0)
      .join(' '),
  );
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

/** The deepest element whose text contains `text` (used to locate one card). */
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
 * The first button matching `nameRegex` that lives in the same card as `anchorText`:
 * walk up from the text until an ancestor holds such a button. Keeps the tests blind
 * to the developer's card markup while still scoping a click to one adjustment.
 */
export function buttonNearText(anchorText: string, nameRegex: RegExp): HTMLButtonElement {
  let element: HTMLElement | null = deepestWithText(anchorText);

  while (element !== null) {
    const match = queryButton(nameRegex, element);

    if (match !== null) {
      return match;
    }

    element = element.parentElement;
  }

  throw new Error(
    `No button matching ${nameRegex} near "${anchorText}". Buttons on screen: ${
      describeButtons() || '(none)'
    }`,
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

export async function waitForMainText(pattern: RegExp | string, message?: string): Promise<void> {
  await waitFor(() => {
    const text = mainText();
    const matched = typeof pattern === 'string' ? text.includes(pattern) : pattern.test(text);

    if (!matched) {
      throw new Error(
        `${message ?? 'Main text did not match'} ${String(pattern)}; main text: ${text.slice(0, 400)}`,
      );
    }
  });
}

export async function waitForCondition(predicate: () => boolean, message: string): Promise<void> {
  await waitFor(() => {
    if (!predicate()) {
      throw new Error(`${message}; main text: ${mainText().slice(0, 400)}`);
    }
  });
}

export function click(button: HTMLButtonElement): void {
  fireEvent.click(button);
}

/** A regex that matches a formatted number regardless of trailing zeros. */
export function numberPattern(value: number): RegExp {
  const text = String(value);
  const escaped = text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^0-9])${escaped}(?:\\.0+)?(?:[^0-9]|$)`);
}

/** A reusable matcher for a distance in kilometers (`12 km`, `12.0 km`, …). */
export function kmPattern(plannedDistanceM: number): RegExp {
  const km = plannedDistanceM / 1000;
  const text = String(km).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${text}(?:\\.0+)?\\s*km`, 'i');
}

/** Flush pending microtasks without relying on wall-clock time. */
export async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}
