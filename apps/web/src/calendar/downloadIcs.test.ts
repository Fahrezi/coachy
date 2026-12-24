import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadIcsText } from './downloadIcs';

function readBlob(blob: Blob): Promise<string> {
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

afterEach(() => {
  vi.restoreAllMocks();
});

describe('downloadIcsText', () => {
  it('creates a text/calendar blob, clicks a temporary download link and revokes the URL', async () => {
    const blobs: Blob[] = [];
    const createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return 'blob:ics-test';
    });
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });

    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);
    const created: HTMLAnchorElement[] = [];
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation(((
      tagName: string,
      options?: ElementCreationOptions,
    ) => {
      const element = originalCreateElement(tagName, options);
      if (tagName === 'a') {
        created.push(element as HTMLAnchorElement);
      }
      return element;
    }) as typeof document.createElement);

    const ok = downloadIcsText({
      filename: 'running-coach-plan.ics',
      content: 'BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n',
    });

    expect(ok).toBe(true);
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:ics-test');
    expect(click).toHaveBeenCalledTimes(1);
    expect(document.body.querySelector('a[download]')).toBeNull();
    const blob = blobs[0] as Blob;
    expect(blob.type).toBe('text/calendar;charset=utf-8');
    expect(await readBlob(blob)).toBe('BEGIN:VCALENDAR\r\nEND:VCALENDAR\r\n');
    expect(created[0]?.download).toBe('running-coach-plan.ics');
  });

  it('returns false without throwing when URL.createObjectURL is unavailable', () => {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    expect(downloadIcsText({ filename: 'running-coach-plan.ics', content: 'x' })).toBe(false);
  });
});
