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
      'nav',
      'onboarding',
      'plan',
      'reviewMarkers',
      'settings',
      'states',
      'strengthLog',
      'trends',
      'weeklyReview',
    ]);
  });

  it('keeps the seven nav labels in contract order', () => {
    expect([
      UI_TRANSLATION_EN.nav.home,
      UI_TRANSLATION_EN.nav.plan,
      UI_TRANSLATION_EN.nav.trends,
      UI_TRANSLATION_EN.nav.advice,
      UI_TRANSLATION_EN.nav.strength,
      UI_TRANSLATION_EN.nav.fitness,
      UI_TRANSLATION_EN.nav.settings,
    ]).toStrictEqual(['Home', 'Plan', 'Trends', 'Advice', 'Strength', 'Fitness', 'Settings']);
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
});
