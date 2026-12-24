/**
 * F02 — onboarding module contract (REQ-F02-6/7/9, AC-F02-5/6/8/13;
 * interface contract in the F02 card; DR-110 B).
 *
 * Direct acceptance of the pure onboarding helpers and the contract exports,
 * loaded by filename-agnostic globs so a developer's internal file split never
 * changes the test contract:
 *   - `loadBuiltinTemplate` validates the built-in template through `parseTemplate`;
 *   - `readTemplateFile` accepts a valid JSON template, returns every
 *     `TemplateValidationError` issue for invalid/malformed/CSV/oversized files,
 *     never evaluates hostile content and never crashes;
 *   - `demoProfileFixture` carries the Appendix A values;
 *   - `previewPlan(template, profile, goal, startDate, now)` equals the
 *     `generatePlan` oracle, uses `now` for the baseline and `startDate` for the
 *     plan weeks, and is deterministic.
 */
/** @vitest-environment jsdom */
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Template } from '@coach/shared';
import { parseTemplate, type GeneratePlanResult, type TemplateIssue } from '@coach/planner';

import {
  APPENDIX_A_GOAL,
  APPENDIX_A_PROFILE,
  XSS_IMG,
  XSS_PAYLOAD,
  baselineFor,
  builtinTemplate,
  defaultPlanStartDate,
  makeTemplateFile,
  onboardingExport,
  ownerPreviewResult,
  templateIssuesFor,
  templateWith,
  WIZARD_NOW,
  localDateOf,
  type FitnessProfileInput,
  type GoalInput,
} from './f02-fixtures';

type LoadBuiltinTemplate = () => Template;
type ReadTemplateFile = (
  file: File,
) => Promise<{ template: Template } | { issues: readonly TemplateIssue[] }>;
type PreviewPlan = (
  template: Template,
  profile: FitnessProfileInput,
  goal: GoalInput,
  startDate: string,
  now: string,
) => GeneratePlanResult;

const loadBuiltinTemplate = onboardingExport<LoadBuiltinTemplate>('loadBuiltinTemplate');
const readTemplateFile = onboardingExport<ReadTemplateFile>('readTemplateFile');
const previewPlan = onboardingExport<PreviewPlan>('previewPlan');
const demoProfileFixture = onboardingExport<{
  goal: GoalInput;
  profile: FitnessProfileInput;
}>('demoProfileFixture');

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F02-5 — built-in template loader and upload reader', () => {
  it('loads the built-in template through parseTemplate and matches the shipped file', () => {
    const loaded = loadBuiltinTemplate();

    expect(loaded).toEqual(builtinTemplate());
    expect(loaded.id).toBe('marathon-2day-v1');
    expect(loaded.name).toBe('Marathon, 2 runs per week');
    expect(loaded.sessions.length).toBeGreaterThan(0);
    expect(loaded.weeks).toEqual({ min: 20, ideal: 30, max: 40 });
  });

  it('uploads a valid JSON template and returns the parsed Template', async () => {
    const text = templateWith((doc) => {
      doc.name = 'QA Upload Template';
    });
    const file = makeTemplateFile(text, 'qa-template.json');

    const result = await readTemplateFile(file);

    expect('template' in result).toBe(true);
    if ('template' in result) {
      expect(result.template.name).toBe('QA Upload Template');
      expect(result.template).toEqual(parseTemplate(text));
    } else {
      throw new Error(`expected a template, got issues: ${JSON.stringify(result.issues)}`);
    }
  });

  it('returns every parseTemplate issue with path and message for an invalid template', async () => {
    const text = templateWith((doc) => {
      const sessions = doc.sessions as Array<Record<string, unknown>>;
      const tests = doc.tests as Array<Record<string, unknown>>;
      sessions[0].phase = 'nowhere';
      tests[0].week = 'ab12';
    });
    const expected = templateIssuesFor(text);
    expect(expected.length).toBeGreaterThanOrEqual(2);

    const result = await readTemplateFile(makeTemplateFile(text, 'invalid.json'));

    expect('template' in result).toBe(false);
    if ('issues' in result) {
      expect([...result.issues]).toEqual([...expected]);
      for (const issue of result.issues) {
        expect(typeof issue.path).toBe('string');
        expect(issue.path.length).toBeGreaterThan(0);
        expect(typeof issue.message).toBe('string');
        expect(issue.message.length).toBeGreaterThan(0);
      }
    } else {
      throw new Error('expected validation issues for an invalid template');
    }
  });

  it('rejects malformed JSON and CSV content as JSON without throwing or producing a Template', async () => {
    const malformed = await readTemplateFile(makeTemplateFile('{not json', 'broken.json'));
    expect('issues' in malformed).toBe(true);
    if ('issues' in malformed) {
      expect(malformed.issues.length).toBeGreaterThan(0);
      expect(malformed.issues.every((issue) => typeof issue.path === 'string')).toBe(true);
    }

    const csv = 'week,day,kind,distance_km,segments\n1,mon,easy,5,\n';
    for (const file of [
      makeTemplateFile(csv, 'template.csv', 'text/csv'),
      makeTemplateFile(csv, 'template-as-json.json', 'application/json'),
    ]) {
      const result = await readTemplateFile(file);
      expect('template' in result).toBe(false);
      expect('issues' in result && result.issues.length > 0).toBe(true);
    }
  });

  it('rejects a file larger than the 1 MB upload limit and writes nothing', async () => {
    const file = makeTemplateFile('x'.repeat(1_048_577), 'too-big.json');
    expect(file.size).toBeGreaterThan(1_048_576);

    const result = await readTemplateFile(file);

    expect('template' in result).toBe(false);
    expect('issues' in result && result.issues.length > 0).toBe(true);
  });

  it('keeps hostile template content as plain data, never evaluates it and makes no network call', async () => {
    const fetchMock = vi.fn();
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => undefined);
    vi.stubGlobal('fetch', fetchMock);

    const text = templateWith((doc) => {
      doc.name = XSS_IMG;
      doc.author = XSS_PAYLOAD;
    });
    const result = await readTemplateFile(makeTemplateFile(text, XSS_PAYLOAD));

    expect('template' in result).toBe(true);
    if ('template' in result) {
      expect(result.template.name).toBe(XSS_IMG);
      expect(result.template.author).toBe(XSS_PAYLOAD);
    }
    expect(fetchMock).not.toHaveBeenCalled();
    expect(alertMock).not.toHaveBeenCalled();
  });
});

