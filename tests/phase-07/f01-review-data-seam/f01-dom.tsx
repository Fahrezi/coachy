/**
 * F01 — jsdom harness for the Home pending-review card acceptance suites.
 *
 * Only test tooling lives here: render helpers, accessible-name resolution, a
 * tap-target estimator, the 375 px structural check and the network/console
 * tripwires the privacy criteria need. Every assertion lives in the
 * `*.acceptance.test.tsx` files.
 *
 * Sources, never the implementation: the feature card
 * (`F01-review-data-seam.md`: REQ-F01-1, REQ-F01-6, AC-F01-1, AC-F01-6),
 * DR-84 (Home hosts the card; no new route), DR-85 (jsdom, not Playwright),
 * DR-86 (services are injected) and DR-88 (test layout).
 *
 * jsdom notes: no IndexedDB and no network at all; every store, clock and zone is
 * injected, so the component tree never reaches a real adapter.
 */
import { cleanup, render, type RenderResult } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, vi } from 'vitest';

import * as reviewServicesModule from '../../../apps/web/src/reviews/services';
import * as homeReviewCardsModule from '../../../apps/web/src/reviews/HomeReviewCards';
import type { ReviewServices } from '../../../apps/web/src/reviews/services';

/* -------------------------------------------------------------------------- */
/* Contract resolution (the card fixes the shapes, not every spelling)        */
/* -------------------------------------------------------------------------- */

/** Props of the seam provider: the injected bundle and the tree it wraps. */
interface ProviderProps {
  readonly value: ReviewServices;
  readonly children?: ReactNode;
}

function exportEntries(module: unknown): [string, unknown][] {
  return Object.entries(module as Record<string, unknown>);
}

/**
 * The seam's provider component (DR-86: the seam mirrors `ImportServices`, so it
 * ships a provider). Resolved by shape — an exported component whose name ends in
 * `Provider` — because the card fixes the module and the behaviour ("a missing
 * provider throws"), not the identifier.
 */
function resolveProvider(): (props: ProviderProps) => ReactElement {
  const candidates = exportEntries(reviewServicesModule).filter(
    ([name, value]) => typeof value === 'function' && /Provider$/.test(name),
  );
  const preferred = candidates.find(([name]) => /Review/.test(name)) ?? candidates[0];

  if (preferred === undefined) {
    throw new Error(
      'apps/web/src/reviews/services.tsx exports no `*Provider` component; ' +
        `exports: ${exportEntries(reviewServicesModule)
          .map(([name]) => name)
          .join(', ')}`,
    );
  }

  return preferred[1] as (props: ProviderProps) => ReactElement;
}

/** The hook that reads the seam; a component using it outside a provider must throw. */
function resolveHook(): () => ReviewServices {
  const candidates = exportEntries(reviewServicesModule).filter(
    ([name, value]) => typeof value === 'function' && /^use[A-Z]/.test(name),
  );
  const preferred = candidates.find(([name]) => /Review|Seam/.test(name)) ?? candidates[0];

  if (preferred === undefined) {
    throw new Error(
      'apps/web/src/reviews/services.tsx exports no `use*` hook; ' +
        `exports: ${exportEntries(reviewServicesModule)
          .map(([name]) => name)
          .join(', ')}`,
    );
  }

  return preferred[1] as () => ReviewServices;
}

/** The Home pending card component (named export or the module default). */
function resolveCards(): (props: { services?: ReviewServices }) => ReactElement {
  const named = exportEntries(homeReviewCardsModule).find(
    ([name, value]) => typeof value === 'function' && /HomeReviewCards$/.test(name),
  );
  const fallback = exportEntries(homeReviewCardsModule).find(
    ([name, value]) => name === 'default' && typeof value === 'function',
  );
  const resolved = named ?? fallback;

  if (resolved === undefined) {
    throw new Error('apps/web/src/reviews/HomeReviewCards.tsx exports no card component');
  }

  return resolved[1] as (props: { services?: ReviewServices }) => ReactElement;
}

/** The seam provider, resolved once for every suite that imports this harness. */
export const ReviewServicesProvider = resolveProvider();

/** The seam hook, resolved once (the missing-provider suite calls it directly). */
export const useReviewServices = resolveHook();

/** The Home pending-review card under test. */
export const HomeReviewCards = resolveCards();

/* -------------------------------------------------------------------------- */
/* Global hygiene                                                             */
/* -------------------------------------------------------------------------- */

// Every suite that imports this harness gets a clean DOM and clean globals between
// tests, so one test can never inherit another's rendered tree or stub.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Render any element inside the service seam and a router.
 *
 * The card links into `/reviews?review=<id>` (DR-84), so a router context is
 * always available; a plain `<a>` is equally happy inside one.
 */
