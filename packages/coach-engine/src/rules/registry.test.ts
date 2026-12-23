import type { BaselineVdot, TrainingPaces } from '@coach/fitness';

import { describe, expect, it } from 'vitest';

import type { FitnessProfile, Goal, Plan } from '@coach/shared';

import type { EvaluateContext } from '../types';
import { R01 } from './r01-volume-jump';
import { R22 } from './r22-low-feel-streak';
import { RULES } from './registry';

const NOW = '2026-12-14T08:00:00.000Z';
const ENV = { schemaVersion: 1 as const, createdAt: NOW, updatedAt: NOW, deletedAt: null };
const PROFILE: FitnessProfile = {
  ...ENV,
  id: '01ARZ3NDEKTSV4RRFFQ69G5F90',
  results: [],
  longestRecentRunKm: 12,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  runDays: ['tue', 'thu', 'sat', 'sun'],
  strengthDays: ['sat'],
  experienceMonths: 24,
  injuryHistory: 'none',
};
const GOAL: Goal = {
  ...ENV,
  id: '01ARZ3NDEKTSV4RRFFQ69G5F91',
  distance_m: 42195,
  time_s: 12600,
  raceDate: '2027-03-01',
};
const PACES: TrainingPaces = {
  easySlow: 380,
  easyFast: 320,
  marathon: 300,
  threshold: 280,
  interval: 260,
  repetition: 240,
};
const BASELINE: BaselineVdot = {
  vdot: 45,
  confidence: 'measured',
  result: { distance_m: 5000, time_s: 1200, date: '2026-12-01', allOut: true },
};
const PLAN: Plan = {
  ...ENV,
  id: '01ARZ3NDEKTSV4RRFFQ69G5F92',
  templateId: 't',
  version: 1,
  inputHash: 'h',
  weeks: [],
};

function makeContext(): EvaluateContext {
  return {
    profile: PROFILE,
    goal: GOAL,
    fitness: { baseline: BASELINE, paces: PACES },
    plan: PLAN,
    activities: [],
    strength: { sessions: [], reviews: [], followUps: [] },
    runReviews: [],
    now: NOW,
  };
}

describe('RULES registry (Phase 08 F04)', () => {
  it('has all 22 rules in exact id order R01…R22', () => {
    expect(RULES).toHaveLength(22);
    expect(RULES.map((rule) => rule.id)).toEqual([
      'R01',
      'R02',
      'R03',
      'R04',
      'R05',
      'R06',
      'R07',
      'R08',
      'R09',
      'R10',
      'R11',
      'R12',
      'R13',
      'R14',
      'R15',
      'R16',
      'R17',
      'R18',
      'R19',
      'R20',
      'R21',
      'R22',
    ]);
  });

  it('keeps ids, codes and why texts unique and non-empty', () => {
    const ids = new Set(RULES.map((rule) => rule.id));
    const codes = new Set(RULES.map((rule) => rule.code));
    const whys = new Set(RULES.map((rule) => rule.why));
    expect(ids.size).toBe(22);
    expect(codes.size).toBe(22);
    expect(whys.size).toBe(22);
    for (const rule of RULES) {
      expect(typeof rule.code).toBe('string');
      expect(rule.code.trim().length).toBeGreaterThan(0);
      expect(typeof rule.why).toBe('string');
      expect(rule.why.trim().length).toBeGreaterThan(0);
    }
  });

  it('is frozen, wired to the real rule modules and safe on a minimal context', () => {
    expect(Object.isFrozen(RULES)).toBe(true);
    expect(RULES[0]).toBe(R01);
    expect(RULES[21]).toBe(R22);

    const context = makeContext();
    for (const rule of RULES) {
      expect(typeof rule.evaluate).toBe('function');
      expect(rule.evaluate(context, null)).toEqual({ advice: [], adjustments: [] });
    }
  });
});
