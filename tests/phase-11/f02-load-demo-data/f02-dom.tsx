/**
 * Phase 11 F02 — jsdom drivers and layout/a11y assertions for the "Load demo data" suites.
 *
 * The component and the real Settings page are rendered with injected `AppServices`; the
 * Phase 11 runner aliases React, React DOM and Testing Library to the one `apps/web` copy.
 * No production module is mocked.
 */
import { expect } from 'vitest';
import { render, waitFor } from '@testing-library/react';

import type { DemoDataCounts } from '@coach/shared';

import type { AppServices } from '../../../apps/web/src/app/services';
import LoadDemoDataButton from '../../../apps/web/src/demoData/LoadDemoDataButton';
import SettingsPage from '../../../apps/web/src/routes/SettingsPage';

export function renderDemoButton(services: AppServices): ReturnType<typeof render> {
  return render(<LoadDemoDataButton services={services} />);
}

export function renderSettingsPage(services: AppServices): ReturnType<typeof render> {
  return render(<SettingsPage services={services} />);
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

/**
 * Wait for the success status line reporting the loaded counts.
 *
 * The card's status example reports at least activities, run reviews and strength sessions
 * (`demoDatasetCounts` fields); the exact template wording is the translation file's.
 */
export async function waitForDemoCounts(
  root: ParentNode,
  counts: Pick<DemoDataCounts, 'activities' | 'runReviews' | 'strengthSessions'>,
): Promise<string> {
  let found: string | undefined;

  await waitFor(() => {
    found = statusTexts(root).find(
      (text) =>
        text.includes(String(counts.activities)) &&
        text.includes(String(counts.runReviews)) &&
        text.includes(String(counts.strengthSessions)) &&
        !/^loading/i.test(text),
    );
    expect(
      found,
      `no role="status" text with the demo counts; saw ${JSON.stringify(statusTexts(root))}`,
    ).toBeDefined();
  });

  return found ?? '';
}

/** The Demo data section scope: the closest `<section>` (else parent) around its h2. */
export function demoScopeOf(heading: HTMLElement): HTMLElement {
  const scope = heading.closest('section') ?? heading.parentElement;
  if (scope === null) {
    throw new Error('the Demo data heading has no section parent');
  }
  return scope as HTMLElement;
}

const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];

/** Fixed-width classes / inline widths above 320 px (the 375 px contract). */
export function fixedWidthOffenders(root: Element): string[] {
  const offenders: string[] = [];
  const html = `${root.className} ${root.innerHTML}`;

  for (const pattern of PX_WIDTH_PATTERNS) {
    for (const match of html.matchAll(pattern)) {
      const pixels = Number(match[1]);
      if (Number.isFinite(pixels) && pixels > 320) {
        offenders.push(match[0]);
      }
    }
  }

  if (/\bw-screen\b|\bmin-w-screen\b/.test(html)) {
    offenders.push('w-screen');
  }

  if (
    root.querySelector('[style*="width"]') !== null ||
    /style=\{\{[^}]*width/.test(root.innerHTML)
  ) {
    offenders.push('inline width');
  }

  return offenders;
}

const INTERACTIVE_SELECTOR = 'button, a, select, textarea, input:not([type="hidden"])';

/** Interactive controls whose classes do not guarantee a 44 px target (`min-h-11` / `h-11`). */
export function tapTargetOffenders(root: Element): string[] {
  const targets: HTMLElement[] = [];
  if (root instanceof HTMLElement && root.matches(INTERACTIVE_SELECTOR)) {
    targets.push(root);
  }
  targets.push(...Array.from(root.querySelectorAll<HTMLElement>(INTERACTIVE_SELECTOR)));

  const offenders: string[] = [];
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

const COLOR_CLASS =
  /(?:^|\s)(?:text|bg|border)-(?:slate|gray|zinc|neutral|stone|red|amber|orange|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|white|black)(?:-\d{2,3})?(?:\/\d+)?(?=\s|$)/;

/** Elements with a colour class (`text-slate-700`, `bg-white`, ...) that lack a `dark:` variant. */
export function coloredElementsMissingDark(root: Element): string[] {
  const nodes: Element[] = [root, ...Array.from(root.querySelectorAll('*'))];
  const offenders: string[] = [];

  for (const node of nodes) {
    const className = typeof node.className === 'string' ? node.className : '';
    if (className.length === 0) {
      continue;
    }
    if (COLOR_CLASS.test(className) && !className.includes('dark:')) {
      offenders.push(`<${node.tagName.toLowerCase()} class="${className}">`);
    }
  }
  return [...new Set(offenders)];
}