export function renderInSeam(services: ReviewServices, ui: ReactElement): RenderResult {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <ReviewServicesProvider value={services}>{ui}</ReviewServicesProvider>
    </MemoryRouter>,
  );
}

/** Render the real Home card with injected services. */
export function renderCards(services: ReviewServices): RenderResult {
  return renderInSeam(services, <HomeReviewCards />);
}

/** Render the Home card with an explicit `services` prop and no provider (card contract). */
export function renderCardsWithProp(services: ReviewServices): RenderResult {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <HomeReviewCards services={services} />
    </MemoryRouter>,
  );
}

/* -------------------------------------------------------------------------- */
/* Text and accessible names                                                  */
/* -------------------------------------------------------------------------- */

export function normaliseText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** The text of the rendered tree, whitespace-collapsed. */
export function visibleText(container: HTMLElement): string {
  return normaliseText(container.textContent ?? '');
}

/**
 * The accessible name an element exposes: `aria-label`, then `aria-labelledby`,
 * then its own text. That is the same order a screen reader resolves for a status
 * badge whose visible content is just the count.
 */
export function accessibleName(element: Element): string {
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel !== null && ariaLabel.trim() !== '') {
    return normaliseText(ariaLabel);
  }

  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy !== null && labelledBy.trim() !== '') {
    const document = element.ownerDocument;
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    if (text.trim() !== '') {
      return normaliseText(text);
    }
  }

  return normaliseText(element.textContent ?? '');
}

/** Elements whose accessible name contains `count` as a whole number and stays short. */
export function elementsNamingCount(container: HTMLElement, count: number): Element[] {
  const pattern = new RegExp(`(^|\\D)${String(count)}(\\D|$)`);

  return [...container.querySelectorAll('*')].filter((element) => {
    const name = accessibleName(element);

    // A long name is a container that happens to include a number; a badge's name is short.
    return name !== '' && name.length <= 40 && pattern.test(name);
  });
}

/** Every non-empty text node of the rendered tree, in document order. */
export function textSegments(container: HTMLElement): string[] {
  const document = container.ownerDocument;
  const walker = document.createTreeWalker(container, 4 /* NodeFilter.SHOW_TEXT */);
  const segments: string[] = [];

  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    const text = normaliseText(node.textContent ?? '');
    if (text !== '') {
      segments.push(text);
    }
  }

  return segments;
}

/* -------------------------------------------------------------------------- */
/* Links and tap targets                                                      */
/* -------------------------------------------------------------------------- */

/** Every link in the tree with the path (and query) it points at. */
export function linkHrefs(container: HTMLElement): string[] {
  return [...container.querySelectorAll('a')].map((anchor) => anchor.getAttribute('href') ?? '');
}

