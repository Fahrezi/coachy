import { useId, useState, type ReactElement } from 'react';

import {
  BODY_AREAS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_LABELS,
  PAIN_SIDES,
  PAIN_WHEN,
  REVIEW_TRANSLATION_EN,
  type BodyArea,
  type PainCharacter,
  type PainEffect,
  type PainLabel,
  type PainSide,
  type PainWhen,
} from '@coach/shared';

import {
  EMPTY_PAIN_ENTRY,
  PAIN_ENTRY_LIMIT,
  painSeverityBand,
  type RunReviewPainEntryForm,
} from '../run/runForm';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { ScaleRow } from './ScaleRow';

/**
 * The Review §2.2 pain block, shared by the run and strength reviews.
 *
 * The user picks **No pain / Slight niggle / Pain** first; a niggle or pain choice opens up to
 * three entries, each with area, side, severity 0-10 (a slider that states its descriptor), an
 * optional character and timing, and the required effect on the session. The block never types
 * `painLevel`: that level is derived from the entries by `derivePainLevel` when the record is
 * built (REQ-F02-4), so the label shown here can never contradict the stored level.
 *
 * Every option label comes from the shared `REVIEW_TRANSLATION_EN` (no second copy, DR-87), the
 * chrome from `REVIEW_UI_EN`, the state from `aria-pressed` plus text, and every control is a
 * native button/select/range input so it is keyboard operable with 44 px targets.
 */
export interface PainBlockValue {
  readonly painLabel: PainLabel | null;
  readonly pain: readonly RunReviewPainEntryForm[];
}

export interface PainBlockProps {
  readonly value: PainBlockValue;
  readonly onChange: (next: PainBlockValue) => void;
}

/** The three label bands (the enum ids) with their translated labels. */
const LABEL_OPTIONS = PAIN_LABELS.map((label) => ({
  value: label,
  label: REVIEW_TRANSLATION_EN.painLabels[label],
}));

/** The three sides with their translated labels. */
const SIDE_OPTIONS = PAIN_SIDES.map((side) => ({
  value: side,
  label: REVIEW_TRANSLATION_EN.painSides[side],
}));

export function PainBlock({ value, onChange }: PainBlockProps): ReactElement {
  const baseId = useId();
  const statusId = `${baseId}-status`;
  const opensEntries = value.painLabel === 'niggle' || value.painLabel === 'pain';
  const atLimit = value.pain.length >= PAIN_ENTRY_LIMIT;
  const [refused, setRefused] = useState(false);

  function selectLabel(painLabel: PainLabel): void {
    if (painLabel === 'none') {
      onChange({ painLabel, pain: [] });
      return;
    }

    onChange({
      painLabel,
      pain: value.pain.length === 0 ? [EMPTY_PAIN_ENTRY] : value.pain,
    });
  }

  function updateEntry(index: number, patch: Partial<RunReviewPainEntryForm>): void {
    onChange({
      painLabel: value.painLabel,
      pain: value.pain.map((entry, position) =>
        position === index ? { ...entry, ...patch } : entry,
      ),
    });
  }

  function removeEntry(index: number): void {
    onChange({
      painLabel: value.painLabel,
      pain: value.pain.filter((_entry, position) => position !== index),
    });
  }

  function addEntry(): void {
    if (atLimit) {
      setRefused(true);
      return;
    }

    setRefused(false);
    onChange({ painLabel: value.painLabel, pain: [...value.pain, EMPTY_PAIN_ENTRY] });
  }

  return (
    <section className="flex flex-col gap-3">
      <ScaleRow
        legend={REVIEW_UI_EN.painBlock.labelLegend}
        options={LABEL_OPTIONS}
        value={value.painLabel}
        onChange={selectLabel}
      />

      {opensEntries
        ? value.pain.map((entry, index) => (
            <PainEntryFields
              key={`${baseId}-${String(index)}`}
              idPrefix={`${baseId}-${String(index)}`}
              index={index}
              entry={entry}
              onChange={(patch) => {
                updateEntry(index, patch);
              }}
              onRemove={() => {
                removeEntry(index);
              }}
            />
          ))
        : null}

      {opensEntries ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-disabled={atLimit}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base"
            onClick={addEntry}
          >
            {REVIEW_UI_EN.painBlock.addEntry}
          </button>
          <p
            id={statusId}
            role="status"
            aria-live="polite"
            className="text-sm text-[var(--muted-foreground)]"
          >
            {refused
              ? formatReviewUi(REVIEW_UI_EN.painBlock.limit, { max: String(PAIN_ENTRY_LIMIT) })
              : ''}
          </p>
        </div>
      ) : null}
    </section>
  );
}

