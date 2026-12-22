/**
 * F03 — jsdom harness for the import UI acceptance suites.
 *
 * Only test tooling lives here: render helpers, accessible-label resolution, a
 * tap-target estimator, and the network/storage/console tripwires the privacy
 * criteria need. Every assertion lives in the `*.acceptance.test.tsx` files.
 *
 * Sources, never the implementation: the feature card
 * (`F03-worker-upload-preview-save.md`: REQ-F03-2..9, AC-F03-2/3/9/10/11/12),
 * DR-74 §C (inject `ImportServices`; jsdom has no Worker and no IndexedDB),
 * DR-75 items 6 and 11, DR-76 item 1 (component suites opt into jsdom per file,
 * which each suite does with a `@vitest-environment jsdom` docblock).
 *
 * jsdom notes: it has no `crypto.subtle` (installed here from `node:crypto`, since
 * the real duplicate rule hashes the file bytes with WebCrypto and the card's
 * save path must be exercised for real), and it has no `Worker`/IndexedDB at all.
 */
import { webcrypto } from 'node:crypto';

import { cleanup, fireEvent, render, waitFor, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, vi } from 'vitest';

import { ImportPanel } from '../../../apps/web/src/import/ImportPanel';
import { ImportServicesProvider, type ImportServices } from '../../../apps/web/src/import/services';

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

/**
 * Give jsdom the WebCrypto surface `sha256Hex`/`createActivityId` need.
 *
 * jsdom implements `crypto.getRandomValues` but not `crypto.subtle`, so without
 * this the *real* digest step of the save path could never run under test. The
 * polyfill is Node's own WebCrypto — no dependency is added and no rule is
 * weakened; it is test-environment plumbing, exactly like the `crypto` any browser
 * provides.
 */
export function installWebCrypto(): void {
  const globalCrypto = globalThis.crypto as { subtle?: unknown } | undefined;

  try {
    if (globalCrypto !== undefined && globalCrypto.subtle === undefined) {
      Object.defineProperty(globalCrypto, 'subtle', {
        value: webcrypto.subtle,
        configurable: true,
      });
    }
  } catch {
    // A frozen `crypto` object falls through to the whole-object replacement below.
  }

  if ((globalThis.crypto as { subtle?: unknown } | undefined)?.subtle === undefined) {
    Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true });
  }
}

/* -------------------------------------------------------------------------- */
/* Rendering                                                                  */
/* -------------------------------------------------------------------------- */

/** The provider wrapper element (so a suite can `rerender` the same tree). */
export function servicesElement(services: ImportServices, ui: ReactElement): ReactElement {
  return <ImportServicesProvider value={services}>{ui}</ImportServicesProvider>;
}

/** Render `ui` inside the `ImportServicesProvider` (REQ-F03-3: services are injected). */
export function renderWithServices(services: ImportServices, ui: ReactElement): RenderResult {
  return render(servicesElement(services, ui));
}

/** Render the real `ImportPanel` with injected services. */
export function renderPanel(services: ImportServices): RenderResult {
  return renderWithServices(services, <ImportPanel />);
}

/* -------------------------------------------------------------------------- */
/* Accessible labels and controls                                             */
/* -------------------------------------------------------------------------- */

type EditableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export interface LabelledControl {
  readonly label: string;
  readonly element: EditableElement;
}

const NON_EDITABLE_INPUT_TYPES = new Set(['file', 'hidden', 'submit', 'button', 'reset']);

/** Does the element take free input (so AC-F03-9's labelling rule applies to it)? */
function isEditable(element: EditableElement): boolean {
  if (element instanceof HTMLInputElement && NON_EDITABLE_INPUT_TYPES.has(element.type)) {
    return false;
  }

  return element.disabled !== true && (element as HTMLInputElement).readOnly !== true;
}

