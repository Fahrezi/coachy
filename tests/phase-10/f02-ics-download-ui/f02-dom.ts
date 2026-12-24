/**
 * Phase 10 F02 — jsdom driver helpers for the `.ics` download UI acceptance suites.
 *
 * The Phase 10 Vitest runner is left untouched (QA config is out of scope for this
 * authoring pass), so the React and Testing Library packages are imported from the
 * one `apps/web` installation by file path; the app itself still resolves its own
 * imports to the same modules. No test replaces a production module.
 */
import * as reactNamespace from '../../../apps/web/node_modules/react/index.js';
import * as rtlNamespace from '../../../apps/web/node_modules/@testing-library/react/dist/index.js';

import PlanPage from '../../../apps/web/src/routes/PlanPage';
import SettingsPage from '../../../apps/web/src/routes/SettingsPage';
import type { AppServices } from '../../../apps/web/src/app/services';
import type { ImportServices } from '../../../apps/web/src/import/services';

const react =
  (reactNamespace as unknown as { default?: typeof reactNamespace }).default ?? reactNamespace;
const rtl = (rtlNamespace as unknown as { default?: typeof rtlNamespace }).default ?? rtlNamespace;

export const createElement = react.createElement;
export const { cleanup, fireEvent, render, screen, waitFor, within } = rtl;

/** Render the real `/plan` page with both injected service seams. */
export function renderPlanPage(appServices: AppServices, importServices: ImportServices) {
  return render(createElement(PlanPage, { services: importServices, appServices }));
}

/** Render the real `/settings` page with injected app services. */
export function renderSettingsPage(services: AppServices) {
  return render(createElement(SettingsPage, { services }));
}

export function clean(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

export function bodyText(): string {
  return clean(document.body.textContent);
}

export function statusTexts(root: ParentNode = document.body): string[] {
  return Array.from(root.querySelectorAll('[role="status"]'))
    .map((element) => clean(element.textContent))
    .filter((text) => text.length > 0);
}

export function alertTexts(root: ParentNode = document.body): string[] {
  return Array.from(root.querySelectorAll('[role="alert"]'))
    .map((element) => clean(element.textContent))
    .filter((text) => text.length > 0);
}

export function findStatusWith(root: ParentNode, text: string): HTMLElement | null {
  const match = Array.from(root.querySelectorAll<HTMLElement>('[role="status"]')).find((element) =>
    clean(element.textContent).includes(text),
  );

  return match ?? null;
}

export function readBlobText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

export async function flush(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

export interface AnchorClick {
  readonly href: string | null;
  readonly download: string | null;
  readonly rel: string | null;
}

export interface DownloadSpy {
  readonly blobs: Blob[];
  readonly urls: string[];
  readonly revoked: string[];
  readonly clicks: AnchorClick[];
  restore(): void;
}

export interface DownloadSpyOptions {
  /** `false` removes `URL.createObjectURL`/`revokeObjectURL` (absent API). */
  readonly available?: boolean;
  /** `true` makes `URL.createObjectURL` throw, exercising the no-throw path. */
  readonly throwOnCreate?: boolean;
  readonly url?: string;
}

function restoreProperty(
  target: object,
  key: string,
  descriptor: PropertyDescriptor | undefined,
): void {
  if (descriptor === undefined) {
    delete (target as Record<string, unknown>)[key];
  } else {
    Object.defineProperty(target, key, descriptor);
  }
}

/** Spy the Blob/object-URL/anchor path the browser download uses. */
export function installDownloadSpy(options: DownloadSpyOptions = {}): DownloadSpy {
  const blobs: Blob[] = [];
  const urls: string[] = [];
  const revoked: string[] = [];
  const clicks: AnchorClick[] = [];
  const originalCreate = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
  const originalRevoke = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
  const originalClick = HTMLAnchorElement.prototype.click;

  const create = (blob: Blob): string => {
    if (options.throwOnCreate === true) {
      throw new Error('object URL failed raw');
    }

    blobs.push(blob);
    const value = options.url ?? `blob:f02-calendar-${blobs.length}`;
    urls.push(value);
    return value;
  };

  const revoke = (url: string): void => {
    revoked.push(url);
  };

  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: options.available === false ? undefined : create,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: options.available === false ? undefined : revoke,
  });
  HTMLAnchorElement.prototype.click = function clickSpy(this: HTMLAnchorElement): void {
    clicks.push({
      href: this.getAttribute('href'),
      download: this.getAttribute('download'),
      rel: this.getAttribute('rel'),
    });
  };

  return {
    blobs,
    urls,
    revoked,
    clicks,
    restore() {
      restoreProperty(URL, 'createObjectURL', originalCreate);
      restoreProperty(URL, 'revokeObjectURL', originalRevoke);
      HTMLAnchorElement.prototype.click = originalClick;
    },
  };
}

/** Fixed-width classes above 320 px (the 375 px contract, AC-F02-8). */
export function fixedWidthOffenders(container: HTMLElement): string[] {
  const offenders: string[] = [];
  const html = container.innerHTML;

  for (const match of html.matchAll(/\b(?:min-|max-)?w-\[(\d+)px\]/g)) {
    const pixels = Number(match[1]);

    if (Number.isFinite(pixels) && pixels > 320) {
      offenders.push(match[0]);
    }
  }

  if (/\bw-screen\b|\bmin-w-screen\b/.test(html)) {
    offenders.push('w-screen');
  }

  if (container.querySelector('[style*="width"]') !== null) {
    offenders.push('inline width');
  }

  return offenders;
}

/** Interactive controls whose classes do not guarantee a 44 px target. */
export function tapTargetOffenders(container: HTMLElement): string[] {
  const offenders: string[] = [];
  const targets = Array.from(
    container.querySelectorAll<HTMLElement>(
      'button, a, select, textarea, input:not([type="hidden"])',
    ),
  );

  for (const target of targets) {
    if (target.closest('[hidden]') !== null) {
      continue;
    }

    const className = [
      target.className,
      target.parentElement?.className ?? '',
      target.closest('label')?.className ?? '',
    ].join(' ');

    if (!/(?:^|\s)(?:min-h-11|h-11)(?:\s|$)/.test(className)) {
      offenders.push(`<${target.tagName.toLowerCase()} class="${target.className}">`);
    }
  }

  return offenders;
}

/** The accessible name Testing Library computes for a button-like control. */
export function accessibleText(element: Element): string {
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
    [labelText, element.getAttribute('aria-label') ?? '', labelledByText, element.textContent ?? '']
      .filter((part) => part.length > 0)
      .join(' '),
  );
}
