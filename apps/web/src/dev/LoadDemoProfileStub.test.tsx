import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import LoadDemoProfileStub from './LoadDemoProfileStub';

const MARKER_KEY = 'coach.dev.demoProfileStub';
const BUTTON_LABEL = 'Load demo profile';
const CONFIRMATION = 'Demo profile stub loaded — placeholder only, no training data';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('LoadDemoProfileStub happy path (REQ-F06-1, REQ-F06-2)', () => {
  it('renders exactly one button with the exact label and no confirmation before click', () => {
    render(<LoadDemoProfileStub />);

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0]?.textContent).toBe(BUTTON_LABEL);
    expect(screen.queryByText(CONFIRMATION)).toBeNull();
    expect(localStorage.length).toBe(0);
  });

  it('click writes the exact localStorage marker and shows the exact confirmation text', () => {
    render(<LoadDemoProfileStub />);

    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));

    expect(localStorage.getItem(MARKER_KEY)).toBe('1');
    expect(localStorage.length).toBe(1);
    const keys = Array.from({ length: localStorage.length }, (_, index) => localStorage.key(index));
    expect(keys).toStrictEqual([MARKER_KEY]);
    expect(screen.getAllByText(CONFIRMATION)).toHaveLength(1);
    expect(screen.getByRole('button', { name: BUTTON_LABEL })).toBeTruthy();
  });

  it('uses a plain button element that cannot submit a form', () => {
    render(<LoadDemoProfileStub />);

    const button = screen.getByRole('button', { name: BUTTON_LABEL });
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
  });
});

describe('LoadDemoProfileStub boundaries', () => {
  it('clicking twice keeps the marker at "1" and shows the confirmation exactly once', () => {
    render(<LoadDemoProfileStub />);
    const button = screen.getByRole('button', { name: BUTTON_LABEL });

    fireEvent.click(button);
    fireEvent.click(button);

    expect(localStorage.getItem(MARKER_KEY)).toBe('1');
    expect(localStorage.length).toBe(1);
    expect(screen.getAllByText(CONFIRMATION)).toHaveLength(1);
  });

  it('behaves the same when the marker already holds "1" before render', () => {
    localStorage.setItem(MARKER_KEY, '1');

    render(<LoadDemoProfileStub />);

    expect(screen.queryByText(CONFIRMATION)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));
    expect(localStorage.getItem(MARKER_KEY)).toBe('1');
    expect(localStorage.length).toBe(1);
    expect(screen.getAllByText(CONFIRMATION)).toHaveLength(1);
  });

  it('never reads, removes, clears or parses storage', () => {
    const getItemSpy = vi.spyOn(Storage.prototype, 'getItem');
    const removeItemSpy = vi.spyOn(Storage.prototype, 'removeItem');
    const clearSpy = vi.spyOn(Storage.prototype, 'clear');
    const parseSpy = vi.spyOn(JSON, 'parse');

    render(<LoadDemoProfileStub />);
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));

    expect(getItemSpy).not.toHaveBeenCalled();
    expect(removeItemSpy).not.toHaveBeenCalled();
    expect(clearSpy).not.toHaveBeenCalled();
    expect(parseSpy).not.toHaveBeenCalled();
  });
});

describe('LoadDemoProfileStub failure modes', () => {
  it('a throwing localStorage.setItem does not crash the page or leak raw error text', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError: secret-token-123', 'QuotaExceededError');
    });

    render(<LoadDemoProfileStub />);
    const button = screen.getByRole('button', { name: BUTTON_LABEL });

    expect(() => {
      fireEvent.click(button);
    }).not.toThrow();

    expect(screen.getByRole('button', { name: BUTTON_LABEL })).toBeTruthy();
    expect(screen.queryByText(/QuotaExceeded|secret-token|Error/i)).toBeNull();
  });
});

describe('LoadDemoProfileStub security, privacy and layout', () => {
  it('render and repeated clicks call no console.* and no fetch', () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    render(<LoadDemoProfileStub />);
    const button = screen.getByRole('button', { name: BUTTON_LABEL });
    fireEvent.click(button);
    fireEvent.click(button);

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('renders only static text: no script, link, image, table or inline host element', () => {
    const { container } = render(<LoadDemoProfileStub />);
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('table')).toBeNull();
    expect(container.querySelector('[dangerouslysetinnerhtml]')).toBeNull();
    expect(container.innerHTML).not.toContain('<script');
  });

  it('375 px: adds no fixed width above 320 px and no inline style', () => {
    const { container } = render(<LoadDemoProfileStub />);
    fireEvent.click(screen.getByRole('button', { name: BUTTON_LABEL }));

    for (const element of container.querySelectorAll<HTMLElement>('*')) {
      expect(element.getAttribute('style')).toBeNull();
      expect(element.className).not.toMatch(/\bw-\[(\d+)px\]/);
    }
  });
});