/** The accessible name a control gets from `aria-label`, `aria-labelledby`, `for` or a wrapper. */
function accessibleLabel(container: HTMLElement, element: EditableElement): string {
  const document = element.ownerDocument;
  const ariaLabel = element.getAttribute('aria-label');
  if (ariaLabel !== null && ariaLabel.trim() !== '') {
    return normaliseText(ariaLabel);
  }

  const labelledBy = element.getAttribute('aria-labelledby');
  if (labelledBy !== null) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ');
    if (text.trim() !== '') {
      return normaliseText(text);
    }
  }

  const id = element.getAttribute('id');
  if (id !== null) {
    const forLabel = [...container.querySelectorAll('label')].find((label) => label.htmlFor === id);
    if (forLabel !== undefined && (forLabel.textContent ?? '').trim() !== '') {
      return normaliseText(forLabel.textContent ?? '');
    }
  }

  const wrappingLabel = element.closest('label');
  if (wrappingLabel !== null && (wrappingLabel.textContent ?? '').trim() !== '') {
    return normaliseText(wrappingLabel.textContent ?? '');
  }

  return '';
}

function normaliseText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Every control in `container`, editable or not, with the label it exposes. */
export function labelledControls(container: HTMLElement): LabelledControl[] {
  const nodes = [...container.querySelectorAll<EditableElement>('input, textarea, select')].filter(
    (element) => !(element instanceof HTMLInputElement && element.type === 'file'),
  );

  return nodes.map((element) => ({ label: accessibleLabel(container, element), element }));
}

/** Only the controls that accept user input (the editable fields of the preview). */
export function editableControls(container: HTMLElement): LabelledControl[] {
  return labelledControls(container).filter((control) => isEditable(control.element));
}

/**
 * The single editable control whose label matches `pattern`.
 *
 * Throws a diagnostic listing every label found, so a missing or duplicated field
 * reports the field set rather than a bare "not found".
 */
export function fieldByLabel(container: HTMLElement, pattern: RegExp): LabelledControl {
  const matches = editableControls(container).filter((control) => pattern.test(control.label));

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one editable control matching ${String(pattern)} in the panel, found ` +
        `${String(matches.length)}. Labels: ${JSON.stringify(
          editableControls(container).map((control) => control.label),
        )}`,
    );
  }

  return matches[0] as LabelledControl;
}

/** Wait until the preview exposes `count` editable controls (async parse/save settles). */
export async function waitForEditableControls(
  container: HTMLElement,
  count: number,
): Promise<void> {
  await waitFor(() => {
    if (editableControls(container).length !== count) {
      throw new Error(
        `expected ${String(count)} editable controls, found ${String(
          editableControls(container).length,
        )}: ${JSON.stringify(editableControls(container).map((control) => control.label))}`,
      );
    }
  });
}

/* -------------------------------------------------------------------------- */
/* File input                                                                 */
/* -------------------------------------------------------------------------- */

/** The upload control (the only `input[type=file]` on the panel). */
export function fileInput(container: HTMLElement): HTMLInputElement {
  const inputs = [...container.querySelectorAll('input')].filter((input) => input.type === 'file');

  if (inputs.length !== 1) {
    throw new Error(`expected exactly one file input, found ${String(inputs.length)}`);
  }

  return inputs[0] as HTMLInputElement;
}

/** Bytes as an uploadable `File` (synthetic data only, AGENTS). */
export function fileFromBytes(name: string, bytes: Uint8Array): File {
  return new File([new Uint8Array(bytes)], name, { type: 'application/octet-stream' });
}

/**
 * Choose a file the way a user does: a `change` event carrying the file list.
 * `@testing-library/dom` installs `files` with `defineProperty`, so this is the
 * supported path for a jsdom file input.
 */
export function uploadFile(input: HTMLInputElement, file: File): void {
  fireEvent.change(input, { target: { files: [file] } });
}

/**
 * Get back to the upload control from whichever state the panel is in.
 *
 * REQ-F03-4's state machine replaces the file picker with a single recovery control in the
 * `error` state (`Start over`) and in the `saved` state (`Import another`), so a retry after a
 * failure goes through that control — which is exactly what AC-F03-8 asks for ("not stuck,
 * retryable"). Clicking it and waiting for the picker to come back is the assertion that the
 * dead end does not exist; it does not relax the retry rule.
 */
export async function returnToIdle(container: HTMLElement): Promise<void> {
  if (container.querySelector('input[type="file"]') !== null) {
    return;
  }

  const matches = [...container.querySelectorAll('button')].filter((button) =>
    /start over|import another/i.test(normaliseText(button.textContent ?? '')),
  );

  if (matches.length !== 1) {
    throw new Error(
      `expected exactly one recovery control, found ${String(matches.length)}. Buttons: ` +
        JSON.stringify(
          [...container.querySelectorAll('button')].map((button) =>
            normaliseText(button.textContent ?? ''),
          ),
        ),
    );
  }

  fireEvent.click(matches[0] as HTMLButtonElement);

  await waitFor(() => {
    if (container.querySelector('input[type="file"]') === null) {
      throw new Error('the panel offers no way back to the upload control (a stuck state)');
    }
  });
}

/* -------------------------------------------------------------------------- */
/* Buttons, alerts and status text                                            */
/* -------------------------------------------------------------------------- */

/** The single button whose visible name matches `pattern`. */
export function buttonByLabel(container: HTMLElement, pattern: RegExp): HTMLButtonElement {
  const matches = [...container.querySelectorAll('button')].filter((button) =>
    pattern.test(normaliseText(button.textContent ?? '')),
  );

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one button matching ${String(pattern)}, found ${String(
        matches.length,
      )}. Buttons: ${JSON.stringify(
        [...container.querySelectorAll('button')].map((button) =>
          normaliseText(button.textContent ?? ''),
        ),
      )}`,
    );
  }

  return matches[0] as HTMLButtonElement;
}

