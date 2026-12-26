import { describe, expect, it } from 'vitest';

import { formatUiText, UI_TRANSLATION_EN } from './translation';

describe('Phase 9 translation module (REQ-F01-8, DR-110 F)', () => {
  it('exports the contract groups as literal objects', () => {
    expect(Object.keys(UI_TRANSLATION_EN).sort()).toStrictEqual([
      'activity',
      'advice',
      'calendar',
      'charts',
      'common',
      'dashboard',
      'engine',
      'fitness',
      'glossary',
      'nav',
      'onboarding',
      'plan',
      'planUpdate',
      'reviewMarkers',
      'settings',
      'states',
      'strengthLog',
      'trends',
      'weeklyReview',
    ]);
  });

  it('keeps the five-slot bottom nav and More destinations labels in contract order', () => {
    expect([
      UI_TRANSLATION_EN.nav.home,
      UI_TRANSLATION_EN.nav.plan,
      UI_TRANSLATION_EN.nav.updatePlan,
      UI_TRANSLATION_EN.nav.progress,
      UI_TRANSLATION_EN.nav.more,
    ]).toStrictEqual(['Home', 'Plan', 'Update', 'Progress', 'More']);
    expect([
      UI_TRANSLATION_EN.nav.updatePlanLabel,
      UI_TRANSLATION_EN.nav.moreLabel,
      UI_TRANSLATION_EN.nav.moreTitle,
    ]).toStrictEqual(['Update plan', 'More destinations', 'More']);
    expect([
      UI_TRANSLATION_EN.nav.strength,
      UI_TRANSLATION_EN.nav.advice,
      UI_TRANSLATION_EN.nav.fitness,
      UI_TRANSLATION_EN.nav.settings,
      UI_TRANSLATION_EN.nav.reviews,
    ]).toStrictEqual(['Strength', 'Advice', 'Fitness', 'Settings', 'Reviews']);
    expect([
      UI_TRANSLATION_EN.nav.help,
      UI_TRANSLATION_EN.nav.helpLabel,
      UI_TRANSLATION_EN.nav.helpTitle,
    ]).toStrictEqual(['Help', 'Running terms guide', 'Running terms']);
  });

  it('has no empty string and no gateway or provider copy', () => {
    const values: string[] = [];

    const collect = (node: unknown): void => {
      if (typeof node === 'string') {
        values.push(node);
        return;
      }
      if (typeof node === 'object' && node !== null) {
        for (const child of Object.values(node)) {
          collect(child);
        }
      }
    };

    collect(UI_TRANSLATION_EN);

    expect(values.length).toBeGreaterThan(0);
    for (const value of values) {
      expect(value.trim()).not.toBe('');
    }
    expect(JSON.stringify(UI_TRANSLATION_EN)).not.toMatch(/gateway|openai|api[ _-]?key/i);
  });

  it('keeps the static AI line exactly as specified', () => {
    expect(UI_TRANSLATION_EN.settings.aiNotInBuild).toBe('AI coach is not part of this build.');
  });

  it('formatUiText replaces known placeholders and leaves unknown ones visible', () => {
    expect(formatUiText('Added {added}, skipped {skipped}', { added: '4' })).toBe(
      'Added 4, skipped {skipped}',
    );
    expect(formatUiText('no placeholders', {})).toBe('no placeholders');
  });

  it('adds exactly the eight additive demo data keys under settings (REQ-F02-9, AC-F02-10)', () => {
    const demoDataKeys = Object.keys(UI_TRANSLATION_EN.settings).filter((key) =>
      key.startsWith('demoData'),
    );

    expect(demoDataKeys).toStrictEqual([
      'demoDataHeading',
      'demoDataIntro',
      'demoDataButton',
      'demoDataConfirm',
      'demoDataConfirmButton',
      'demoDataCancel',
      'demoDataStatus',
      'demoDataError',
    ]);
    expect(UI_TRANSLATION_EN.settings.demoDataHeading).toBe('Demo data');
    expect(UI_TRANSLATION_EN.settings.demoDataButton).toBe('Load demo data');
    expect(UI_TRANSLATION_EN.settings.demoDataConfirmButton).toBe('Load anyway');
    expect(UI_TRANSLATION_EN.settings.demoDataCancel).toBe('Cancel');
    expect(UI_TRANSLATION_EN.settings.demoDataError).toBe('Demo data was not loaded. Try again.');
    expect(UI_TRANSLATION_EN.settings.demoDataIntro).toContain('12 weeks of synthetic');
    expect(UI_TRANSLATION_EN.settings.demoDataIntro).toContain('nothing leaves the device');
    expect(UI_TRANSLATION_EN.settings.demoDataConfirm).toContain('kept');
    expect(UI_TRANSLATION_EN.settings.demoDataConfirm).toContain('added');
    expect(
      formatUiText(UI_TRANSLATION_EN.settings.demoDataStatus, {
        weeks: '12',
        activities: '20',
        runReviews: '22',
        strengthSessions: '36',
      }),
    ).toBe('Loaded 12 weeks: 20 activities, 22 run reviews, 36 strength sessions.');
  });
});
