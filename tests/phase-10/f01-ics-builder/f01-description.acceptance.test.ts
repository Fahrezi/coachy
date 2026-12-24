/**
 * Phase 10 F01 — DESCRIPTION acceptance (AC-F01-7; REQ-F01-6; DR-122 item 5).
 *
 * Line 1 is `Week <weekNo> · <phase> · <x.x> km`; then one
 * `<label>: <m:ss>/km` line per target (`formatPace`); a strength session
 * carries `Strength <A|B|C>` plus the template's exercise names. The template
 * exercise names come from the one strength-template library the app already
 * owns (`apps/web/src/reviews/strength/templates.ts`, Appendix D), never a copy.
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { StrengthTemplate } from '@coach/shared';

import { templateExercises } from '../../../apps/web/src/reviews/strength/templates';
import {
  BERLIN,
  UID_DOMAIN,
  allSessions,
  inputFor,
  makeBoundaryPlan,
  makeDstPlan,
  makeMainPlan,
  targetLines,
  weekLineFor,
} from './f01-fixtures';
import { eventByUid, eventsOf, parseCalendar, textValue } from './f01-ical';

const mainPlan = makeMainPlan();
const mainRoot = parseCalendar(buildPlanIcs(inputFor(mainPlan)).content);
const mainSessions = allSessions(mainPlan);

function descriptionLines(event: ReturnType<typeof eventsOf>[number]): string[] {
  return textValue(event, 'description').split('\n');
}

function templateOf(entry: (typeof mainSessions)[number]): StrengthTemplate {
  if (entry.strengthTemplate === null) {
    throw new Error(`fixture strength session ${entry.id} has no template`);
  }
  return entry.strengthTemplate;
}

describe('AC-F01-7 — DESCRIPTION opens with the week line', () => {
  it('opens every event description with Week <n> · <phase> · <x.x> km of its week', () => {
    mainSessions.forEach((entry, index) => {
      const lines = descriptionLines(eventsOf(mainRoot)[index]);
      expect(lines[0]).toBe(weekLineFor(mainPlan, entry));
    });

    const first = descriptionLines(eventsOf(mainRoot)[0]);
    expect(first[0]).toBe('Week 1 \u00b7 base \u00b7 8.0 km');
    const last = descriptionLines(eventsOf(mainRoot)[5]);
    expect(last[0]).toBe('Week 2 \u00b7 build \u00b7 0.0 km');

    // A three-phase plan: the week number and phase come from plan.weeks, and
    // the one-decimal distance is each session's own planned distance.
    const dstPlan = makeDstPlan();
    const dstRoot = parseCalendar(buildPlanIcs(inputFor(dstPlan, { timeZone: BERLIN })).content);
    allSessions(dstPlan).forEach((entry, index) => {
      expect(descriptionLines(eventsOf(dstRoot)[index])[0]).toBe(weekLineFor(dstPlan, entry));
    });
    expect(new Set(eventsOf(dstRoot).map((event) => descriptionLines(event)[0]))).toEqual(
      new Set([
        'Week 1 \u00b7 base \u00b7 8.0 km',
        'Week 1 \u00b7 base \u00b7 14.0 km',
        'Week 1 \u00b7 base \u00b7 0.0 km',
        'Week 2 \u00b7 build \u00b7 10.0 km',
        'Week 2 \u00b7 build \u00b7 8.0 km',
        'Week 2 \u00b7 build \u00b7 0.0 km',
        'Week 3 \u00b7 peak \u00b7 10.0 km',
        'Week 3 \u00b7 peak \u00b7 18.0 km',
      ]),
    );
  });
});

describe('AC-F01-7 — one label: m:ss/km line per target', () => {
  it('lists each paced target with formatPace and skips null-pace targets', () => {
    mainSessions.forEach((entry, index) => {
      if (entry.slot === 'strength') {
        return;
      }
      const lines = descriptionLines(eventsOf(mainRoot)[index]);
      expect(lines.slice(1), `session ${entry.id}`).toEqual(targetLines(entry));
    });

    // 8 000 m quality, paces 280 and 360 → 4:40/km and 6:00/km, in plan order.
    expect(descriptionLines(eventsOf(mainRoot)[0])).toEqual([
      'Week 1 \u00b7 base \u00b7 8.0 km',
      'threshold: 4:40/km',
      'easy_slow: 6:00/km',
    ]);
    expect(descriptionLines(eventsOf(mainRoot)[4])).toEqual([
      'Week 2 \u00b7 build \u00b7 14.0 km',
      'easy_slow: 6:00/km',
      'marathon: 5:00/km',
    ]);

    // A null pace gets its own target line as `<label>: no target pace` and
    // never invents a numeric pace.
    const boundaryPlan = makeBoundaryPlan();
    const boundaryRoot = parseCalendar(buildPlanIcs(inputFor(boundaryPlan)).content);
    const nullPace = allSessions(boundaryPlan)[7];
    const nullLines = descriptionLines(eventByUid(boundaryRoot, `${nullPace.id}${UID_DOMAIN}`));
    expect(nullLines).toEqual([
      'Week 1 \u00b7 base \u00b7 10.0 km',
      'none: no target pace',
      'easy_slow: 6:00/km',
    ]);
    expect(nullLines[1]).not.toMatch(/\d+:\d{2}\/km/);
  });
});

describe('AC-F01-7 — strength sessions carry the template letter and exercise names', () => {
  it('renders Strength <A|B|C> followed by the template exercise names, one per line', () => {
    const strengthSessions = mainSessions.filter((entry) => entry.slot === 'strength');
    expect(strengthSessions).toHaveLength(2);

    for (const entry of strengthSessions) {
      const template = templateOf(entry);
      const lines = descriptionLines(eventByUid(mainRoot, `${entry.id}${UID_DOMAIN}`));
      const exercises = templateExercises(template);

      expect(lines[0]).toBe(weekLineFor(mainPlan, entry));
      expect(lines[1]).toBe(`Strength ${template}`);
      expect(exercises.length).toBeGreaterThan(0);
      expect(lines).toHaveLength(2 + exercises.length);
      for (const exercise of exercises) {
        expect(lines).toContain(exercise.name);
      }
    }

    // Template B is pinned through its own line, so a hard-coded "Strength A" fails.
    expect(
      descriptionLines(eventByUid(mainRoot, `${strengthSessions[1].id}${UID_DOMAIN}`))[1],
    ).toBe('Strength B');

    // Template C from the boundary plan.
    const boundaryPlan = makeBoundaryPlan();
    const boundaryRoot = parseCalendar(buildPlanIcs(inputFor(boundaryPlan)).content);
    const templateC = allSessions(boundaryPlan)[4];
    const linesC = descriptionLines(eventByUid(boundaryRoot, `${templateC.id}${UID_DOMAIN}`));
    expect(linesC[1]).toBe('Strength C');
    expect(linesC).toHaveLength(2 + templateExercises('C').length);
  });
});
