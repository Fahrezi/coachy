/**
 * The browser hand-off for the generated `.ics` file (F02, REQ-F02-3, DR-122 item 11).
 *
 * Builds a `text/calendar;charset=utf-8` Blob from the local string, creates an object URL,
 * clicks one temporary `<a download>` and revokes the URL — the same shape as the Settings JSON
 * export. No network, no storage write, no logging; a missing object-URL API or any browser
 * failure returns `false` so the UI never claims the file was saved and no throw escapes.
 */
export interface IcsDownloadPayload {
  readonly filename: string;
  readonly content: string;
}

export function downloadIcsText(payload: IcsDownloadPayload): boolean {
  try {
    if (typeof document === 'undefined' || typeof URL === 'undefined') {
      return false;
    }

    if (typeof URL.createObjectURL !== 'function' || typeof Blob === 'undefined') {
      return false;
    }

    const blob = new Blob([payload.content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    try {
      const link = document.createElement('a');
      link.href = url;
      link.download = payload.filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      link.remove();
    } finally {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(url);
      }
    }

    return true;
  } catch {
    return false;
  }
}
