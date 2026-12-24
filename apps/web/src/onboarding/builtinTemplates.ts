import type { Template } from '@coach/shared';

import {
  TemplateValidationError,
  parseTemplate,
  type TemplateIssue,
} from '../../../../packages/planner/src/index';

import builtinSource from './marathon-2day-v1.json?raw';

/**
 * The built-in template loader (REQ-F02-6, DR-110 B).
 *
 * `templates/marathon-2day-v1.json` sits outside the Vite root, so the recorded fallback is used:
 * a **byte-identical copy** at `apps/web/src/onboarding/marathon-2day-v1.json` imported once as
 * raw text and validated through `parseTemplate`, exactly like an uploaded file. No template is
 * stored.
 */
export class BuiltinTemplateError extends Error {
  readonly issues: readonly TemplateIssue[];

  constructor(message: string, issues: readonly TemplateIssue[]) {
    super(message);
    this.name = 'BuiltinTemplateError';
    this.issues = issues;
  }
}

/** Load and validate the built-in template; throws a typed error when validation fails. */
export function loadBuiltinTemplate(): Template {
  try {
    return parseTemplate(builtinSource);
  } catch (caught) {
    if (caught instanceof TemplateValidationError) {
      throw new BuiltinTemplateError('The built-in template failed validation', caught.issues);
    }

    throw new BuiltinTemplateError('The built-in template could not be loaded', []);
  }
}