/** The visible text of every `role="alert"` region, joined; `null` when there is none. */
export function alertText(container: HTMLElement): string | null {
  const alerts = [...container.querySelectorAll('[role="alert"]')];
  if (alerts.length === 0) {
    return null;
  }

  return alerts.map((alert) => normaliseText(alert.textContent ?? '')).join(' | ');
}

/** The visible text of the live status region (the save confirmation), if any. */
export function statusText(container: HTMLElement): string | null {
  const regions = [
    ...container.querySelectorAll('[role="status"], [aria-live]:not([aria-live="off"])'),
  ];
  if (regions.length === 0) {
    return null;
  }

  return regions.map((region) => normaliseText(region.textContent ?? '')).join(' | ');
}

/* -------------------------------------------------------------------------- */
/* Durations (the preview's `mm:ss` / `h:mm:ss` moving-time field)             */
/* -------------------------------------------------------------------------- */

/**
 * Seconds for a `mm:ss` / `h:mm:ss` field value; `null` for anything else.
 * The card pins those two spellings (REQ-F03-5), so no other format is accepted.
 */
export function parseDurationInput(value: string): number | null {
  const match = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)$/.exec(value.trim());
  if (match === null) {
    return null;
  }

  const hours = match[1] === undefined ? 0 : Number(match[1]);
  const minutes = Number(match[2]);
  const seconds = Number(match[3]);

  if (match[1] !== undefined && minutes > 59) {
    return null;
  }

  return hours * 3_600 + minutes * 60 + seconds;
}

/* -------------------------------------------------------------------------- */
/* 375 px structural checks                                                   */
/* -------------------------------------------------------------------------- */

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

