import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import { MatchSummary } from './MatchSummary';
import type { SessionMatch } from './match';

function match(overrides: Partial<SessionMatch> = {}): SessionMatch {
  return {
    plannedSessionId: '01J000000000000000000000SA',
    weekNo: 1,
    date: '2026-01-05',
    title: 'Easy 10 km',
    plannedDistanceM: 10_000,
    status: 'done',
    activityIds: ['01J000000000000000000000AA'],
    ratio: 0.7,
    ...overrides,
  };
}

function fixedWidthViolations(markup: string): string[] {
  const findings: string[] = [];

  for (const element of markup.split('<')) {
    const className = /class="([^"]*)"/.exec(element)?.[1] ?? '';

    for (const token of className.split(/\s+/)) {
      const match = /^[\w-]*w-\[(\d+(?:\.\d+)?)px\]$/.exec(token);

      if (match !== null && Number(match[1]) > 320) {
        findings.push(token);
      }
    }
  }

  return findings;
}

afterEach(() => {
  cleanup();
});

describe('MatchSummary — one text row per planned session (REQ-F04-7)', () => {
  it('shows the four status words with the local date, the planned and the matched distance', () => {
    render(
      <MatchSummary
        matches={[
          match({ plannedSessionId: 'S_DONE', date: '2026-01-05', status: 'done', ratio: 0.7 }),
          match({
            plannedSessionId: 'S_PARTIAL',
            date: '2026-01-06',
            status: 'partial',
            ratio: 0.3,
          }),
          match({
            plannedSessionId: 'S_MISSED',
            date: '2026-01-07',
            status: 'missed',
            ratio: 0.2999,
            activityIds: [],
          }),
          match({ plannedSessionId: 'S_PLANNED', date: '2026-01-08', status: 'pending', ratio: 0 }),
        ]}
      />,
    );

    const rows = screen.getAllByRole('listitem').map((row) => row.textContent ?? '');

    expect(rows).toHaveLength(4);
    expect(rows[0]).toBe(
      '2026-01-05 · Easy 10 kmDone · 10.00 km planned · 7.00 km matched · (70%)',
    );
    expect(rows[1]).toContain('Partial');
    expect(rows[1]).toContain('3.00 km matched');
    expect(rows[1]).toContain('(30%)');
    expect(rows[2]).toContain('Missed');
    expect(rows[2]).toContain('(29%)');
    expect(rows[3]).toContain('Planned');
    expect(rows[3]).toContain('(0%)');
    expect(rows[2]).toContain('2026-01-07');
    expect(rows[2]).toContain('10.00 km planned');
  });

  it('omits the matched distance when the session plans no distance', () => {
    render(
      <MatchSummary matches={[match({ status: 'done', plannedDistanceM: 0, ratio: null })]} />,
    );

    const row = screen.getByRole('listitem').textContent ?? '';

    expect(row).toContain('Done');
    expect(row).toContain('0.00 km planned');
    expect(row).not.toContain('km matched');
  });

  it('renders an honest empty state instead of inventing sessions', () => {
    render(<MatchSummary matches={[]} />);

    expect(screen.queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByText('No planned sessions to match yet.')).toBeTruthy();
  });
});

describe('MatchSummary — layout and untrusted text', () => {
  it('renders no link, no table, no image and no fixed pixel width', () => {
    const { container } = render(
      <MatchSummary
        matches={[
          match({ status: 'done' }),
          match({ plannedSessionId: 'S2', status: 'missed', ratio: 0.1, activityIds: [] }),
        ]}
      />,
    );

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelectorAll('table')).toHaveLength(0);
    expect(container.querySelectorAll('img')).toHaveLength(0);
    expect(
      fixedWidthViolations(
        [...container.querySelectorAll('*')]
          .map((element) => `<div class="${element.getAttribute('class') ?? ''}">`)
          .join(''),
      ),
    ).toStrictEqual([]);
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('keeps a hostile session title as text', () => {
    const payload = '<script>alert(1)</script><img src=x onerror=alert(2)>';
    render(<MatchSummary matches={[match({ title: payload })]} />);

    expect(document.querySelectorAll('script')).toHaveLength(0);
    expect(document.querySelectorAll('img')).toHaveLength(0);
    expect(document.querySelectorAll('[onerror]')).toHaveLength(0);
    expect(screen.getByRole('listitem').textContent).toContain(payload);
  });

  it('keeps control characters in a title as text rather than markup', () => {
    render(<MatchSummary matches={[match({ title: 'a\u0000b\tc' })]} />);

    expect(screen.getByRole('listitem').textContent).toContain('a\u0000b\tc');
  });
});
