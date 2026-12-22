/**
 * F04 — jsdom harness for the manual-entry and match-summary acceptance suites.
 *
 * Only test tooling lives here: the provider wrapper, accessible-label resolution, field and
 * button lookups with diagnostics, a tap-target estimator, and the network/storage/console
 * tripwires the privacy criteria need. No component is imported here, so a suite imports exactly
 * the module it tests (and a missing module fails that suite, not the whole suite family).
 *
 * Sources, never the implementation: the feature card
 * (`F04-manual-entry-matching-and-backfill.md`: REQ-F04-1..10, AC-F04-1..12), DR-74 §C
 * (components receive `ImportServices` through a context; jsdom has no `Worker` and no
 * IndexedDB), DR-75 items 6, 10 and 11, DR-76 item 1 (component suites opt into jsdom per file
 * with a `@vitest-environment jsdom` docblock).
 */
import { cleanup, fireEvent, render, waitFor, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, vi } from 'vitest';

import { ImportServicesProvider, type ImportServices } from '../../../apps/web/src/import/services';

/* -------------------------------------------------------------------------- */
/* Global hygiene                                                             */
/* -------------------------------------------------------------------------- */

// A clean DOM and clean globals between tests, so one test never inherits another's tree or stub.
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Render `ui` inside the injected-services provider (REQ-F04-1/2 read `now`/`timeZone` there). */
export function renderWithServices(services: ImportServices, ui: ReactElement): RenderResult {
  return render(<ImportServicesProvider value={services}>{ui}</ImportServicesProvider>);
}

/* -------------------------------------------------------------------------- */
/* Labels and controls                                                        */
/* -------------------------------------------------------------------------- */

type EditableElement = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

export interface LabelledControl {
  readonly label: string;
  readonly element: EditableElement;
}

const NON_EDITABLE_INPUT_TYPES = new Set(['file', 'hidden', 'submit', 'button', 'reset']);

function isEditable(element: EditableElement): boolean {
  if (element instanceof HTMLInputElement && NON_EDITABLE_INPUT_TYPES.has(element.type)) {
    return false;
  }

  return element.disabled !== true && (element as HTMLInputElement).readOnly !== true;
}

function normaliseText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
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

/** Every labelled control in `container` (file inputs excluded: they are not editable fields). */
export function labelledControls(container: HTMLElement): LabelledControl[] {
  return [...container.querySelectorAll<EditableElement>('input, textarea, select')]
    .filter((element) => !(element instanceof HTMLInputElement && element.type === 'file'))
    .map((element) => ({ label: accessibleLabel(container, element), element }));
}

/** The controls that accept user input. */
export function editableControls(container: HTMLElement): LabelledControl[] {
  return labelledControls(container).filter((control) => isEditable(control.element));
}

/** Labels of every editable control that exposes no accessible name (REQ-F04-10). */
export function unlabelledControls(container: HTMLElement): string[] {
  return editableControls(container)
    .filter((control) => control.label === '')
    .map((control) => control.element.getAttribute('name') ?? control.element.tagName);
}

/** The single editable control whose label matches `pattern`, with a diagnostic listing them all. */
export function fieldByLabel(container: HTMLElement, pattern: RegExp): LabelledControl {
  const matches = editableControls(container).filter((control) => pattern.test(control.label));

  if (matches.length !== 1) {
    throw new Error(
      `Expected exactly one editable control matching ${String(pattern)}, found ${String(
        matches.length,
      )}. Labels: ${JSON.stringify(editableControls(container).map((control) => control.label))}`,
    );
  }

  return matches[0] as LabelledControl;
}

/** The single editable control matching `pattern`, or `null` when the form has no such field. */
export function optionalField(container: HTMLElement, pattern: RegExp): LabelledControl | null {
  const matches = editableControls(container).filter((control) => pattern.test(control.label));

  return matches.length === 1 ? (matches[0] as LabelledControl) : null;
}

/* -------------------------------------------------------------------------- */
/* Setting values                                                             */
/* -------------------------------------------------------------------------- */

/** Type into a control the way a user does (one `change` event carrying the new value). */
export function setValue(control: LabelledControl | HTMLElement, value: string): void {
  const element = control instanceof HTMLElement ? control : control.element;

  fireEvent.change(element, { target: { value } });
}

