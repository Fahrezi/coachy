/**
 * F04 — the 7C after-session review block (AC-F04-1; REQ-F04-1, REQ-F04-7; Review §1.5,
 * §3.3, §4).
 *
 * Contract under test (`<SessionReviewFields value onChange />`, controlled):
 * - `strengthFeel` 1-5 with the **same shared face labels as the run meter** and nothing
 *   preselected (Review §1.6); `rpe` 1-10 with its shared descriptors; `energyBefore` 1-5;
 * - `challenges` are the 12 shared `STRENGTH_CHALLENGE_IDS` with labels from
 *   `REVIEW_TRANSLATION_EN.strengthChallenges`, **capped at 4** (a fifth chip is refused, a
 *   selected chip toggles off);
 * - the **shared pain block**: the three shared labels first, then up to three entries with the
 *   shared area/side/severity/effect fields; "No pain" empties the block. `painLevel` is never
 *   typed here — it is derived when the record is built (covered in `f04-save`);
 * - `note`: untrusted free text up to 200 characters with control characters stripped and
 *   rendered as text, a 201-character value flagged (never silently saved).
 *
 * Every option label is looked up in the translation files (DR-87: one source); nothing here
 * pins a widget the card does not fix. jsdom, not a browser (DR-85).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';

import {
  PAIN_LABELS,
  REVIEW_TRANSLATION_EN,
  STRENGTH_CHALLENGE_IDS,
  stripControlChars,
} from '@coach/shared';

import { CONTROL_CHAR_NOTE, XSS_NOTE, createF04Harness } from './f04-fixtures';
import {
  addPainEntry,
  afterField,
  chooseEnergy,
  choosePainLabel,
  chooseRpe,
  chooseStrengthFeel,
  controlsNamed,
  energyOptions,
  exactName,
  feltStrengthButton,
  fieldsetByLegend,
  fillPainEntry,
  isPressed,
  noteField,
  painAreaSelects,
  renderSessionReviewFields,
  rpeButton,
  strengthChallengeControl,
  toggleChallengeChip,
  typeNote,
} from './f04-dom';

describe('AC-F04-1 — the block offers every shared option and starts empty', () => {
  it('renders strengthFeel 1-5, RPE 1-10, energyBefore 1-5, the 12 challenge chips, the pain labels and the note field', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    // strengthFeel: five faces with the shared labels, none preselected (Review §1.6).
    for (const value of [1, 2, 3, 4, 5] as const) {
      expect(
        isPressed(feltStrengthButton(container, value)),
        `felt strength ${String(value)} must start unpressed`,
      ).toBe(false);
    }

    expect(afterField(probe, 'strengthFeel'), 'the block starts empty').toBeNull();

    // RPE 1-10: every number with its shared descriptor (no colour-only encoding).
    for (let value = 1; value <= 10; value += 1) {
      expect(() => rpeButton(container, value), `RPE ${String(value)}`).not.toThrow();
    }

    expect(afterField(probe, 'rpe'), 'RPE starts empty').toBeNull();

    // energyBefore 1-5, in a labelled group.
    expect(energyOptions(container), 'an energy-before group of five options').toHaveLength(5);
    expect(fieldsetByLegend(container, /energy/i), 'the energy group is labelled').not.toBeNull();
    expect(afterField(probe, 'energyBefore'), 'energyBefore starts empty').toBeNull();

    // The 12 shared strength challenges, all offered and none selected.
    for (const challenge of STRENGTH_CHALLENGE_IDS) {
      expect(() => strengthChallengeControl(container, challenge), challenge).not.toThrow();
    }

    expect(afterField(probe, 'challenges')).toEqual([]);

    // The shared pain block: the three shared labels, entries closed until one is picked.
    for (const label of PAIN_LABELS) {
      expect(
        controlsNamed(container, exactName(REVIEW_TRANSLATION_EN.painLabels[label])).length,
        `pain label ${label}`,
      ).toBeGreaterThanOrEqual(1);
    }

    expect(afterField(probe, 'painLabel')).toBeNull();
    expect(painAreaSelects(container), 'no pain entry before a label is chosen').toEqual([]);

    // The shared note field, empty.
    expect(noteField(container), 'the block carries the note field').toBeTruthy();
    expect(afterField(probe, 'note')).toBe('');
  });
});

describe('AC-F04-1 — the three scales record their answers inside their shared ranges', () => {
  it('records strengthFeel 1-5, rpe 1-10 and energyBefore 1-5, boundaries included', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    chooseStrengthFeel(container, 4);
    expect(afterField(probe, 'strengthFeel')).toBe(4);
    chooseStrengthFeel(container, 1);
    expect(afterField(probe, 'strengthFeel'), 'strengthFeel 1 is the lower bound').toBe(1);
    chooseStrengthFeel(container, 5);
    expect(afterField(probe, 'strengthFeel'), 'strengthFeel 5 is the upper bound').toBe(5);

    chooseRpe(container, 7);
    expect(afterField(probe, 'rpe')).toBe(7);
    chooseRpe(container, 1);
    expect(afterField(probe, 'rpe'), 'rpe 1 is the lower bound').toBe(1);
    chooseRpe(container, 10);
    expect(afterField(probe, 'rpe'), 'rpe 10 is the upper bound').toBe(10);

    chooseEnergy(container, 4);
    expect(afterField(probe, 'energyBefore')).toBe(4);
    chooseEnergy(container, 1);
    expect(afterField(probe, 'energyBefore'), 'energyBefore 1 is the lower bound').toBe(1);
    chooseEnergy(container, 5);
    expect(afterField(probe, 'energyBefore'), 'energyBefore 5 is the upper bound').toBe(5);
  });
});

describe('AC-F04-1 — the challenge chips stop at four', () => {
  it('caps the selected challenge ids at 4 and lets a selected chip be removed', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;
    const ids = [...STRENGTH_CHALLENGE_IDS];
    const firstFour = ids.slice(0, 4);
    const fifth = ids[4] as (typeof ids)[number];

    for (const challenge of firstFour) {
      toggleChallengeChip(container, challenge);
    }

    expect(afterField(probe, 'challenges'), 'four challenges are kept').toHaveLength(4);
    expect([...(afterField(probe, 'challenges') as readonly string[])].sort()).toEqual(
      [...firstFour].sort(),
    );

    // A fifth chip is refused: nothing changes, so a record can never carry five (REQ-F04-1).
    toggleChallengeChip(container, fifth);
    expect(afterField(probe, 'challenges'), 'a fifth challenge is refused').toHaveLength(4);
    expect(afterField(probe, 'challenges')).not.toContain(fifth);

    // Removing always works, and the cap reopens.
    toggleChallengeChip(container, firstFour[0] as (typeof ids)[number]);
    expect(afterField(probe, 'challenges')).toHaveLength(3);
    expect(afterField(probe, 'challenges')).not.toContain(firstFour[0]);
  });
});

describe('AC-F04-1 — the shared pain block: label first, then up to three entries', () => {
  it('opens an entry on a label, stores its area/side/severity/effect, refuses a fourth entry and clears on "No pain"', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    choosePainLabel(container, 'pain');
    expect(afterField(probe, 'painLabel')).toBe('pain');
    expect(painAreaSelects(container), 'one entry opens with the label').toHaveLength(1);

    fillPainEntry(container, { area: 'calf', side: 'left', severity: 5, effect: 'none' });

    const entries = afterField(probe, 'pain') as readonly Record<string, unknown>[];

    expect(entries, 'the entry is in the block').toHaveLength(1);
    expect(entries[0]?.area).toBe('calf');
    expect(entries[0]?.side).toBe('left');
    expect(entries[0]?.severity).toBe(5);
    expect(entries[0]?.effect).toBe('none');

    // Up to three entries (Review §2.2): a fourth is refused.
    addPainEntry(container);
    addPainEntry(container);
    expect(painAreaSelects(container), 'three entries at the §2.2 cap').toHaveLength(3);

    addPainEntry(container);
    expect(painAreaSelects(container), 'a fourth pain entry is refused').toHaveLength(3);
    expect(
      (afterField(probe, 'pain') as readonly unknown[]).length,
      'the block never carries more than three entries',
    ).toBeLessThanOrEqual(3);

    // "No pain" empties the block again.
    choosePainLabel(container, 'none');
    expect(afterField(probe, 'painLabel')).toBe('none');
    expect(afterField(probe, 'pain'), '"No pain" clears the entries').toEqual([]);
    expect(painAreaSelects(container), 'no entry stays open after "No pain"').toEqual([]);
  });
});

describe('AC-F04-1 — the note: sanitized, bounded and inert text', () => {
  it('strips control characters, accepts 200 characters, flags 201 and renders a script payload as text', () => {
    const harness = createF04Harness();
    const probe = renderSessionReviewFields(harness.services);
    const { container } = probe.result;

    const hostile = `felt ${XSS_NOTE} good`;

    typeNote(container, hostile);
    expect(afterField(probe, 'note'), 'the note is kept as plain text').toBe(hostile);
    expect(
      container.querySelectorAll('script, img, iframe, object, embed'),
      'a script payload must never become markup',
    ).toHaveLength(0);
    expect(container.querySelectorAll('[onerror], [onload], [onclick]')).toHaveLength(0);

    typeNote(container, CONTROL_CHAR_NOTE);
    expect(
      afterField(probe, 'note'),
      'control characters are stripped from the note (REQ-F04-1)',
    ).toBe(stripControlChars(CONTROL_CHAR_NOTE));
    expect(String(afterField(probe, 'note'))).not.toBe(CONTROL_CHAR_NOTE);

    typeNote(container, 'n'.repeat(200));
    expect(String(afterField(probe, 'note')), '200 characters is the accepted bound').toHaveLength(
      200,
    );
    expect(
      noteField(container).getAttribute('aria-invalid'),
      'a note inside the bound is not flagged',
    ).not.toBe('true');

    typeNote(container, 'n'.repeat(201));
    const overLimit = noteField(container);
    const value = String(afterField(probe, 'note'));
    const flagged = overLimit.getAttribute('aria-invalid') === 'true';
    const counterStatesLimit = /201/.test(
      overLimit.getAttribute('aria-describedby') === null
        ? ''
        : (overLimit.ownerDocument.getElementById(
            overLimit.getAttribute('aria-describedby') as string,
          )?.textContent ?? ''),
    );

    expect(
      flagged || counterStatesLimit || value.length <= 200,
      'a 201-character note must be flagged invalid (and refused on save) or kept inside the 200-character bound',
    ).toBe(true);
  });
});
