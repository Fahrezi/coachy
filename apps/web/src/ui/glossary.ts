import { UI_TRANSLATION_EN } from './translation';

/** Every beginner term the app explains in tooltips and the Help sheet. */
export const GLOSSARY_TERM_IDS = [
  'vdot',
  'rpe',
  'feltStrength',
  'easyPace',
  'marathonPace',
  'thresholdPace',
  'intervalPace',
  'repetitionPace',
  'longRun',
  'qualityRun',
  'recoveryWeek',
  'taper',
  'weeklyVolume',
  'readiness',
  'feasibility',
  'heartRate',
  'cadence',
] as const;

export type GlossaryTermId = (typeof GLOSSARY_TERM_IDS)[number];

export interface GlossaryTerm {
  readonly id: GlossaryTermId;
  readonly label: string;
  readonly short: string;
  readonly detail: string;
  readonly example: string;
}

export function isGlossaryTermId(value: string): value is GlossaryTermId {
  return (GLOSSARY_TERM_IDS as readonly string[]).includes(value);
}

export function glossaryTerm(id: GlossaryTermId): GlossaryTerm {
  return { id, ...UI_TRANSLATION_EN.glossary[id] };
}

export const GLOSSARY_TERMS: readonly GlossaryTerm[] = GLOSSARY_TERM_IDS.map((id) =>
  glossaryTerm(id),
);
