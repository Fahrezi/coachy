import type { Template } from '@coach/shared';

import {
  TemplateValidationError,
  parseTemplate,
  type TemplateIssue,
} from '../../../../packages/planner/src/index';

import { UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Template file upload trust boundary (REQ-F02-6).
 *
 * Nothing is written here and no content is ever evaluated: the file is read as text, checked
 * against the 1 MB limit before reading, then handed to `parseTemplate` (JSON path only). Every
 * rejection returns the aggregated issues; a valid file returns the parsed `Template`.
 */
export const MAX_TEMPLATE_FILE_BYTES = 1024 * 1024;

export type TemplateFileResult = { template: Template } | { issues: TemplateIssue[] };

function rootIssue(message: string): TemplateFileResult {
  return { issues: [{ path: '$', message }] };
}

export async function readTemplateFile(file: File): Promise<TemplateFileResult> {
  const text = UI_TRANSLATION_EN.onboarding.template;

  if (typeof file.size === 'number' && file.size > MAX_TEMPLATE_FILE_BYTES) {
    return rootIssue(text.uploadTooLarge);
  }

  let source: string;

  try {
    source = await file.text();
  } catch {
    return rootIssue(text.uploadUnreadable);
  }

  if (typeof source !== 'string' || source.trim() === '') {
    return rootIssue(text.uploadNotJson);
  }

  try {
    return { template: parseTemplate(source) };
  } catch (caught) {
    if (caught instanceof TemplateValidationError) {
      return { issues: [...caught.issues] };
    }

    return rootIssue(text.uploadNotJson);
  }
}
