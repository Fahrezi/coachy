import { cleanup, render, screen } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { StorageAdapter } from '@coach/storage';

import {
  AppServicesGate,
  AppServicesProvider,
  createBrowserAppServices,
  getBrowserAppServices,
  setBrowserAppServicesTimeZone,
  setBrowserAppServicesUnits,
  useAppServices,
  useDistanceUnits,
  useOptionalAppServices,
  type AppServices,
} from './services';

const NOW = '2026-12-06T05:00:00.000Z';

function fakeServices(): AppServices {
  return {
    adapter: {} as unknown as StorageAdapter,
    now: () => NOW,
    timeZone: 'Asia/Jakarta',
  };
}

function OptionalProbe(): ReactElement {
  const services = useOptionalAppServices();

  return <span data-testid="zone">{services === null ? 'none' : services.timeZone}</span>;
}

function RequiredProbe(): ReactElement {
  const services = useAppServices();

  return <span data-testid="zone">{services.timeZone}</span>;
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AppServices seam (REQ-F01-2, DR-110 A)', () => {
  it('useOptionalAppServices returns null without a provider', () => {
    render(<OptionalProbe />);

    expect(screen.getByTestId('zone').textContent).toBe('none');
  });

  it('the provider hands the exact services object to both hooks', () => {
    const services = fakeServices();

    render(
      <AppServicesProvider services={services}>
        <OptionalProbe />
        <RequiredProbe />
      </AppServicesProvider>,
    );

    expect(screen.getAllByTestId('zone').map((node) => node.textContent)).toStrictEqual([
      'Asia/Jakarta',
      'Asia/Jakarta',
    ]);
  });

  it('useAppServices throws outside a provider instead of building a store', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => render(<RequiredProbe />)).toThrow(
      'useAppServices must be used inside an AppServicesProvider',
    );

    errorSpy.mockRestore();
  });

  it('createBrowserAppServices builds a full services object without touching a render body', () => {
    const first = createBrowserAppServices();
    const second = createBrowserAppServices();

    expect(first).not.toBe(second);
    expect(first.timeZone).not.toBe('');
    expect(first.now()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    for (const method of ['read', 'write', 'list', 'delete', 'export', 'import', 'onChange']) {
      expect(typeof (first.adapter as unknown as Record<string, unknown>)[method]).toBe('function');
    }
  });

  it('getBrowserAppServices is a lazy singleton', () => {
    expect(getBrowserAppServices()).toBe(getBrowserAppServices());
  });

  it('AppServicesGate renders children from an explicit services prop', () => {
    render(
      <AppServicesGate services={fakeServices()}>
        <RequiredProbe />
      </AppServicesGate>,
    );

    expect(screen.getByTestId('zone').textContent).toBe('Asia/Jakarta');
  });

  it('AppServicesGate wires the browser singleton in an effect when no services are passed', async () => {
    render(
      <AppServicesGate>
        <RequiredProbe />
      </AppServicesGate>,
    );

    expect((await screen.findByTestId('zone')).textContent).not.toBe('');
  });

  it('setBrowserAppServicesTimeZone applies a non-empty zone and ignores an empty one', () => {
    setBrowserAppServicesTimeZone('Europe/Berlin');
    expect(createBrowserAppServices().timeZone).toBe('Europe/Berlin');

    setBrowserAppServicesTimeZone('');
    expect(createBrowserAppServices().timeZone).toBe('Europe/Berlin');
  });

  it('setBrowserAppServicesUnits applies metric or imperial and ignores other values', () => {
    setBrowserAppServicesUnits('imperial');
    expect(createBrowserAppServices().units).toBe('imperial');

    setBrowserAppServicesUnits('metric');
    expect(createBrowserAppServices().units).toBe('metric');

    setBrowserAppServicesUnits('yards' as never);
    expect(createBrowserAppServices().units).toBe('metric');
  });

  it('useDistanceUnits reads the provider units and defaults to metric', () => {
    function UnitsProbe(): ReactElement {
      return <span data-testid="units">{useDistanceUnits()}</span>;
    }

    const services = fakeServices();
    const { rerender } = render(<UnitsProbe />);
    expect(screen.getByTestId('units').textContent).toBe('metric');

    rerender(
      <AppServicesProvider services={{ ...services, units: 'imperial' }}>
        <UnitsProbe />
      </AppServicesProvider>,
    );
    expect(screen.getByTestId('units').textContent).toBe('imperial');
  });
});
