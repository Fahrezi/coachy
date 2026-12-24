/**
 * Phase 10 F02 — browser download hand-off acceptance (AC-F02-2, AC-F02-5; REQ-F02-3;
 * DR-122 item 11).
 *
 * jsdom has no real browser download, so the exact Blob/anchor path is observed through
 * a spy: `text/calendar;charset=utf-8`, the stale-proof object URL, one temporary
 * `a[download]` click and one revoke. The missing and throwing object-URL cases return
 * `false` without escaping a throw.
 */
/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { downloadIcsText } from '../../../apps/web/src/calendar/downloadIcs';
import { ICS_FILENAME, ICS_MIME } from './f02-fixtures';
import { cleanup, installDownloadSpy, readBlobText, type DownloadSpy } from './f02-dom';

const CONTENT = 'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nEND:VCALENDAR\r\n';
let spies: DownloadSpy[] = [];

function spyOnDownload(options: Parameters<typeof installDownloadSpy>[0] = {}): DownloadSpy {
  const spy = installDownloadSpy(options);
  spies.push(spy);
  return spy;
}

afterEach(() => {
  for (const spy of [...spies].reverse()) {
    spy.restore();
  }
  spies = [];
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-2 — text/calendar Blob, filename, object URL, temporary anchor and revoke', () => {
  it('hands the content to the browser as running-coach-plan.ics with the calendar MIME type', async () => {
    const spy = spyOnDownload({ url: 'blob:f02-calendar-test' });

    const result = downloadIcsText({ filename: ICS_FILENAME, content: CONTENT });

    expect(result).toBe(true);
    expect(spy.blobs).toHaveLength(1);
    expect(spy.urls).toEqual(['blob:f02-calendar-test']);
    expect(spy.revoked).toEqual(['blob:f02-calendar-test']);
    expect(spy.clicks).toEqual([
      {
        href: 'blob:f02-calendar-test',
        download: ICS_FILENAME,
        rel: 'noopener',
      },
    ]);

    const blob = spy.blobs[0] as Blob;
    expect(blob.type).toBe(ICS_MIME);
    expect(blob.type).toBe('text/calendar;charset=utf-8');
    expect(await readBlobText(blob)).toBe(CONTENT);
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('uses a fresh object URL per call and revokes each one', () => {
    const spy = spyOnDownload();

    expect(downloadIcsText({ filename: ICS_FILENAME, content: CONTENT })).toBe(true);
    expect(downloadIcsText({ filename: ICS_FILENAME, content: CONTENT })).toBe(true);

    expect(spy.blobs).toHaveLength(2);
    expect(spy.urls).toHaveLength(2);
    expect(new Set(spy.urls).size).toBe(2);
    expect(spy.revoked).toEqual(spy.urls);
    expect(spy.clicks.map((click) => click.download)).toEqual([ICS_FILENAME, ICS_FILENAME]);
  });
});

describe('AC-F02-5 — missing or failing object-URL API never claims success', () => {
  it('returns false with no Blob, anchor or revoke when URL.createObjectURL is unavailable', () => {
    const spy = spyOnDownload({ available: false });

    expect(downloadIcsText({ filename: ICS_FILENAME, content: CONTENT })).toBe(false);
    expect(spy.blobs).toHaveLength(0);
    expect(spy.urls).toHaveLength(0);
    expect(spy.revoked).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('returns false without throwing when the browser object-URL call fails', () => {
    const spy = spyOnDownload({ throwOnCreate: true });

    expect(() => downloadIcsText({ filename: ICS_FILENAME, content: CONTENT })).not.toThrow();
    expect(downloadIcsText({ filename: ICS_FILENAME, content: CONTENT })).toBe(false);
    expect(spy.blobs).toHaveLength(0);
    expect(spy.urls).toHaveLength(0);
    expect(spy.clicks).toHaveLength(0);
  });
});