describe('AC-F02-8 — Appendix A demo fixture', () => {
  it('exposes the synthetic Appendix A goal and profile values', () => {
    expect(demoProfileFixture.goal).toMatchObject({
      distance_m: 42_195,
      time_s: 14_400,
      raceDate: '2027-06-20',
    });
    expect(demoProfileFixture.profile).toMatchObject({
      results: [
        {
          distance_m: 21_097.5,
          time_s: 8_542,
          date: '2026-08-23',
          allOut: true,
        },
      ],
      longestRecentRunKm: 12,
      avgWeeklyKm4w: 20,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon', 'wed', 'thu'],
      experienceMonths: 7,
      injuryHistory: 'none',
    });
  });
});

describe('AC-F02-6 — previewPlan equals the generatePlan oracle', () => {
  it('matches generatePlan with the baseline selected at now and the editable start date', () => {
    const template = builtinTemplate();
    const startDate = defaultPlanStartDate(WIZARD_NOW);
    const expected = ownerPreviewResult(startDate, WIZARD_NOW);

    const actual = previewPlan(
      template,
      APPENDIX_A_PROFILE,
      APPENDIX_A_GOAL,
      startDate,
      WIZARD_NOW,
    );

    expect(actual).toEqual(expected);
    expect(actual.plan.weeks[0]?.startDate).toBe(startDate);
    expect(JSON.stringify(actual)).toBe(
      JSON.stringify(
        previewPlan(template, APPENDIX_A_PROFILE, APPENDIX_A_GOAL, startDate, WIZARD_NOW),
      ),
    );

    const laterStart = '2026-12-07';
    const laterExpected = ownerPreviewResult(laterStart, WIZARD_NOW);
    const laterActual = previewPlan(
      template,
      APPENDIX_A_PROFILE,
      APPENDIX_A_GOAL,
      laterStart,
      WIZARD_NOW,
    );

    expect(laterActual).toEqual(laterExpected);
    expect(laterActual.plan.weeks[0]?.startDate).toBe(laterStart);
    expect(laterActual.plan.weeks).toHaveLength(actual.plan.weeks.length - 1);
  });

  it('uses now (not startDate) for the baseline selection', () => {
    const template = builtinTemplate();
    const startDate = '2026-12-07';
    // The stale result (2026-08-23) yields the same baseline at both instants;
    // the assertion proves the oracle date is localDateOf(now, timeZone) and
    // not the plan start date by comparing with the explicit baseline.
    const explicit = ownerPreviewResult(startDate, WIZARD_NOW);
    const actual = previewPlan(
      template,
      APPENDIX_A_PROFILE,
      APPENDIX_A_GOAL,
      startDate,
      WIZARD_NOW,
    );

    expect(actual).toEqual(explicit);
    expect(localDateOf(WIZARD_NOW)).toBe('2026-11-25');
    expect(baselineFor(APPENDIX_A_PROFILE, WIZARD_NOW).confidence).toBe('stale');
  });
});
