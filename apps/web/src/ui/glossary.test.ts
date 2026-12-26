import { describe, expect, it } from 'vitest';

import { GLOSSARY_TERM_IDS, GLOSSARY_TERMS, glossaryTerm, isGlossaryTermId } from './glossary';

const REQUIRED_TERMS = [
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
];

describe('glossary', () => {
  it('covers every required beginner term', () => {
    expect([...GLOSSARY_TERM_IDS].sort()).toStrictEqual(REQUIRED_TERMS.slice().sort());
  });

  it('gives every term a label, short explanation, detail and example in plain text', () => {
    for (const term of GLOSSARY_TERMS) {
      expect(term.id).toBeTruthy();
      expect(term.label.trim().length).toBeGreaterThan(0);
      expect(term.short.trim().length).toBeGreaterThan(0);
      expect(term.detail.trim().length).toBeGreaterThan(0);
      expect(term.example.trim().length).toBeGreaterThan(0);
      const copy = `${term.label} ${term.short} ${term.detail} ${term.example}`;
      expect(copy).not.toMatch(/https?:|www\.|dangerously|<\/?[a-z]/i);
    }
  });

  it('looks up a term by id and guards unknown ids', () => {
    expect(glossaryTerm('vdot').label).toBe('VDOT');
    expect(glossaryTerm('easyPace').short).toContain('comfortable');
    expect(isGlossaryTermId('rpe')).toBe(true);
    expect(isGlossaryTermId('not-a-term')).toBe(false);
  });
});
