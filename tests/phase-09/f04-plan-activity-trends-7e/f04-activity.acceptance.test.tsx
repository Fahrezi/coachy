/**
 * F04 — Activity detail: summary, laps table, pace/HR charts, linked review markers,
 * note editor bounds and the unknown/malformed paths (AC-F04-3, AC-F04-7, AC-F04-9;
 * REQ-F04-3, REQ-F04-7, REQ-F04-11; DR-110 A/B).
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  formatDuration,
  formatPace,
  paceSecPerKm,
  REVIEW_TRANSLATION_EN,
  type Activity,
  type ActivityLap,
  type RunReview,
} from '@coach/shared';
import type { SyncableRecord } from '@coach/storage';

import { formatFriendlyDate } from '../../../apps/web/src/ui/formatters';
import { UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  NOW,
  PAIN_KNEE_LEFT_5,
  SEED_TIME,
  SESSION_W1_LONG,
  TODAY,
  XSS_PAYLOAD,
  createMemoryAdapter,
  makeActivity,
  makePainRunReview,
  makeTestServices,
  seedOwnerRecords,
  ulid,
  type MemoryAdapterDouble,
  type TestServices,
} from './f04-fixtures';
import {
  alertsIn,
  buttonsMatching,
  clean,
  click,
  figures,
  findControl,
  h1s,
  linkHrefs,
  mainEl,
  mainText,
  numberPattern,
  queryButton,
  renderAppAt,
  setControlValue,
  stubFetch,
  svgAccessibleName,
  waitForCondition,
  waitForMainText,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

const ACTIVITY_DATE = '2026-11-30';
const ACTIVITY_NOTE = 'Felt steady on the flat.';

const LAPS: ActivityLap[] = [
  { index: 1, distanceM: 1_000, durationS: 305, avgHr: 142 },
  { index: 2, distanceM: 1_000, durationS: 298, avgHr: 146 },
  { index: 3, distanceM: 1_000, durationS: 300, avgHr: 149 },
];

interface ActivityCase {
  readonly adapter: MemoryAdapterDouble;
  readonly services: TestServices;
  readonly activity: Activity;
  readonly review: RunReview | null;
}

function seedActivityCase(
  options: {
    activityOverrides?: Partial<Activity> & Record<string, unknown>;
    withReview?: boolean;
  } = {},
): ActivityCase {
  const adapter = createMemoryAdapter();
  seedOwnerRecords(adapter);

  const activity = makeActivity(2_000, ACTIVITY_DATE, {
    source: 'fit',
    distanceM: 10_000,
    movingTimeS: 3_000,
    avgHr: 148,
    maxHr: 172,
    cadence: 180,
    elevationGainM: 125,
    rpe: 7,
    painFlag: true,
    note: ACTIVITY_NOTE,
    plannedSessionId: SESSION_W1_LONG.id,
    laps: LAPS,
    ...options.activityOverrides,
  });
  adapter.seed('activities', activity);

  let review: RunReview | null = null;
  if (options.withReview !== false) {
    review = makePainRunReview(2_100, ACTIVITY_DATE, [PAIN_KNEE_LEFT_5], {
      plannedSessionId: SESSION_W1_LONG.id,
      activityId: activity.id,
      feltStrength: 4,
      rpe: 7,
      challenges: ['legs_heavy', 'mental'],
    });
    adapter.seed('runReviews', review);
  }

  return { adapter, services: makeTestServices(adapter.adapter, NOW), activity, review };
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-3 — Activity detail summary, laps and charts', () => {
  it('renders summary fields, the laps table, pace/HR charts and rpe/painFlag/note as text', async () => {
    installFetch();
    const seed = seedActivityCase();
    renderAppAt(`/activity/${seed.activity.id}`, seed.services);

    await waitForCondition(
      () => mainText().includes(ACTIVITY_NOTE) && figures().length >= 2,
      'the activity summary and charts did not load',
    );

    expect(h1s()).toHaveLength(1);
    const text = mainText();

    expect(text).toContain(formatFriendlyDate(ACTIVITY_DATE));
    expect(text).toMatch(/10(?:\.0+)?\s*km/i);
    expect(text).toContain(formatDuration(3_000));
    expect(numberPattern(148).test(text), 'average HR').toBe(true);
    expect(numberPattern(172).test(text), 'max HR').toBe(true);
    expect(numberPattern(180).test(text), 'cadence').toBe(true);
    expect(numberPattern(125).test(text), 'elevation gain').toBe(true);
    expect(text, 'source fit').toMatch(/source[^a-z]{0,8}fit/i);
    expect(text).toMatch(/rpe\D{0,12}7/i);
    expect(text).toMatch(/pain/i);
    expect(text).toContain(ACTIVITY_NOTE);

    const table = mainEl().querySelector('table');
    expect(table, 'the laps table').not.toBeNull();
    const lapRows = Array.from(table?.querySelectorAll('tbody tr') ?? []);
    expect(lapRows, 'one row per lap').toHaveLength(LAPS.length);

    for (const lap of LAPS) {
      const cells = Array.from(lapRows[lap.index - 1]?.querySelectorAll('td') ?? []).map((cell) =>
        clean(cell.textContent),
      );
      expect(cells[0], `lap ${lap.index} index`).toBe(String(lap.index));
      expect(cells[1], `lap ${lap.index} distance`).toMatch(/^1(?:\.0+)?\s*km$/i);
      expect(cells[2], `lap ${lap.index} duration`).toContain(formatDuration(lap.durationS));
      expect(cells[3], `lap ${lap.index} average HR`).toContain(String(lap.avgHr));
      const lapPace = paceSecPerKm(lap.distanceM, lap.durationS);
      expect(cells[4], `lap ${lap.index} pace`).toContain(formatPace(lapPace));
    }

    const allFigures = figures();
    expect(allFigures.length).toBeGreaterThanOrEqual(2);
    const captions = allFigures.map((figure) =>
      clean(figure.querySelector('figcaption')?.textContent),
    );
    expect(
      captions.some((caption) => /pace/i.test(caption)),
      'a pace chart title',
    ).toBe(true);
    expect(
      captions.some((caption) => /heart|hr/i.test(caption)),
      'a heart-rate chart title',
    ).toBe(true);

    for (const figure of allFigures) {
      const svg = figure.querySelector('svg');
      expect(svg, 'each chart is drawn with ChartFrame/ChartFrame SVG').not.toBeNull();
      if (svg !== null) {
        expect(svgAccessibleName(svg).length, 'chart accessible name').toBeGreaterThan(0);
      }
      expect(clean(figure.textContent).length).toBeGreaterThan(
        clean(figure.querySelector('figcaption')?.textContent).length,
      );
    }

    expect(mainEl().innerHTML).not.toMatch(/NaN|undefined/);
    expect(
      seed.adapter.writes,
      'the read-only activity detail writes nothing on load',
    ).toHaveLength(0);
  });

  it('saves the note through the adapter: truncated to 200, control characters stripped, updatedAt bumped', async () => {
    installFetch();
    const seed = seedActivityCase({
      activityOverrides: { note: 'Initial note.', updatedAt: SEED_TIME },
      withReview: false,
    });
    renderAppAt(`/activity/${seed.activity.id}`, seed.services);
    await waitForMainText('Initial note.', 'the activity detail did not load');

    expect(seed.adapter.writes).toHaveLength(0);

    const control = findControl(/note/i, { tag: 'textarea' });
    const longNote = `\u0007Note ${XSS_PAYLOAD} ${'x'.repeat(260)}`;
    setControlValue(control, longNote);

    const saveButton = queryButton(/save/i);
    if (saveButton !== null) {
      click(saveButton);
    } else {
      fireEvent.blur(control);
    }

    await waitForCondition(
      () => seed.adapter.rows('activities').some((row) => row.updatedAt === NOW),
      'saving the note did not write the activity with a bumped updatedAt',
    );

    const rows = seed.adapter.rows('activities');
    expect(rows).toHaveLength(1);
    const stored = rows[0] as unknown as Activity;
    expect(stored.id).toBe(seed.activity.id);
    expect(stored.updatedAt).toBe(NOW);
    expect(stored.createdAt).toBe(SEED_TIME);
    expect(stored.distanceM).toBe(seed.activity.distanceM);
    expect(stored.startTime).toBe(seed.activity.startTime);
    expect(typeof stored.note).toBe('string');
    const note = stored.note ?? '';
    expect(
      note.length,
      'the note is truncated to the 200-character schema bound',
    ).toBeLessThanOrEqual(200);
    expect(note, 'markup is stored as plain text').toContain(XSS_PAYLOAD);
    const hasStrippedControl = Array.from(note).some((character) => {
      const code = character.codePointAt(0) ?? 0;
      return (code <= 0x1f && code !== 9 && code !== 10) || (code >= 0x7f && code <= 0x9f);
    });
    expect(hasStrippedControl, 'control characters are stripped').toBe(false);
    expect(
      seed.adapter.writes.every((write) => write.collection === 'activities'),
      'only the activity note is written',
    ).toBe(true);
    expect(seed.adapter.deletes).toHaveLength(0);
  });

  it('renders an activity with zero laps without error and without fake lap rows', async () => {
    installFetch();
    const seed = seedActivityCase({
      activityOverrides: {
        laps: [],
        avgHr: null,
        maxHr: null,
        cadence: null,
        elevationGainM: null,
        rpe: null,
        painFlag: false,
        note: null,
        source: 'manual',
      },
      withReview: false,
    });

    renderAppAt(`/activity/${seed.activity.id}`, seed.services);
    await waitForCondition(
      () => mainText().includes(formatDuration(3_000)) && !/loading/i.test(mainText()),
      'the zero-lap activity detail did not settle',
    );

    expect(h1s()).toHaveLength(1);
    expect(mainText()).toMatch(/lap/i);
    expect(mainEl().innerHTML).not.toMatch(/NaN|undefined/);
    const tableRows = mainEl().querySelectorAll('table tbody tr');
    expect(tableRows.length, 'no fake lap rows').toBe(0);
    expect(mainText()).not.toMatch(/storage offline|Failed to fetch/i);
  });
});

describe('AC-F04-7 — linked review markers on Activity detail', () => {
  it('shows feltStrength word, RPE, pain area/severity and challenge chips and links to the review', async () => {
    installFetch();
    const seed = seedActivityCase();
    renderAppAt(`/activity/${seed.activity.id}`, seed.services);

    await waitForCondition(
      () => mainText().includes(REVIEW_TRANSLATION_EN.feltStrength.strong),
      'the linked review markers did not appear on the activity detail',
    );

    const text = mainText();
    expect(text).toContain(REVIEW_TRANSLATION_EN.feltStrength.strong);
    expect(text).toMatch(/rpe\D{0,12}7/i);
    expect(text).toContain(REVIEW_TRANSLATION_EN.bodyAreas.knee);
    expect(text).toContain(REVIEW_TRANSLATION_EN.challenges.legs_heavy.label);
    expect(text).toContain(REVIEW_TRANSLATION_EN.challenges.mental.label);
    expect(
      linkHrefs().some((href) => href.startsWith('/reviews?review=')),
      `a link to the session review; links: ${linkHrefs().join(', ')}`,
    ).toBe(true);
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-3 — unknown id and malformed rows', () => {
  it('shows the honest not-found line for an unknown activity id', async () => {
    installFetch();
    const seed = seedActivityCase();
    renderAppAt(`/activity/${ulid(999_999)}`, seed.services);

    await waitForMainText(UI_TRANSLATION_EN.common.activityUnknown, 'the not-found line');

    expect(h1s()).toHaveLength(1);
    expect(buttonsMatching(/retry/i)).toHaveLength(0);
    expect(mainText()).not.toContain('storage offline');
    expect(seed.adapter.writes).toHaveLength(0);
  });

  it('shows an error line with Retry for a malformed activity row and recovers when Retry is pressed', async () => {
    installFetch();
    const adapter = createMemoryAdapter();
    const malformedId = ulid(9_500);
    const malformedRow = {
      id: malformedId,
      schemaVersion: 1,
      createdAt: SEED_TIME,
      updatedAt: SEED_TIME,
      deletedAt: null,
      localDate: '2026-12-01',
      distanceM: 'not-a-number',
    } as unknown as SyncableRecord;
    adapter.seed('activities', malformedRow);
    const services = makeTestServices(adapter.adapter, NOW);

    renderAppAt(`/activity/${malformedId}`, services);
    await waitForCondition(
      () => buttonsMatching(/retry/i).length > 0,
      'the malformed activity did not produce an error line with Retry',
    );

    expect(alertsIn().length).toBeGreaterThan(0);
    expect(mainText()).not.toMatch(/not-a-number|storage offline/i);
    expect(h1s()).toHaveLength(1);

    const valid = makeActivity(9_500, TODAY, { id: malformedId });
    adapter.replace('activities', valid);
    click(buttonsMatching(/retry/i)[0] as HTMLButtonElement);

    await waitForCondition(
      () => mainText().includes(formatDuration(valid.movingTimeS)),
      'Retry did not load the valid activity after the malformed row was fixed',
    );
    expect(buttonsMatching(/retry/i)).toHaveLength(0);
  });
});
