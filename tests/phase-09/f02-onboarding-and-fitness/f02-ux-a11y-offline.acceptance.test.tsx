/**
 * F02 — UX, accessibility, offline and no-AI acceptance
 * (AC-F02-7/11; REQ-F02-8/12; DR-110 E/F; Review §4).
 *
 * - steps 7-9 are absent and exactly one static note explains why;
 * - every step and Save plan makes zero network calls and logs nothing;
 * - 375 px hygiene and ≥44 px targets on onboarding and Fitness;
 * - labels, native keyboard-focusable controls, role="alert" messages and
 *   text-only meaning (never colour alone).
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { WIZARD_NOW, createMemoryAdapter, makeTestServices, seedOwnerState } from './f02-fixtures';
import {
  accessibleLabel,
  advanceToStep,
  alertTexts,
  findButton,
  hasControl,
  mainEl,
  mainText,
  renderAppAt,
  waitForStep,
} from './f02-dom';

const STATIC_NOTE = 'Drive sync, Calendar and the AI coach are not part of this build.';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-7 — steps 7-9 are absent and the single static note is present', () => {
  it('ends the wizard with exactly one static note and no Drive/Calendar/AI control or route', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    const { container } = renderAppAt('/onboarding', services);
    await waitForStep(1);
    await advanceToStep(6, services);
    await waitForStep(6);

    const text = mainText();
    const occurrences = text.split(STATIC_NOTE).length - 1;
    expect(occurrences).toBe(1);
    expect(text).not.toMatch(/\bstep\s*[7-9]\b/i);
    expect(text).not.toMatch(/google\s+drive|google\s+calendar|drive\.google|calendar\.google/i);
    expect(text).not.toMatch(/gateway|openai|api[ _-]?key|provider key/i);

    const interactive = Array.from(
      container.querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
    );
    for (const element of interactive) {
      const name = `${accessibleLabel(element)} ${element.textContent ?? ''}`;
      expect(name, `unexpected control: ${name}`).not.toMatch(
        /\b(?:ai coach|google drive|google calendar|drive sync)\b/i,
      );
    }
    for (const anchor of Array.from(container.querySelectorAll<HTMLAnchorElement>('a'))) {
      expect(anchor.getAttribute('href') ?? '').not.toMatch(/\/(?:ai|coach|drive|calendar)\b/i);
    }
    expect(container.querySelectorAll('[data-ai], [data-coach]')).toHaveLength(0);
  });
});

describe('REQ-F02-12 — offline: no network call and no console output across the wizard', () => {
  it('walks all six steps and saves the plan with zero fetch calls and no console output', async () => {
    const fetchMock = vi.fn(async () => {
      throw new Error('network is forbidden in F02');
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    renderAppAt('/onboarding', services);

    await waitForStep(1);
    await advanceToStep(6, services);
    await waitForStep(6);
    fireEvent.click(findButton(/save plan/i));
    await waitFor(() => {
      if (adapter.rows('plans').length !== 1) throw new Error('plan was not saved');
    });

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F02-11 — 375 px layout and ≥ 44 px targets', () => {
  function expectViewportHygiene(container: HTMLElement): void {
    const widths = Array.from(container.innerHTML.matchAll(/\b(?:min-|max-)?w-\[(\d{3,})px\]/g));
    for (const match of widths) {
      const pixels = Number(match[1]);
      expect(pixels, `fixed width ${pixels}px does not fit 375px`).toBeLessThanOrEqual(375);
    }
    expect(container.innerHTML).not.toMatch(/\bw-screen\b|\bmin-w-screen\b/);
    expect(container.querySelector('[style*="width"]')).toBeNull();

    const targets = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button, a, input:not([type="checkbox"]):not([type="radio"]), select',
      ),
    );
    for (const target of targets) {
      if (target.closest('[hidden]') !== null) continue;
      const className = [
        target.className,
        target.parentElement?.className ?? '',
        target.closest('label')?.className ?? '',
      ].join(' ');
      expect(
        /(?:^|\s)(?:min-h-11|h-11)(?:\s|$)/.test(className),
        `target below 44 px: <${target.tagName.toLowerCase()} class="${target.className}">`,
      ).toBe(true);
    }
    expect(container.querySelector('[style*="width"]')).toBeNull();
  }

  it('keeps onboarding step 1 and the Fitness screen free of fixed wide layouts and under-44 px targets', async () => {
    const onboarding = createMemoryAdapter();
    const onboardingServices = makeTestServices(onboarding.adapter, WIZARD_NOW);
    const first = renderAppAt('/onboarding', onboardingServices);
    await waitForStep(1);
    expectViewportHygiene(first.container);
    expect(findButton(/^\s*continue\b/i).className).toMatch(/(?:^|\s)(?:min-h-11|h-11)(?:\s|$)/);
    cleanup();

    const fitness = createMemoryAdapter();
    seedOwnerState(fitness);
    const fitnessServices = makeTestServices(fitness.adapter, WIZARD_NOW);
    const second = renderAppAt('/fitness', fitnessServices);
    await waitFor(() => {
      if (!hasControl(/longest.*run/i)) throw new Error('Fitness form did not load');
    });
    expectViewportHygiene(second.container);
  });
});

describe('AC-F02-11 — labels, native keyboard controls and text error meaning', () => {
  it('labels every form control, keeps controls keyboard focusable and exposes validation as role="alert" text', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    const { container } = renderAppAt('/onboarding', services);
    await waitForStep(1);

    const controls = Array.from(
      mainEl().querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        'input, select, textarea',
      ),
    ).filter((control) => control.getAttribute('type') !== 'hidden');
    expect(controls.length).toBeGreaterThan(0);
    for (const control of controls) {
      const labels = control.labels;
      const labelText =
        labels !== null && labels !== undefined && labels.length > 0
          ? Array.from(labels)
              .map((label) => label.textContent ?? '')
              .join(' ')
              .trim()
          : '';
      const ariaText = `${control.getAttribute('aria-label') ?? ''} ${
        control.getAttribute('aria-labelledby') === null
          ? ''
          : (control
              .getAttribute('aria-labelledby')
              ?.split(/\s+/)
              .map((id) => document.getElementById(id)?.textContent ?? '')
              .join(' ') ?? '')
      }`.trim();
      expect(
        `${labelText} ${ariaText}`.trim().length,
        `unlabeled control <${control.tagName.toLowerCase()} id="${control.id}" name="${control.name}">`,
      ).toBeGreaterThan(0);
      expect(control.tabIndex).toBeGreaterThanOrEqual(0);
    }

    const buttons = Array.from(mainEl().querySelectorAll<HTMLButtonElement>('button'));
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of buttons) {
      expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      expect(button.textContent?.trim().length ?? 0).toBeGreaterThan(0);
    }
    expect(container.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    for (const element of Array.from(
      container.querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
    )) {
      expect(element.getAttribute('tabindex'), 'tabindex=-1 removes keyboard access').not.toBe(
        '-1',
      );
    }

    const next = findButton(/^\s*continue\b/i);
    next.focus();
    expect(document.activeElement).toBe(next);

    fireEvent.click(next);
    const alert = await waitFor(() => {
      const alerts = alertTexts();
      if (alerts.length === 0) throw new Error('expected role="alert" validation text');
      return alerts.join(' ');
    });
    expect(alert.trim().length).toBeGreaterThan(0);
    expect(alert).not.toMatch(/undefined|\[object Object\]|RangeError/i);
  });
});
