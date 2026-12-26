// @vitest-environment node
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * Theme adoption guards for the primary screens (mobile design foundation, Task 4).
 *
 * Every primary surface must render through the glass tokens (`glass-card`, `glass-panel`,
 * `glass-button`, `glass-input`, `glass-text`, `glass-muted` or `var(--glass-*)`), use no legacy
 * opaque slate surface, no fixed pixel width above 320 px, and give every button/anchor a 44 px
 * target plus a visible keyboard focus ring. Labels and contrast come from the tokens checked in
 * `ui/theme.test.ts`; this scan keeps the screens from drifting back to raw slate colours.
 */
const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function collectSources(dir: string): [string, string][] {
  const rows: [string, string][] = [];

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const absolute = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      rows.push(...collectSources(absolute));
      continue;
    }

    if (!/\.(?:ts|tsx)$/.test(entry.name) || /\.test\.(?:ts|tsx)$/.test(entry.name)) {
      continue;
    }

    const relative = `./${path.relative(srcRoot, absolute).split(path.sep).join('/')}`;
    rows.push([relative, readFileSync(absolute, 'utf8')]);
  }

  return rows;
}

const entries = new Map(collectSources(srcRoot));

const PRIMARY_SURFACES = [
  './components/AppShell.tsx',
  './components/BottomNav.tsx',
  './components/MoreSheet.tsx',
  './components/HelpSheet.tsx',
  './components/ui/InfoTip.tsx',
  './routes/PlanUpdatePage.tsx',
  './planUpdate/PlanUpdateWizard.tsx',
  './planUpdate/WizardProgress.tsx',
  './planUpdate/StepGoalType.tsx',
  './planUpdate/StepCondition.tsx',
  './planUpdate/StepRequirements.tsx',
  './planUpdate/StepReviewApply.tsx',
  './routes/HomePage.tsx',
  './routes/PlanPage.tsx',
  './routes/ActivityPage.tsx',
  './routes/TrendsPage.tsx',
  './routes/AdvicePage.tsx',
  './routes/StrengthPage.tsx',
  './routes/FitnessPage.tsx',
  './routes/SettingsPage.tsx',
  './routes/OnboardingPage.tsx',
  './routes/ReviewsPage.tsx',
  './routes/NotFoundPage.tsx',
  './dashboard/HomeDashboard.tsx',
  './dashboard/WeekStrip.tsx',
  './dashboard/DaySchedule.tsx',
  './dashboard/TodaySessionCard.tsx',
  './dashboard/CompleteSessionSheet.tsx',
  './dashboard/SessionActualSummary.tsx',
  './dashboard/UpcomingSessions.tsx',
  './dashboard/LastActivitySection.tsx',
  './dashboard/AdviceCardsSection.tsx',
  './dashboard/AdjustmentsSection.tsx',
  './dashboard/DiffRows.tsx',
  './dashboard/ReviewMarkers.tsx',
  './dashboard/PlanView.tsx',
  './dashboard/ActivityDetail.tsx',
  './dashboard/TrendsScreen.tsx',
  './dashboard/AdviceScreen.tsx',
  './dashboard/StrengthLog.tsx',
  './fitness/FitnessScreen.tsx',
  './fitness/ProfileEditor.tsx',
  './fitness/RebaselineDiff.tsx',
  './onboarding/OnboardingWizard.tsx',
  './onboarding/StepGoal.tsx',
  './onboarding/StepFitness.tsx',
  './onboarding/StepAvailability.tsx',
  './onboarding/StepFeasibility.tsx',
  './onboarding/StepTemplate.tsx',
  './onboarding/StepPlanPreview.tsx',
  './onboarding/PlanViews.tsx',
  './onboarding/TemplatePreview.tsx',
  './onboarding/WizardStepIndicator.tsx',
  './reviews/HomeReviewCards.tsx',
  './reviews/WeeklyReviewCard.tsx',
  './reviews/components/ChipGroup.tsx',
  './reviews/components/NoteField.tsx',
  './reviews/components/PainBlock.tsx',
  './reviews/components/ScaleRow.tsx',
  './reviews/run/RunReviewDetails.tsx',
  './reviews/run/RunReviewScreen.tsx',
  './reviews/strength/ExerciseCard.tsx',
  './reviews/strength/ExerciseChart.tsx',
  './reviews/strength/ExerciseHistory.tsx',
  './reviews/strength/FollowUpCard.tsx',
  './reviews/strength/SessionReviewFields.tsx',
  './reviews/strength/StrengthSessionScreen.tsx',
  './import/ImportPanel.tsx',
  './import/ManualEntryForm.tsx',
  './import/MatchSummary.tsx',
  './import/PreviewForm.tsx',
  './calendar/IcsDownloadButton.tsx',
  './demoData/LoadDemoDataButton.tsx',
  './dev/LoadDemoProfileStub.tsx',
  './ui/states.tsx',
  './ui/ChartFrame.tsx',
] as const;

