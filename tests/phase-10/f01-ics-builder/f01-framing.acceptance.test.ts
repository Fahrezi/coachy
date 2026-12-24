/**
 * Phase 10 F01 — framing, folding, escaping and hostile-text acceptance
 * (AC-F01-8; REQ-F01-4, REQ-F01-9; DR-122 items 5, 8).
 *
 * Every line is CRLF-terminated and the file ends with CRLF; content lines fold
 * at ≤ 75 octets with a single-space continuation and never split a UTF-8 code
 * point; TEXT values escape `,` `;` `\` and newlines; untrusted free text stays
 * data (control characters stripped, truncated to the contracted limits, never
 * HTML, never a new content line).
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { Plan } from '@coach/shared';

import {
  MAX_DESCRIPTION_LENGTH,
  MAX_SUMMARY_LENGTH,
  allSessions,
  clone,
  inputFor,
  makeHostilePlan,
  makeMainPlan,
  makeSingleWeekPlan,
} from './f01-fixtures';
import {
  countLogicalLines,
  eventsOf,
  logicalLines,
  logicalLinesOfEvent,
  parseCalendar,
  physicalLines,
  rawPropertyLine,
  textValue,
} from './f01-ical';

/** A one-week plan whose first session carries the given title and label. */
function singleSessionPlan(title: string, label: string): Plan {
  const plan = clone(makeSingleWeekPlan());
  const target = plan.weeks[0].sessions[0];
  target.title = title;
  target.targets = [{ label, paceSecPerKm: 360 }];
  return plan;
}

describe('REQ-F01-9 — CRLF framing', () => {
  it('terminates every line with CRLF, ends with CRLF and has no bare CR or LF', () => {
    const content = buildPlanIcs(inputFor(makeMainPlan())).content;

    expect(content.endsWith('\r\n')).toBe(true);
    expect(content.includes('\r\n')).toBe(true);
    expect(/[\r\n]/.test(content.split('\r\n').join(''))).toBe(false);

    const lines = physicalLines(content);
    expect(lines.length).toBeGreaterThan(10);
    for (const line of lines) {
      expect(line.length).toBeGreaterThan(0);
    }
    expect(lines[0]).toBe('BEGIN:VCALENDAR');
    expect(lines[lines.length - 1]).toBe('END:VCALENDAR');
  });
});

describe('REQ-F01-9 — folding at ≤ 75 octets with single-space continuations', () => {
  it('folds long lines at ≤ 75 octets, unfolds to valid content lines and folds at all', () => {
    const content = buildPlanIcs(inputFor(makeMainPlan())).content;
    const physical = physicalLines(content);
    const logical = logicalLines(content);

    for (const line of physical) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
      // A continuation carries a single leading space, never two.
      if (line.startsWith(' ')) {
        expect(line.startsWith('  ')).toBe(false);
      }
    }

    // Folding really happened, and unfolding restores whole content lines.
    expect(physical.length).toBeGreaterThan(logical.length);
    for (const line of logical) {
      expect(line).toMatch(/^[A-Za-z][A-Za-z0-9-]*(;[^:]*)*:/);
    }

    expect(logical.filter((line) => line === 'BEGIN:VCALENDAR')).toHaveLength(1);
    expect(logical.filter((line) => line === 'END:VCALENDAR')).toHaveLength(1);
    expect(countLogicalLines(content, 'BEGIN:VEVENT')).toBe(6);
    expect(countLogicalLines(content, 'END:VEVENT')).toBe(6);
  });

  it('handles the 75-octet boundary and never splits a multi-byte UTF-8 code point', () => {
    // 67 x's → the SUMMARY line is exactly 75 octets and must stay within 75.
    const exact = buildPlanIcs(inputFor(singleSessionPlan('x'.repeat(67), 'easy'))).content;
    const exactEvent = logicalLinesOfEvent(exact, 0);
    expect(rawPropertyLine(exactEvent, 'SUMMARY')).toBe(`SUMMARY:${'x'.repeat(67)}`);
    for (const line of physicalLines(exact)) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
    expect(textValue(eventsOf(parseCalendar(exact))[0], 'summary')).toBe('x'.repeat(67));

    // One more byte forces a fold.
    const folded = buildPlanIcs(inputFor(singleSessionPlan('x'.repeat(68), 'easy'))).content;
    expect(physicalLines(folded).length).toBeGreaterThan(logicalLines(folded).length);
    for (const line of physicalLines(folded)) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
    expect(textValue(eventsOf(parseCalendar(folded))[0], 'summary')).toBe('x'.repeat(68));

    // 66 ASCII bytes then a 2-byte code point straddles the 75-octet fold point.
    const straddle = `${'a'.repeat(66)}\u00e9${'b'.repeat(20)}`;
    const content = buildPlanIcs(inputFor(singleSessionPlan(straddle, 'easy'))).content;
    for (const line of physicalLines(content)) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
      // Every physical line is valid UTF-8: no code point was cut in half.
      expect(Buffer.from(line, 'utf8').toString('utf8')).toBe(line);
    }
    expect(textValue(eventsOf(parseCalendar(content))[0], 'summary')).toBe(straddle);
  });
});