/** Tick or untick a checkbox/radio without assuming its current state. */
export function setChecked(element: HTMLInputElement, checked: boolean): void {
  if (element.checked !== checked) {
    fireEvent.click(element);
  }
}

/* -------------------------------------------------------------------------- */
/* The run's local date + time (REQ-F04-1: interpreted in the injected zone)  */
/* -------------------------------------------------------------------------- */

/** The parts of the start date/time the form offers, by input type. */
export interface StartControls {
  readonly dateTime: HTMLInputElement[];
  readonly date: HTMLInputElement[];
  readonly time: HTMLInputElement[];
}

export function startControls(container: HTMLElement): StartControls {
  const inputs = [...container.querySelectorAll('input')];

  return {
    dateTime: inputs.filter((input) => input.type === 'datetime-local'),
    date: inputs.filter((input) => input.type === 'date'),
    time: inputs.filter((input) => input.type === 'time'),
  };
}

function describeInputs(container: HTMLElement): string {
  return JSON.stringify(
    [...container.querySelectorAll('input')].map((input) => ({
      type: input.type,
      label: accessibleLabel(container, input),
    })),
  );
}

/**
 * Fill the run's start as a local wall-clock value (`YYYY-MM-DDTHH:MM`).
 *
 * Both spellings the card allows are supported: one `datetime-local` control, or a date control
 * plus a time control. Anything else is a diagnostic, not a silent pass.
 */
export function fillStart(container: HTMLElement, localDateTime: string): void {
  const { dateTime, date, time } = startControls(container);

  if (dateTime.length === 1) {
    setValue(dateTime[0] as HTMLInputElement, localDateTime);
    return;
  }

  if (date.length === 1 && time.length === 1) {
    setValue(date[0] as HTMLInputElement, localDateTime.slice(0, 10));
    setValue(time[0] as HTMLInputElement, localDateTime.slice(11, 16));
    return;
  }

  throw new Error(
    `Expected one datetime-local control, or one date plus one time control, found ${JSON.stringify(
      {
        dateTime: dateTime.length,
        date: date.length,
        time: time.length,
      },
    )}. Inputs: ${describeInputs(container)}`,
  );
}

/** Is a start date/time control present at all (the form may render date + time separately)? */
export function hasStartControls(container: HTMLElement): boolean {
  const { dateTime, date, time } = startControls(container);

  return dateTime.length > 0 || (date.length > 0 && time.length > 0);
}

/* -------------------------------------------------------------------------- */
/* Buttons, alerts and status text                                            */
/* -------------------------------------------------------------------------- */

/** The single button whose visible name matches `pattern`, with a diagnostic listing them all. */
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

/** The manual form's save control (the card pins "save", the exact word is the UI's). */
export function saveButton(container: HTMLElement): HTMLButtonElement {
  return buttonByLabel(container, /save|log|add/i);
}

/** Click the save control. */
export function clickSave(container: HTMLElement): void {
  fireEvent.click(saveButton(container));
}

/** The visible text of every `role="alert"` region, joined; `null` when there is none. */
export function alertText(container: HTMLElement): string | null {
  const alerts = [...container.querySelectorAll('[role="alert"]')];
  if (alerts.length === 0) {
    return null;
  }

  return alerts.map((alert) => normaliseText(alert.textContent ?? '')).join(' | ');
}