const GLASS_USAGE =
  /glass-(?:card|panel|button|input|text|muted)\b|var\(--(?:glass-|background|foreground|card|primary|muted|border|accent|ring|input)/;
const LEGACY_SLATE = /(?:^|[\s"'`])(?:text|bg|border|dark:(?:text|bg|border))-slate-\d{2,3}\b/;
const LEGACY_OPAQUE_SURFACE = /\bbg-white\b/;
const TOUCH_TARGET = /glass-button|min-h-11|h-11|h-12|min-h-\[44px\]|min-h-\[2\.75rem\]/;
const FOCUS_RING = /glass-button|focus-visible:outline|focus-visible:ring/;
const TEXT_ELEMENT = /<(?:p|span|h[1-6]|dt|dd|label|li|caption|figcaption|th|td)\b/;
const TEXT_TOKEN =
  /glass-(?:text|muted)\b|var\(--(?:glass-text|foreground|muted-foreground|primary-strong)/;
const PX_WIDTH_PATTERNS = [
  /\b(?:min-|max-)?w-\[(\d+)px\]/g,
  /(?:min|max)?[Ww]idth:\s*['"]?(\d+)px/g,
];
const CONSTANT_CLASS = /(?:export\s+)?const\s+([A-Z][A-Z0-9_]*)\s*=\s*'((?:[^'\\]|\\.)*)'/g;

function sourceOf(filePath: string): string {
  return entries.get(filePath) ?? '';
}

/**
 * Extract JSX opening tags for the named elements. A plain `[^>]*` regex stops at the `>` of an
 * arrow function (`onClick={() => ...}`), so the scan tracks string quotes and `{...}` depth and
 * only ends at a `>` outside both.
 */
function openingTags(source: string, names: readonly string[]): string[] {
  const pattern = new RegExp(`<(?:${names.join('|')})(?=[\\s>/])`, 'g');
  const tags: string[] = [];

  for (const match of source.matchAll(pattern)) {
    const start = match.index ?? 0;
    let index = start + match[0].length;
    let depth = 0;
    let quote: string | null = null;

    while (index < source.length) {
      const char = source[index] ?? '';

      if (quote !== null) {
        if (char === '\\') {
          index += 2;
          continue;
        }
        if (char === quote) {
          quote = null;
        }
        index += 1;
        continue;
      }

      if (char === "'" || char === '"' || char === '`') {
        quote = char;
      } else if (char === '{') {
        depth += 1;
      } else if (char === '}') {
        depth = Math.max(0, depth - 1);
      } else if (char === '>' && depth === 0) {
        tags.push(source.slice(start, index + 1));
        break;
      }

      index += 1;
    }
  }

  return tags;
}

function constantClasses(source: string): Map<string, string> {
  const map = new Map<string, string>();

  for (const match of source.matchAll(CONSTANT_CLASS)) {
    const name = match[1] ?? '';
    const value = match[2] ?? '';

    if (name !== '') {
      map.set(name, value);
    }
  }

  return map;
}

function resolvesTo(tag: string, constants: ReadonlyMap<string, string>, pattern: RegExp): boolean {
  if (pattern.test(tag)) {
    return true;
  }

  for (const [name, value] of constants) {
    if (tag.includes(name) && pattern.test(value)) {
      return true;
    }
  }

  return false;
}

describe('theme adoption on primary surfaces', () => {
  it('scans every primary surface file', () => {
    const missing = PRIMARY_SURFACES.filter((filePath) => !entries.has(filePath));

    expect(missing).toStrictEqual([]);
  });

  it('uses glass surfaces or tokens in every primary surface', () => {
    const offenders = PRIMARY_SURFACES.filter((filePath) => !GLASS_USAGE.test(sourceOf(filePath)));

    expect(offenders).toStrictEqual([]);
  });

  it('keeps no legacy slate colours or opaque white surfaces', () => {
    const offenders: string[] = [];

    for (const filePath of PRIMARY_SURFACES) {
      const source = sourceOf(filePath);
      const slate = LEGACY_SLATE.exec(source);
      const opaque = LEGACY_OPAQUE_SURFACE.exec(source);

      if (slate !== null) {
        offenders.push(`${filePath}: ${slate[0].trim()}`);
      }

      if (opaque !== null) {
        offenders.push(`${filePath}: ${opaque[0]}`);
      }
    }

    expect(offenders).toStrictEqual([]);
  });

  it('contains no fixed width above 320 px', () => {
    const offenders: string[] = [];

    for (const [filePath, source] of entries) {
      for (const pattern of PX_WIDTH_PATTERNS) {
        for (const match of source.matchAll(pattern)) {
          const px = Number.parseInt(match[1] ?? '', 10);
          if (Number.isFinite(px) && px > 320) {
            offenders.push(`${filePath}: ${match[0]}`);
          }
        }
      }
    }

    expect(offenders).toStrictEqual([]);
  });

  it('gives every button and anchor a 44 px target and a keyboard focus ring', () => {
    const offenders: string[] = [];

    for (const filePath of PRIMARY_SURFACES) {
      const source = sourceOf(filePath);
      const constants = constantClasses(source);

      for (const tag of openingTags(source, ['button', 'a'])) {
        if (!resolvesTo(tag, constants, TOUCH_TARGET)) {
          offenders.push(`${filePath}: missing 44px target in ${tag.slice(0, 80)}`);
        }

        if (!resolvesTo(tag, constants, FOCUS_RING)) {
          offenders.push(`${filePath}: missing focus ring in ${tag.slice(0, 80)}`);
        }
      }
    }

    expect(offenders).toStrictEqual([]);
  });

  it('uses theme text tokens wherever a surface renders text', () => {
    const offenders = PRIMARY_SURFACES.filter((filePath) => {
      const source = sourceOf(filePath);

      return TEXT_ELEMENT.test(source) && !TEXT_TOKEN.test(source);
    });

    expect(offenders).toStrictEqual([]);
  });

  it('labels every form control through an id or an aria label', () => {
    const offenders: string[] = [];

    for (const filePath of PRIMARY_SURFACES) {
      const source = sourceOf(filePath);

      for (const tag of openingTags(source, ['input', 'select', 'textarea'])) {
        const isChoice = /type="(?:checkbox|radio)"/.test(tag);
        const named = isChoice || /\bid=/.test(tag) || /\baria-label(?:ledby)?=/.test(tag);

        if (!named) {
          offenders.push(`${filePath}: unlabelled control in ${tag.slice(0, 80)}`);
        }
      }
    }

    expect(offenders).toStrictEqual([]);
  });
});
