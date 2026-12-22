/**
 * @vitest-environment jsdom
 *
 * F03 — the injected import services (REQ-F03-3, DR-74 §C).
 *
 * `ImportServicesProvider` / `useImportServices()` are the seam that makes the import
 * UI testable without a real `Worker` or IndexedDB: components never construct a
 * worker, an adapter or a clock themselves, they read all four services
 * (`store`, `parseFile`, `now`, `timeZone`) from the context.
 */
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';

import { useImportServices, type ImportServices } from '../../../apps/web/src/import/services';
import { createHarness, FIXED_NOW, FIXED_TIME_ZONE } from './f03-fakes';
import { renderWithServices, servicesElement } from './f03-dom';

let captured: ImportServices | null = null;

function ServicesProbe(): ReactElement {
  const services = useImportServices();
  captured = services;

  return (
    <ul>
      <li data-field="now">{services.now()}</li>
      <li data-field="timeZone">{services.timeZone}</li>
      <li data-field="saveActivity">{typeof services.store.saveActivity}</li>
      <li data-field="listActivities">{typeof services.store.listActivities}</li>
      <li data-field="parseFile">{typeof services.parseFile}</li>
    </ul>
  );
}

function fieldText(container: HTMLElement, field: string): string {
  return container.querySelector(`[data-field="${field}"]`)?.textContent ?? '';
}

describe('REQ-F03-3 — ImportServicesProvider supplies exactly the injected services', () => {
  it('gives descendants the injected store, parseFile, clock and timezone, unchanged across rerenders', () => {
    captured = null;
    const harness = createHarness();
    const view = renderWithServices(harness.services, <ServicesProbe />);

    expect(fieldText(view.container, 'now')).toBe(FIXED_NOW);
    expect(fieldText(view.container, 'timeZone')).toBe(FIXED_TIME_ZONE);
    expect(fieldText(view.container, 'saveActivity')).toBe('function');
    expect(fieldText(view.container, 'listActivities')).toBe('function');
    expect(fieldText(view.container, 'parseFile')).toBe('function');

    // The doubles are handed through by identity, so a suite asserts on the very
    // store/parse double it injected (nothing wraps or copies the services).
    expect(captured?.store).toBe(harness.store);
    expect(captured?.parseFile).toBe(harness.parser.parseFile);

    view.rerender(servicesElement(harness.services, <ServicesProbe />));

    // A rerender must not mint a fresh clock or store: the same identities survive, so
    // a consumer can safely depend on `services`.
    expect(captured?.store).toBe(harness.store);
    expect(captured?.now).toBe(harness.services.now);
    expect(fieldText(view.container, 'timeZone')).toBe(FIXED_TIME_ZONE);
  });
});
