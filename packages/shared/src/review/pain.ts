/**
 * The conservative derived pain level (Review §2.2, §1.5, F08; DR-19).
 *
 * The level is computed in code and never typed by the user; the derived level overrides the
 * label the user picked. Pure: it reads no clock, no I/O and no randomness, and it never throws.
 */

import { REVIEW_CONFIG } from './config';
import { painCharacterSchema, painEffectSchema } from './enums';
import type { PainLabel } from './enums';

/** The derived pain level: the F07 pain label ids (`none`, `niggle`, `pain`). */
export type PainLevel = PainLabel;

/**
 * The part of a pain entry the derived level reads. Structural on purpose: F09's `PainEntry`
 * record is assignable to it, and this module never imports F09 (no import cycle).
 */
export interface PainEntryLike {
  severity: number;
  character?: string | null;
  effect: string;
}

type PainCharacterId = (typeof painCharacterSchema.options)[number];
type PainEffectId = (typeof painEffectSchema.options)[number];

/**
 * The documented character set that forces the derived level to `pain` (Review §2.2; AC-F08-3).
 * Every other pain character id leaves the entry non-escalating. The `satisfies` pins these
 * names against the F07 character enum, so a renamed id fails `pnpm typecheck`.
 */
const ESCALATING_CHARACTERS: ReadonlySet<string> = new Set<string>([
  'sharp',
  'burning',
] satisfies readonly PainCharacterId[]);

/** The documented effect set that forces the derived level to `pain` (Review §2.2; AC-F08-3). */
const ESCALATING_EFFECTS: ReadonlySet<string> = new Set<string>([
  'slowed',
  'stopped',
] satisfies readonly PainEffectId[]);

/**
 * The Review §2.2 derived pain level for a review's pain entries:
 *
 * 1. `pain` when any entry has `severity >= REVIEW_CONFIG.pain.painSeverityMin`, or a character
 *    from the escalating character set, or an effect from the escalating effect set;
 * 2. `niggle` when there are entries but none of the above;
 * 3. `none` when there are no entries.
 *
 * The entries are never mutated, a missing or `null` character never escalates, and `area`,
 * `side`, `when` and the user's label are not read (so extra properties are ignored).
 */
export function derivePainLevel(entries: readonly PainEntryLike[]): PainLevel {
  if (entries.length === 0) {
    return 'none';
  }

  return entries.some(escalates) ? 'pain' : 'niggle';
}

function escalates(entry: PainEntryLike): boolean {
  if (entry.severity >= REVIEW_CONFIG.pain.painSeverityMin) {
    return true;
  }

  const character = entry.character;
  if (character !== undefined && character !== null && ESCALATING_CHARACTERS.has(character)) {
    return true;
  }

  return ESCALATING_EFFECTS.has(entry.effect);
}