/** The link that points at `href`, or a diagnostic listing every link found. */
export function linkTo(container: HTMLElement, href: string): HTMLAnchorElement {
  const matches = [...container.querySelectorAll('a')].filter(
    (anchor) => (anchor.getAttribute('href') ?? '') === href,
  );

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one link to ${href}, found ${String(matches.length)}. ` +
        `Links: ${JSON.stringify(linkHrefs(container))}`,
    );
  }

  return matches[0] as HTMLAnchorElement;
}

/** Tailwind spacing scale in px (the values the 44 px rule is measured with). */
const SPACING_PX: Readonly<Record<string, number>> = {
  '0': 0,
  px: 1,
  '0.5': 2,
  '1': 4,
  '1.5': 6,
  '2': 8,
  '2.5': 10,
  '3': 12,
  '3.5': 14,
  '4': 16,
  '5': 20,
  '6': 24,
  '7': 28,
  '8': 32,
  '9': 36,
  '10': 40,
  '11': 44,
  '12': 48,
  '14': 56,
  '16': 64,
  '20': 80,
  '24': 96,
};

/**
 * Height estimate for a tap target from its classes, mirroring
 * `tests/f03/helpers.mjs`: an explicit `min-h-*`/`h-*` of at least 44 px, else
 * vertical padding plus a conservative 20 px line box.
 */
export function tapTargetHeightPx(className: string | null): number {
  const tokens = String(className ?? '')
    .split(/\s+/)
    .filter(Boolean);

  let explicit = 0;
  for (const token of tokens) {
    const arbitrary = /^(?:min-h|h)-\[(\d+(?:\.\d+)?)px\]$/.exec(token);
    if (arbitrary !== null) {
      explicit = Math.max(explicit, Number(arbitrary[1]));
      continue;
    }

    const scaled = /^(?:min-h|h)-(\d+(?:\.\d+)?)$/.exec(token);
    const px = scaled === null ? undefined : SPACING_PX[scaled[1] ?? ''];
    if (px !== undefined) {
      explicit = Math.max(explicit, px);
    }
  }

  if (explicit > 0) {
    return explicit;
  }

  let paddingY = 0;
  for (const token of tokens) {
    const arbitraryPad = /^py-\[(\d+(?:\.\d+)?)px\]$/.exec(token);
    if (arbitraryPad !== null) {
      paddingY = Math.max(paddingY, Number(arbitraryPad[1]) * 2);
      continue;
    }

    const pad = /^py-(\d+(?:\.\d+)?)$/.exec(token);
    const padPx = pad === null ? undefined : SPACING_PX[pad[1] ?? ''];
    if (padPx !== undefined) {
      paddingY = Math.max(paddingY, padPx * 2);
    }
  }

  return paddingY > 0 ? paddingY + 20 : 0;
}

/** Every interactive element of the card with the tap-target height it offers. */
export function tapTargets(
  container: HTMLElement,
): { label: string; className: string | null; heightPx: number }[] {
  return [...container.querySelectorAll<HTMLElement>('a, button, input, select, textarea')].map(
    (element) => ({
      label: normaliseText(accessibleName(element) || element.tagName),
      className: element.getAttribute('class'),
      heightPx: tapTargetHeightPx(element.getAttribute('class')),
    }),
  );
}

/**
 * Fixed widths above 320 px in rendered markup: 375 px must work from fluid
 * classes, not from a width that cannot shrink (card §Required Test Coverage).
 */
export function fixedWidthViolations(markup: string): string[] {
  const findings: string[] = [];
  const patterns: readonly { label: string; regex: RegExp }[] = [
    { label: 'Tailwind w-[Npx]', regex: /(?:^|[\s"'])w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind min-w-[Npx]', regex: /(?:^|[\s"'])min-w-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'Tailwind basis-[Npx]', regex: /(?:^|[\s"'])basis-\[(\d+(?:\.\d+)?)px\]/g },
    { label: 'CSS width: Npx', regex: /(?:^|[;{\s])(?:min-)?width\s*:\s*(\d+(?:\.\d+)?)px/g },
  ];

  for (const { label, regex } of patterns) {
    for (const match of markup.matchAll(regex)) {
      if (Number(match[1]) > 320) {
        findings.push(`${label} = ${String(match[1])}px`);
      }
    }
  }

  return findings;
}

/* -------------------------------------------------------------------------- */
/* Network and console tripwires (AC-F01-6, AC-F01-8, AGENTS privacy)         */
/* -------------------------------------------------------------------------- */

export interface Tripwires {
  /** Any network primitive the card touched, in order. */
  readonly networkCalls: string[];
  /** Everything written to the console, as `"<method>: <text>"`. */
  readonly consoleCalls: string[];
  restore(): void;
}

/**
 * Install recording tripwires around every network and console surface the card
 * must never use: training data never leaves the device and is never logged.
 *
 * A network call throws rather than being mocked, so a suite fails loudly on the
 * first call instead of continuing on a stubbed answer.
 */
export function installTripwires(): Tripwires {
  const networkCalls: string[] = [];
  const consoleCalls: string[] = [];
  const restorers: (() => void)[] = [];

  const trip = (name: string): never => {
    networkCalls.push(name);
    throw new Error(`network call (${name}) is forbidden in the offline review flow`);
  };

  vi.stubGlobal('fetch', (input: unknown): never => trip(`fetch ${String(input)}`));

  class WebSocketTripwire {
    constructor() {
      trip('webSocket');
    }
  }
  vi.stubGlobal('WebSocket', WebSocketTripwire);

  class EventSourceTripwire {
    constructor() {
      trip('eventSource');
    }
  }
  vi.stubGlobal('EventSource', EventSourceTripwire);

  const openSpy = vi
    .spyOn(XMLHttpRequest.prototype, 'open')
    .mockImplementation((...args: unknown[]) => {
      void args;
      networkCalls.push('xhr');
    });
  restorers.push(() => {
    openSpy.mockRestore();
  });

  for (const method of ['log', 'info', 'warn', 'debug', 'error'] as const) {
    const spy = vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      consoleCalls.push(
        `${method}: ${args.map((arg) => (typeof arg === 'string' ? arg : String(arg))).join(' ')}`,
      );
    });
    restorers.push(() => {
      spy.mockRestore();
    });
  }

  return {
    networkCalls,
    consoleCalls,
    restore: (): void => {
      for (const restore of restorers.reverse()) {
        restore();
      }
    },
  };
}

/**
 * Console output that is the app's, not React's test-mode chatter.
 *
 * React 19 prints an `act(...)` advisory when a state update lands outside an
 * `act` scope; that line is about the harness, not about the app logging a
 * review. Every other console line stays in the claim.
 */
export function appConsoleCalls(consoleCalls: readonly string[]): string[] {
  return consoleCalls.filter(
    (call) => !/not wrapped in act|IS_REACT_ACT_ENVIRONMENT|ReactDOMTestUtils\.act/i.test(call),
  );
}
