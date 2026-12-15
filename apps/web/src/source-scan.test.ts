import { describe, expect, it } from 'vitest';

/**
 * Source scans for the invariants that must hold for every non-test file under
 * `apps/web/src`: no network or storage access, no console output, no external
 * origins, no HTML injection, and a fluid (375 px safe) layout.
 */
const rawFiles = import.meta.glob<string>(['./**/*.{ts,tsx,css}', '!./**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

const entries = Object.entries(rawFiles).sort(([left], [right]) => left.localeCompare(right));

function filesMatching(pattern: RegExp): string[] {
  return entries.filter(([, source]) => pattern.test(source)).map(([path]) => path);
}

const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];

function pixelWidthsAbove320(): string[] {
  const offenders: string[] = [];

  for (const [path, source] of entries) {
    for (const pattern of PX_WIDTH_PATTERNS) {
      for (const match of source.matchAll(pattern)) {
        const px = Number.parseInt(match[1] ?? '', 10);
        if (Number.isFinite(px) && px > 320) {
          offenders.push(`${path}: ${match[0]}`);
        }
      }
    }
  }

  return offenders;
}

describe('web source invariants', () => {
  it('scans the whole web source tree', () => {
    const paths = entries.map(([path]) => path);

    expect(paths).toContain('./main.tsx');
    expect(paths).toContain('./App.tsx');
    expect(paths).toContain('./index.css');
    expect(paths).toContain('./components/AppShell.tsx');
    expect(paths).toContain('./routes/HomePage.tsx');
    expect(paths).toContain('./routes/PlanPage.tsx');
    expect(paths).toContain('./routes/ReviewsPage.tsx');
    expect(paths).toContain('./routes/SettingsPage.tsx');
    expect(paths).toContain('./routes/NotFoundPage.tsx');
  });

  it('contains no network access outside the health client', () => {
    const offenders = entries
      .filter(([path]) => path !== './api/health.ts')
      .filter(([, source]) => /\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon/.test(source))
      .map(([path]) => path);

    expect(offenders).toStrictEqual([]);
  });

  it('the health client is the only fetch call site and uses no other transport', () => {
    const health = entries.find(([path]) => path === './api/health.ts')?.[1] ?? '';

    expect(health).toContain("'/api/health'");
    expect(health).toMatch(/\bfetch\(/);
    expect(health).not.toMatch(/XMLHttpRequest|WebSocket|sendBeacon/);
  });

  it('contains no browser storage access', () => {
    expect(filesMatching(/localStorage|sessionStorage|indexedDB|document\.cookie/)).toStrictEqual(
      [],
    );
  });

  it('contains no console output', () => {
    expect(filesMatching(/\bconsole\./)).toStrictEqual([]);
  });

  it('contains no HTML injection surface', () => {
    expect(
      filesMatching(/dangerouslySetInnerHTML|\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML/),
    ).toStrictEqual([]);
  });

  it('contains no external origin', () => {
    expect(filesMatching(/https?:\/\/|\/\/cdn|\/\/unpkg|\/\/fonts\./i)).toStrictEqual([]);
  });

  it('contains no fixed width above 320 px', () => {
    expect(pixelWidthsAbove320()).toStrictEqual([]);
  });

  it('gives the nav links a tap target of at least 44 px', () => {
    const shell = entries.find(([path]) => path === './components/AppShell.tsx')?.[1] ?? '';

    expect(shell).toMatch(/min-h-11|min-h-\[44px\]|min-h-\[2\.75rem\]/);
  });

  it('renders nav labels as static JSX text', () => {
    const shell = entries.find(([path]) => path === './components/AppShell.tsx')?.[1] ?? '';

    for (const label of ['Home', 'Plan', 'Reviews', 'Settings']) {
      expect(shell).toContain(`label: '${label}'`);
    }
    expect(shell).not.toMatch(/\{[^}]*dangerously/);
  });
});
