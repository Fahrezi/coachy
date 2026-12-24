/**
 * F02 — loading, error-with-Retry and recovery states on onboarding and Fitness
 * (AC-F02-11; REQ-F02-12; DR-110 A).
 *
 * The in-memory adapter gates its first read with a deferred promise, fails it
 * with a secret error, then recovers when Retry is pressed: the loading line is
 * translated, the error is a role="alert" with a Retry button and never leaks
 * the raw error, and the screen becomes usable after Retry.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';
import { WIZARD_NOW, createMemoryAdapter, makeTestServices } from './f02-fixtures';
import { alertTexts, findButton, hasControl, mainText, renderAppAt } from './f02-dom';

function deferred(): { promise: Promise<void>; resolve: () => void } {
  let resolve: () => void = () => undefined;
  const promise = new Promise<void>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('REQ-F02-12 — onboarding loading, error and Retry', () => {
  it('shows loading, then a translated alert with Retry, then recovers to step 1', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    const gate = deferred();
    adapter.setLoadGate(gate.promise, true);

    renderAppAt('/onboarding', services);

    await waitFor(() => {
      if (!mainText().includes(UI_TRANSLATION_EN.states.loading)) {
        throw new Error('onboarding did not show its loading line');
      }
    });
    gate.resolve();

    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('onboarding error alert did not appear');
    });
    expect(mainText()).not.toContain('storage offline');
    const retry = findButton(/retry/i);

    adapter.setLoadGate(null, false);
    fireEvent.click(retry);

    await waitFor(() => {
      if (!hasControl(/target time|goal time|target distance/i)) {
        throw new Error('onboarding did not recover after Retry');
      }
      if (alertTexts().length > 0) throw new Error('error alert remained after Retry');
    });
  });
});

describe('REQ-F02-12 — Fitness loading, error and Retry', () => {
  it('shows loading, then an alert with Retry, then recovers to the empty state', async () => {
    const adapter = createMemoryAdapter();
    const services = makeTestServices(adapter.adapter, WIZARD_NOW);
    const gate = deferred();
    adapter.setLoadGate(gate.promise, true);

    renderAppAt('/fitness', services);

    await waitFor(() => {
      if (!mainText().includes(UI_TRANSLATION_EN.states.loading)) {
        throw new Error('Fitness did not show its loading line');
      }
    });
    gate.resolve();

    await waitFor(() => {
      if (alertTexts().length === 0) throw new Error('Fitness error alert did not appear');
    });
    expect(mainText()).not.toContain('storage offline');
    const retry = findButton(/retry/i);

    adapter.setLoadGate(null, false);
    fireEvent.click(retry);

    await waitFor(() => {
      if (mainText().includes(UI_TRANSLATION_EN.states.loading)) {
        throw new Error('Fitness still loading after Retry');
      }
      if (alertTexts().length > 0) throw new Error('Fitness alert remained after Retry');
      if (hasControl(/longest.*run/i)) throw new Error('unexpected form for empty records');
      if (mainText().trim().length === 0) throw new Error('Fitness rendered nothing after Retry');
    });
  });
});