/** Wait until an alert region exists, then return its text (a thrown field error is async). */
export async function waitForAlert(container: HTMLElement): Promise<string> {
  await waitFor(() => {
    if (alertText(container) === null) {
      throw new Error('no role="alert" region is rendered (REQ-F04-10)');
    }
  });

  return alertText(container) ?? '';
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
/* Reaching the manual form (REQ-F04-1: it lives on `/plan`)                  */
/* -------------------------------------------------------------------------- */

/**
 * Make sure the manual-entry fields are on screen.
 *
 * The card places the manual form on the existing `/plan` route (DR-75 item 10) inside the
 * import section whose allowed change is "the shared save call + `resolvePlannedSessionId`
 * wiring"; it does not force a particular toggle. So this helper accepts both shapes — fields
 * already visible, or one reveal control such as "Enter manually" — and fails with a diagnostic
 * when neither is there, which is the real requirement: the owner can type a run in.
 */
export async function openManualEntry(container: HTMLElement): Promise<void> {
  if (hasStartControls(container)) {
    return;
  }

  const reveal = [...container.querySelectorAll('button')].filter((button) =>
    /manual|enter|type|log a run|add a run/i.test(normaliseText(button.textContent ?? '')),
  );

  if (reveal.length === 1) {
    fireEvent.click(reveal[0] as HTMLButtonElement);
    await waitFor(() => {
      if (!hasStartControls(container)) {
        throw new Error('the manual-entry control did not reveal the manual form');
      }
    });

    return;
  }

  throw new Error(
    `The manual entry form is not reachable on the /plan import section (REQ-F04-1): no start ` +
      `date/time control and ${String(reveal.length)} reveal control(s). Inputs: ${describeInputs(
        container,
      )}. Buttons: ${JSON.stringify(
        [...container.querySelectorAll('button')].map((button) =>
          normaliseText(button.textContent ?? ''),
        ),
      )}`,
  );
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
 * Height estimate for a tap target from its classes: an explicit `min-h-*`/`h-*` of at least
 * 44 px, else vertical padding plus a conservative 20 px line box (the same estimator the F03
 * suite uses, so the two features are measured identically).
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

/** Controls whose classes cannot prove a ≥ 44 px tap target (REQ-F04-10 / roadmap M1). */
export function tapTargetViolations(container: HTMLElement): string[] {
  return [...container.querySelectorAll<HTMLElement>('button, input, select, textarea, a')]
    .filter((element) => !(element instanceof HTMLInputElement && element.type === 'hidden'))
    .filter((element) => tapTargetHeightPx(element.getAttribute('class')) < 44)
    .map((element) => {
      const label = normaliseText(
        element instanceof HTMLButtonElement
          ? (element.textContent ?? '')
          : (element.getAttribute('aria-label') ?? element.getAttribute('id') ?? element.tagName),
      );

      return `${element.tagName.toLowerCase()} "${label}" (${String(
        tapTargetHeightPx(element.getAttribute('class')),
      )}px)`;
    });
}

/**
 * Fixed widths above 320 px in rendered markup: 375 px must work from fluid classes, not from a
 * width that cannot shrink (card §Required Test Coverage, AC-F04-11).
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
/* Network / storage / console tripwires (AGENTS, AC-F04-12)                  */
/* -------------------------------------------------------------------------- */

export interface PrivacyTripwires {
  /** Any network primitive the UI touched, in order (`fetch`, `xhr`, `sendBeacon`, …). */
  readonly networkCalls: string[];
  /** Any Web Storage call the UI made. */
  readonly storageCalls: string[];
  /** Everything written to the console, as `"<method>: <text>"`. */
  readonly consoleCalls: string[];
  restore(): void;
}

/**
 * Install recording tripwires around every network, storage and console surface the manual-entry
 * flow must never use (AGENTS: training data never leaves the device and is never logged).
 *
 * A network call does not merely get recorded, it throws: the criterion is "no network call of
 * any kind", so a suite must fail loudly rather than continue on a mocked answer.
 */
export function installPrivacyTripwires(): PrivacyTripwires {
  const networkCalls: string[] = [];
  const storageCalls: string[] = [];
  const consoleCalls: string[] = [];
  const restorers: (() => void)[] = [];

  const trip = (sink: string[], name: string, message: string): never => {
    sink.push(name);
    throw new Error(`${message} (${name}) is forbidden in the offline manual-entry flow`);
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

  const openSpy = vi.spyOn(XMLHttpRequest.prototype, 'open').mockImplementation(() => {
    networkCalls.push('xhr');
  });
  restorers.push(() => {
    openSpy.mockRestore();
  });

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
 * React 19 prints an `act(...)` advisory when a state update lands outside an `act` scope, which
 * is about the test harness and not about the app logging health data. Every other console line
 * stays in the claim, so a single `console.log(activity)` still fails the test.
 */
export function appConsoleCalls(consoleCalls: readonly string[]): string[] {
  return consoleCalls.filter(
    (call) => !/not wrapped in act|IS_REACT_ACT_ENVIRONMENT|ReactDOMTestUtils\.act/i.test(call),
  );
}
