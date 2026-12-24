/**
 * F04 — optional Sunday weekly review card (AC-F04-8; REQ-F04-8; Review §5):
 * appears only on a Sunday with no WeeklyReview for that ISO week, asks energy,
 * motivation, optional sleep/stress/top challenge/note, saves one schema-valid
 * `WeeklyReview` to `weeklyReviews`, and Dismiss writes nothing and hides it.
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { REVIEW_TRANSLATION_EN, weeklyReviewSchema } from '@coach/shared';

import {
  NOW,
  SUNDAY,
  SUNDAY_NOW,
  TODAY,
  XSS_PAYLOAD,
  createMemoryAdapter,
  f04Export,
  makeTestServices,
  type MemoryAdapterDouble,
  type SaveWeeklyReviewFn,
  type TestServices,
  type WeeklyReviewDueFn,
} from './f04-fixtures';
import {
  alertsIn,
  buttonsIn,
  buttonsMatching,
  click,
  clickButtonWithLabel,
  findButton,
  findGroup,
  flush,
  mainText,
  pickScaleValue,
  queryControl,
  renderAppAt,
  setControlValue,
  stubFetch,
  waitForCondition,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

function weeklyCardPresent(): boolean {
  const text = mainText();
  return /energy/i.test(text) && /motivation/i.test(text) && buttonsMatching(/save/i).length > 0;
}

interface WeeklyCase {
  readonly adapter: MemoryAdapterDouble;
  readonly services: TestServices;
}

function seedSunday(nowIso = SUNDAY_NOW): WeeklyCase {
  const adapter = createMemoryAdapter();
  return { adapter, services: makeTestServices(adapter.adapter, nowIso) };
}

function noteControl(): ReturnType<typeof queryControl> {
  return (
    queryControl(/note/i, { tag: 'textarea' }) ??
    queryControl(/note/i) ??
    queryControl(/note/i, { tag: 'input' })
  );
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('REQ-F04-8 — the pure predicate and save contract exports', () => {
  it('exports weeklyReviewDue(localDate, existing) as a pure Sunday predicate and saveWeeklyReview', () => {
    const due = f04Export<WeeklyReviewDueFn>('weeklyReviewDue');
    const save = f04Export<SaveWeeklyReviewFn>('saveWeeklyReview');

    expect(typeof due).toBe('function');
    expect(typeof save).toBe('function');

    expect(due(SUNDAY, []), 'Sunday with no weekly review').toBe(true);
    expect(due('2026-12-20', []), 'the next Sunday with no weekly review').toBe(true);
    expect(due(TODAY, []), 'Monday is not a Sunday').toBe(false);
    expect(due('2026-12-12', []), 'Saturday is not a Sunday').toBe(false);
  });
});

describe('AC-F04-8 — the card appears only on a Sunday with no review for that ISO week', () => {
  it('shows the optional card on Sunday with energy/motivation, optional fields, challenge chips, note, Save and Dismiss', async () => {
    installFetch();
    const seed = seedSunday();
    renderAppAt('/', seed.services);

    await waitForCondition(weeklyCardPresent, 'the Sunday weekly review card did not appear');

    const text = mainText();
    expect(text).toMatch(/energy/i);
    expect(text).toMatch(/motivation/i);
    expect(text).toMatch(/sleep/i);
    expect(text).toMatch(/stress/i);
    expect(text).toMatch(/challenge/i);
    expect(text).toContain(REVIEW_TRANSLATION_EN.challenges.legs_heavy.label);

    const energyGroup = findGroup(/energy/i);
    const motivationGroup = findGroup(/motivation/i);
    expect(energyGroup, 'the energy 1-5 scale').not.toBeNull();
    expect(motivationGroup, 'the motivation 1-5 scale').not.toBeNull();
    if (energyGroup !== null) {
      expect(buttonsIn(energyGroup).length).toBeGreaterThanOrEqual(5);
    }
    if (motivationGroup !== null) {
      expect(buttonsIn(motivationGroup).length).toBeGreaterThanOrEqual(5);
    }

    expect(noteControl(), 'the optional note field').not.toBeNull();
    expect(buttonsMatching(/save/i).length).toBeGreaterThan(0);
    expect(buttonsMatching(/dismiss|not this week|skip/i).length).toBeGreaterThan(0);
    expect(seed.adapter.writes).toHaveLength(0);
  });

  it('does not show the card on a Monday', async () => {
    installFetch();
    const seed = seedSunday(NOW);
    renderAppAt('/', seed.services);

    await waitForCondition(
      () => /API: ok/i.test(mainText()) && !/loading/i.test(mainText()),
      'Home did not load on Monday',
    );
    await flush();

    expect(weeklyCardPresent()).toBe(false);
    expect(mainText()).not.toMatch(/motivation/i);
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-8 — Save, Dismiss and validation', () => {
  it('saves one schema-valid WeeklyReview with all fields, hides the card and hides it on the next mount', async () => {
    installFetch();
    const seed = seedSunday();
    renderAppAt('/', seed.services);
    await waitForCondition(weeklyCardPresent, 'the weekly review card did not appear');

    pickScaleValue(/energy/i, 4);
    pickScaleValue(/motivation/i, 5);
    pickScaleValue(/sleep/i, 3);
    pickScaleValue(/stress/i, 2);
    const challengeControl = queryControl(/challenge/i, { tag: 'select' });
    if (challengeControl !== null) {
      setControlValue(challengeControl, 'legs_heavy');
    } else {
      clickButtonWithLabel(REVIEW_TRANSLATION_EN.challenges.legs_heavy.label);
    }

    const note = noteControl();
    expect(note).not.toBeNull();
    if (note !== null) {
      setControlValue(note, 'Weekly note');
    }

    click(findButton(/save/i));
    await waitForCondition(
      () => seed.adapter.rows('weeklyReviews').length === 1,
      'Save did not write exactly one WeeklyReview',
    );

    const record = weeklyReviewSchema.parse(seed.adapter.rows('weeklyReviews')[0]);
    expect(record.energy).toBe(4);
    expect(record.motivation).toBe(5);
    expect(record.sleepAvg).toBe(3);
    expect(record.stress).toBe(2);
    expect(record.topChallenge).toBe('legs_heavy');
    expect(record.note).toBe('Weekly note');
    expect(record.weekNo).toBeGreaterThanOrEqual(1);
    expect(record.weekNo).toBeLessThanOrEqual(104);
    expect(seed.adapter.writes.every((write) => write.collection === 'weeklyReviews')).toBe(true);

    await waitForCondition(() => !weeklyCardPresent(), 'the card did not hide after Save');

    cleanup();
    renderAppAt('/', seed.services);
    await waitForCondition(() => /API: ok/i.test(mainText()), 'Home did not reload');
    await flush();
    expect(weeklyCardPresent(), 'an existing review for the ISO week hides the card').toBe(false);

    const due = f04Export<WeeklyReviewDueFn>('weeklyReviewDue');
    expect(due(SUNDAY, [record]), 'the predicate sees the stored week as reviewed').toBe(false);
  });

  it('saves a valid WeeklyReview when every optional field is skipped', async () => {
    installFetch();
    const seed = seedSunday();
    renderAppAt('/', seed.services);
    await waitForCondition(weeklyCardPresent, 'the weekly review card did not appear');

    pickScaleValue(/energy/i, 3);
    pickScaleValue(/motivation/i, 3);
    click(findButton(/save/i));

    await waitForCondition(
      () => seed.adapter.rows('weeklyReviews').length === 1,
      'Save did not write a WeeklyReview with optional fields skipped',
    );

    const record = weeklyReviewSchema.parse(seed.adapter.rows('weeklyReviews')[0]);
    expect(record.energy).toBe(3);
    expect(record.motivation).toBe(3);
    expect(record.sleepAvg).toBeUndefined();
    expect(record.stress).toBeUndefined();
    expect(record.topChallenge).toBeUndefined();
    expect(record.note).toBeUndefined();
    expect(seed.adapter.writes.every((write) => write.collection === 'weeklyReviews')).toBe(true);
  });

  it('Dismiss writes nothing and hides the card for that week', async () => {
    installFetch();
    const seed = seedSunday();
    renderAppAt('/', seed.services);
    await waitForCondition(weeklyCardPresent, 'the weekly review card did not appear');

    // The optional sleep/stress scales carry their own "Skip" buttons, so match only the card's
    // Dismiss control (never the first "skip" button on the page).
    const dismiss = buttonsMatching(/dismiss|not this week/i)[0];
    expect(dismiss, 'the Dismiss control').toBeDefined();
    if (dismiss !== undefined) {
      click(dismiss);
    }

    await waitForCondition(() => !weeklyCardPresent(), 'Dismiss did not hide the card');
    expect(seed.adapter.writes).toHaveLength(0);
    expect(seed.adapter.deletes).toHaveLength(0);
    expect(seed.adapter.rows('weeklyReviews')).toHaveLength(0);
  });

  it('caps an over-long note at the 200-character schema bound and never writes an out-of-range value', async () => {
    installFetch();
    const seed = seedSunday();
    renderAppAt('/', seed.services);
    await waitForCondition(weeklyCardPresent, 'the weekly review card did not appear');

    pickScaleValue(/energy/i, 3);
    pickScaleValue(/motivation/i, 3);
    const note = noteControl();
    expect(note).not.toBeNull();
    if (note !== null) {
      setControlValue(note, `${XSS_PAYLOAD}${'x'.repeat(240)}`);
    }
    await flush();

    // The textarea states the bound and caps the value; no out-of-range text can be held.
    expect(mainText(), 'the 200-character bound is shown').toMatch(/200/);
    expect((note as HTMLTextAreaElement | null)?.value.length ?? 0).toBeLessThanOrEqual(200);

    click(findButton(/save/i));
    await waitForCondition(
      () =>
        seed.adapter.rows('weeklyReviews').length === 1 ||
        alertsIn().length > 0 ||
        (note !== null && note.getAttribute('aria-invalid') === 'true'),
      'the capped note neither saved nor showed an error',
    );

    for (const row of seed.adapter.rows('weeklyReviews')) {
      const record = weeklyReviewSchema.parse(row);
      expect(record.note ?? '', 'a stored note never exceeds the schema bound').toBeDefined();
      expect(record.note?.length ?? 0).toBeLessThanOrEqual(200);
      expect(record.note ?? '').toContain(XSS_PAYLOAD);
    }
    expect(
      seed.adapter.writes.every((write) => write.collection === 'weeklyReviews'),
      'only the weekly review is written',
    ).toBe(true);
  });

  it('rejects an out-of-range WeeklyReview through saveWeeklyReview with the schema and writes nothing', async () => {
    const seed = seedSunday();
    const save = f04Export<SaveWeeklyReviewFn>('saveWeeklyReview');

    for (const invalid of [
      { weekNo: 51, energy: 9, motivation: 3 },
      { weekNo: 51, energy: 3, motivation: 0 },
      { weekNo: 105, energy: 3, motivation: 3 },
    ]) {
      await expect(save(seed.services, invalid), JSON.stringify(invalid)).rejects.toThrow();
    }

    expect(seed.adapter.writes).toHaveLength(0);
    expect(seed.adapter.rows('weeklyReviews')).toHaveLength(0);
  });
});
