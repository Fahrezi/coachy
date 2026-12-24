/**
 * The one Phase 9 UI string file (DR-110 F, Review §4 "one translation file").
 *
 * English first, Indonesian-ready shape: every string is a plain value that a component renders
 * as React text, never as markup. Review labels are not copied here — they come from the shared
 * `REVIEW_TRANSLATION_EN` keyed by enum id. No AI copy beyond the single static "not part of this
 * build" line, and no external origin or gateway address anywhere.
 */
export const UI_TRANSLATION_EN = {
  nav: {
    primaryLabel: 'Primary',
    home: 'Home',
    plan: 'Plan',
    trends: 'Trends',
    advice: 'Advice',
    strength: 'Strength',
    fitness: 'Fitness',
    settings: 'Settings',
  },
  common: {
    appName: 'Running Coach',
    onboardingHeading: 'Onboarding',
    activityHeading: 'Activity',
    notFoundHeading: 'Not found',
    notFoundBody: 'This page does not exist. Use the navigation to open another screen.',
    arrivesInFeature: {
      onboarding: 'This screen arrives in feature F02.',
      fitness: 'This screen arrives in feature F02.',
      advice: 'This screen arrives in feature F03.',
      trends: 'This screen arrives in feature F04.',
      strength: 'This screen arrives in feature F04.',
      activity: 'This screen arrives in feature F04.',
    },
    activityUnknown: 'That activity was not found on this device.',
  },
  states: {
    loading: 'Loading…',
    error: 'Something went wrong.',
    empty: 'Nothing to show yet.',
    retry: 'Retry',
  },
  settings: {
    intro: 'Everything on this screen stays on this device.',
    storageHeading: 'Storage',
    whereDataLives: 'Your training data is stored only in this browser on this device.',
    storageDenied:
      'Storage permission was denied. Your data stays on this device, but the browser may clear it.',
    exportHeading: 'Export',
    exportDescription: 'Download every record on this device as one JSON file.',
    exportAction: 'Export data',
    exportLoading: 'Preparing export…',
    exportSuccess: 'Export ready: {filename}',
    exportEmpty: 'There is nothing stored on this device yet.',
    exportFailed: 'The export could not be prepared.',
    exportFileName: 'coach-export.json',
    importHeading: 'Import',
    importDescription: 'Choose an export file. It is validated before anything is written.',
    importLabel: 'Import file',
    importLoading: 'Reading the file…',
    importEmpty: 'No file chosen yet.',
    importSuccess:
      'Import finished. Added {added}, updated {updated}, deleted {deleted}, skipped {skipped}.',
    importInvalid: 'That file is not a valid export. Nothing was changed.',
    importFailed: 'The import could not be completed. Nothing was changed.',
    deleteHeading: 'Delete local data',
    deleteDescription: 'Delete every record stored on this device.',
    deleteAction: 'Delete all local data',
    deleteConfirmQuestion: 'Delete all local data? This cannot be undone.',
    deleteConfirmAction: 'Yes, delete',
    deleteCancelAction: 'Cancel',
    deleteLoading: 'Deleting local data…',
    deleteSuccess: 'Deleted {count} local records.',
    deleteEmpty: 'There are no local records to delete.',
    deleteFailed: 'The local data could not be deleted.',
    unitsHeading: 'Units',
    unitsLegend: 'Distance units',
    unitsMetric: 'Metric (km)',
    unitsImperial: 'Imperial (mi)',
    saveUnits: 'Save units',
    timezoneHeading: 'Time zone',
    timezoneLabel: 'Time zone',
    timezoneHint: 'An IANA zone name, for example Asia/Jakarta',
    saveTimezone: 'Save time zone',
    invalidTimezone: 'Enter a valid IANA time zone, for example Asia/Jakarta.',
    saveLoading: 'Saving…',
    saveSuccess: 'Saved.',
    saveFailed: 'That setting could not be saved.',
    settingsEmpty: 'No settings are stored yet. Defaults apply.',
    aiHeading: 'AI coach',
    aiNotInBuild: 'AI coach is not part of this build.',
  },
  charts: {
    summaryLabel: 'Summary',
    tableCaption: 'Data table',
    empty: 'No chart data yet.',
  },
} as const;

export type UiTranslationEn = typeof UI_TRANSLATION_EN;

/** Replace `{name}` placeholders with the supplied values; unknown placeholders stay visible. */
export function formatUiText(template: string, values: Readonly<Record<string, string>>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