/** Every interactive element of the panel with the tap-target height it offers. */
export function tapTargets(
  container: HTMLElement,
): { label: string; className: string | null; heightPx: number }[] {
  return [...container.querySelectorAll<HTMLElement>('button, input, select, textarea, a')].map(
    (element) => ({
      label: normaliseText(
        element instanceof HTMLButtonElement
          ? (element.textContent ?? '')
          : (element.getAttribute('aria-label') ?? element.getAttribute('name') ?? element.tagName),
      ),
      className: element.getAttribute('class'),
      heightPx: tapTargetHeightPx(element.getAttribute('class')),
    }),
  );
}

/**
 * Fixed widths above 320 px in rendered markup (the card forbids them: 375 px must
 * work from fluid classes, not from a width that cannot shrink).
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
      const value = Number(match[1]);
      if (value > 320) {
        findings.push(`${label} = ${String(value)}px`);
      }
    }
  }

  return findings;
}

/* -------------------------------------------------------------------------- */
/* Network / storage / console tripwires (AC-F03-10, AC-F03-12)               */
/* -------------------------------------------------------------------------- */

export interface PrivacyTripwires {
  /** Any network primitive the UI touched, in order (`fetch`, `xhr`, `sendBeacon`, …). */
  readonly networkCalls: string[];
  /** Any Web Storage call the UI made (`setItem`/`getItem`/…). */
  readonly storageCalls: string[];
  /** Everything written to the console, as `"<method>: <text>"`. */
  readonly consoleCalls: string[];
  restore(): void;
}

/**
 * Install recording tripwires around every network, storage and console surface the
 * import UI must never use (AGENTS: training data never leaves the device and is
 * never logged; REQ-F03-9/REQ-F03-10).
 *
 * A network call does not merely get recorded, it throws: the criterion is "no
 * network call of any kind", so a suite should fail loudly rather than continue on a
 * mocked answer.
 */
export function installPrivacyTripwires(): PrivacyTripwires {
  const networkCalls: string[] = [];
  const storageCalls: string[] = [];
  const consoleCalls: string[] = [];
  const restorers: (() => void)[] = [];

  const trip = (sink: string[], name: string, message: string): never => {
    sink.push(name);
    throw new Error(`${message} (${name}) is forbidden in the offline import flow`);
  };

  vi.stubGlobal('fetch', (...args: unknown[]): never =>
    trip(networkCalls, 'fetch', `network call to ${String(args[0])}`),
  );

  class WebSocketTripwire {
    constructor() {
      trip(networkCalls, 'webSocket', 'a WebSocket');
    }
  }
  vi.stubGlobal('WebSocket', WebSocketTripwire);

  class EventSourceTripwire {
    constructor() {
      trip(networkCalls, 'eventSource', 'an EventSource');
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

  if (typeof navigator.sendBeacon === 'function') {
    const beaconSpy = vi.spyOn(navigator, 'sendBeacon').mockImplementation(() => {
      networkCalls.push('sendBeacon');
      return true;
    });
    restorers.push(() => {
      beaconSpy.mockRestore();
    });
  }

  for (const method of ['setItem', 'getItem', 'removeItem', 'clear', 'key'] as const) {
    const spy = vi.spyOn(Storage.prototype, method).mockImplementation((...args: unknown[]) => {
      void args;
      storageCalls.push(method);
      return method === 'getItem' || method === 'key' ? null : undefined;
    });
    restorers.push(() => {
      spy.mockRestore();
    });
  }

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
    storageCalls,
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
 * React 19 prints an `act(...)` advisory when a state update lands outside an `act`
 * scope, which is about the test harness and not about the app logging health data;
 * older React DOM builds print a `ReactDOMTestUtils.act` deprecation line for the
 * same reason. Those lines are filtered; every other console line stays in the claim,
 * so a single `console.log(activity)` still fails the test.
 */
export function appConsoleCalls(consoleCalls: readonly string[]): string[] {
  return consoleCalls.filter(
    (call) => !/not wrapped in act|IS_REACT_ACT_ENVIRONMENT|ReactDOMTestUtils\.act/i.test(call),
  );
}