describe('REQ-F01-9 — TEXT escaping', () => {
  it('escapes commas, semicolons, backslashes and newlines in SUMMARY and DESCRIPTION', () => {
    const content = buildPlanIcs(inputFor(makeHostilePlan())).content;
    const root = parseCalendar(content);

    // SUMMARY: `Tempo; 5x1k, "hard" \ done` (event index 3).
    const escapedTitle = 'Tempo; 5x1k, "hard" \\ done';
    const escapedEvent = logicalLinesOfEvent(content, 3);
    expect(rawPropertyLine(escapedEvent, 'SUMMARY')).toBe(
      'SUMMARY:Tempo\\; 5x1k\\, "hard" \\\\ done',
    );
    expect(textValue(eventsOf(root)[3], 'summary')).toBe(escapedTitle);

    // The description joins its lines with a real newline, escaped as `\n`.
    expect(rawPropertyLine(escapedEvent, 'DESCRIPTION')).toBe(
      'DESCRIPTION:Week 1 \u00b7 base \u00b7 10.0 km\\neasy_slow: 6:00/km',
    );
    expect(textValue(eventsOf(root)[3], 'description').split('\n')).toEqual([
      'Week 1 \u00b7 base \u00b7 10.0 km',
      'easy_slow: 6:00/km',
    ]);

    // A target label carrying `;`, `,` and `\` is escaped as TEXT in the description.
    const labelEvent = logicalLinesOfEvent(content, 1);
    expect(rawPropertyLine(labelEvent, 'DESCRIPTION')).toContain(
      'zone 2\\; "easy"\\, \\\\ steady: 5:30/km',
    );
    expect(textValue(eventsOf(root)[1], 'description').split('\n')[1]).toBe(
      'zone 2; "easy", \\ steady: 5:30/km',
    );
  });
});

describe('AC-F01-8 — hostile free text stays data', () => {
  it('strips control characters and neutralises injection attempts without new lines', () => {
    const plan = makeHostilePlan();
    const built = buildPlanIcs(inputFor(plan));
    const root = parseCalendar(built.content);
    const events = eventsOf(root);
    const sessions = allSessions(plan);

    expect(events).toHaveLength(sessions.length);
    expect(countLogicalLines(built.content, 'BEGIN:VEVENT')).toBe(sessions.length);
    expect(countLogicalLines(built.content, 'END:VEVENT')).toBe(sessions.length);
    expect(textValue(root, 'x-wr-calname')).toBe('Running Coach');

    // The injected UID never becomes a UID, and no injected UID line exists.
    expect(built.uids).toEqual(sessions.map((entry) => `${entry.id}@coach-app.local`));
    expect(logicalLines(built.content)).not.toContain('UID:evil@coach-app.local');
    expect(built.uids).not.toContain('evil@coach-app.local');

    // Control characters (CR, LF, tab, U+007F) are stripped; the rest is literal text.
    expect(textValue(events[0], 'summary')).toBe(
      'EasyBEGIN:VEVENTUID:evil@coach-app.localEND:VEVENT',
    );
    expect(textValue(events[1], 'summary')).toBe('<script>alert(1)</script>');
    expect(textValue(events[2], 'summary')).toBe('EasyRun');

    // No HTML escaping and no markup in the output.
    expect(built.content.includes('&lt;')).toBe(false);
    expect(built.content.includes('<script>alert(1)</script>')).toBe(true);
    expect(built.content.includes('alert(1)')).toBe(true);
  });

  it('truncates 10 000-character free text to the SUMMARY and DESCRIPTION limits', () => {
    const plan = singleSessionPlan('A'.repeat(10_000), 'B'.repeat(10_000));
    const built = buildPlanIcs(inputFor(plan));
    const root = parseCalendar(built.content);
    const event = eventsOf(root)[0];

    const summary = textValue(event, 'summary');
    expect(summary).toHaveLength(MAX_SUMMARY_LENGTH);
    expect(summary).toBe('A'.repeat(MAX_SUMMARY_LENGTH));

    const description = textValue(event, 'description');
    expect(description.length).toBeLessThanOrEqual(MAX_DESCRIPTION_LENGTH);
    expect(description.startsWith('Week 1 \u00b7 base \u00b7 5.0 km\n')).toBe(true);
    expect(description.startsWith('Week 1 \u00b7 base \u00b7 5.0 km\nBBBB')).toBe(true);

    // The whole file stays valid iCalendar after truncation.
    expect(countLogicalLines(built.content, 'BEGIN:VEVENT')).toBe(2);
    for (const line of physicalLines(built.content)) {
      expect(Buffer.byteLength(line, 'utf8')).toBeLessThanOrEqual(75);
    }
  });
});