/** One entry: the required area, side, severity and effect, and the two optional details. */
function PainEntryFields({
  idPrefix,
  index,
  entry,
  onChange,
  onRemove,
}: {
  readonly idPrefix: string;
  readonly index: number;
  readonly entry: RunReviewPainEntryForm;
  readonly onChange: (patch: Partial<RunReviewPainEntryForm>) => void;
  readonly onRemove: () => void;
}): ReactElement {
  const severity = entry.severity ?? 0;
  const severityId = `${idPrefix}-severity`;
  const severityTextId = `${idPrefix}-severity-text`;

  return (
    <fieldset className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
      <legend className="text-base font-medium text-[var(--foreground)]">
        {formatReviewUi(REVIEW_UI_EN.painBlock.entryLegend, { index: String(index + 1) })}
      </legend>

      <OptionSelect
        id={`${idPrefix}-area`}
        label={REVIEW_UI_EN.painBlock.area}
        value={entry.area}
        options={BODY_AREAS.map((area) => ({
          value: area,
          label: REVIEW_TRANSLATION_EN.bodyAreas[area],
        }))}
        onChange={(area: BodyArea | null) => {
          if (area !== null) {
            onChange({ area });
          }
        }}
      />

      <ScaleRow
        legend={REVIEW_UI_EN.painBlock.side}
        options={SIDE_OPTIONS}
        value={entry.side}
        onChange={(side: PainSide) => {
          onChange({ side });
        }}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor={severityId} className="text-base font-medium text-[var(--foreground)]">
          {REVIEW_UI_EN.painBlock.severity}
        </label>
        <input
          id={severityId}
          type="range"
          min={0}
          max={10}
          step={1}
          value={severity}
          aria-describedby={severityTextId}
          aria-valuetext={REVIEW_UI_EN.painBlock.severityBands[painSeverityBand(severity)]}
          className="min-h-11 w-full"
          onChange={(event) => {
            onChange({ severity: Number(event.target.value) });
          }}
        />
        <p id={severityTextId} className="text-sm text-[var(--muted-foreground)]">
          {`${String(severity)} — ${REVIEW_UI_EN.painBlock.severityBands[painSeverityBand(severity)]}`}
        </p>
      </div>

      <OptionSelect
        id={`${idPrefix}-character`}
        label={REVIEW_UI_EN.painBlock.character}
        value={entry.character}
        optional
        options={PAIN_CHARACTERS.map((character) => ({
          value: character,
          label: REVIEW_TRANSLATION_EN.painCharacters[character],
        }))}
        onChange={(character: PainCharacter | null) => {
          onChange({ character });
        }}
      />

      <OptionSelect
        id={`${idPrefix}-when`}
        label={REVIEW_UI_EN.painBlock.when}
        value={entry.when}
        optional
        options={PAIN_WHEN.map((when) => ({
          value: when,
          label: REVIEW_TRANSLATION_EN.painWhen[when],
        }))}
        onChange={(when: PainWhen | null) => {
          onChange({ when });
        }}
      />

      <OptionSelect
        id={`${idPrefix}-effect`}
        label={REVIEW_UI_EN.painBlock.effect}
        value={entry.effect}
        options={PAIN_EFFECTS.map((effect) => ({
          value: effect,
          label: REVIEW_TRANSLATION_EN.painEffects[effect],
        }))}
        onChange={(effect: PainEffect | null) => {
          if (effect !== null) {
            onChange({ effect });
          }
        }}
      />

      <button
        type="button"
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base"
        onClick={onRemove}
      >
        {formatReviewUi(REVIEW_UI_EN.painBlock.removeEntry, { index: String(index + 1) })}
      </button>
    </fieldset>
  );
}

/** One labelled select; `optional` adds the translated "not answered" choice. */
function OptionSelect<T extends string>({
  id,
  label,
  value,
  options,
  onChange,
  optional = false,
}: {
  readonly id: string;
  readonly label: string;
  readonly value: T | null;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly onChange: (value: T | null) => void;
  readonly optional?: boolean;
}): ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-base font-medium text-[var(--foreground)]">
        {label}
      </label>
      <select
        id={id}
        value={value ?? ''}
        className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full p-2 text-base"
        onChange={(event) => {
          const next = event.target.value;
          onChange(next === '' ? null : (next as T));
        }}
      >
        {optional || value === null ? (
          <option value="">{REVIEW_UI_EN.painBlock.notAnswered}</option>
        ) : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
