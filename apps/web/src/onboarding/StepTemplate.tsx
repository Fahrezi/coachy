import type { ChangeEvent, ReactElement } from 'react';

import type { Template } from '@coach/shared';
import type { TemplateIssue } from '../../../../packages/planner/src/index';

import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { TemplatePreview } from './TemplatePreview';

const INPUT_CLASS = 'glass-input min-h-11 w-full px-3 text-base';
const LABEL_CLASS = 'text-base font-medium glass-text dark:text-[var(--glass-text)]';

export interface StepTemplateProps {
  readonly template: Template | null;
  readonly templateSource: 'builtin' | 'upload' | null;
  readonly issues: readonly TemplateIssue[];
  readonly loadFailed: boolean;
  readonly disabled?: boolean;
  readonly onSelectBuiltin: () => void;
  readonly onUploadFile: (file: File) => void;
}

/** Wizard step 5: built-in pick or upload, preview and every validation issue. */
export function StepTemplate({
  template,
  templateSource,
  issues,
  loadFailed,
  disabled = false,
  onSelectBuiltin,
  onUploadFile,
}: StepTemplateProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.template;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold glass-text dark:text-[var(--glass-text)]">
        {text.heading}
      </h2>
      <p className="text-base glass-muted dark:text-[var(--glass-text-muted)]">{text.intro}</p>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-template-builtin" className={LABEL_CLASS}>
          {text.builtinLabel}
        </label>
        <select
          id="onboarding-template-builtin"
          disabled={disabled}
          value={templateSource === 'builtin' ? 'builtin' : ''}
          onChange={(event) => {
            if (event.target.value === 'builtin') {
              onSelectBuiltin();
            }
          }}
          className={INPUT_CLASS}
        >
          <option value="">{text.builtinPlaceholder}</option>
          <option value="builtin">{text.builtinOption}</option>
        </select>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-template-upload" className={LABEL_CLASS}>
          {text.uploadLabel}
        </label>
        <input
          id="onboarding-template-upload"
          type="file"
          accept="application/json,.json"
          disabled={disabled}
          aria-describedby="onboarding-template-upload-hint"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];

            if (file !== undefined) {
              onUploadFile(file);
            }
          }}
          className="glass-input min-h-11 w-full text-base"
        />
        <p
          id="onboarding-template-upload-hint"
          className="text-sm glass-muted dark:text-[var(--glass-text-muted)]"
        >
          {text.uploadHint}
        </p>
      </div>

      {loadFailed ? (
        <p role="alert" className="text-base text-amber-800 dark:text-amber-300">
          {text.builtinFailed}
        </p>
      ) : null}

      {issues.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-semibold text-amber-800 dark:text-amber-300">
            {text.issuesHeading}
          </h3>
          <ul
            role="alert"
            className="flex list-disc flex-col gap-1 pl-5 text-base text-amber-800 dark:text-amber-300"
          >
            {issues.map((issue, index) => (
              <li key={`${issue.path}:${index}`}>
                {formatUiText(text.issueLine, { path: issue.path, message: issue.message })}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {template !== null ? (
        <>
          <p role="status" className="text-base glass-text dark:text-[var(--glass-text)]">
            {formatUiText(text.selected, { name: template.name })}
          </p>
          <TemplatePreview template={template} />
        </>
      ) : (
        <p className="text-base glass-muted dark:text-[var(--glass-text-muted)]">
          {text.noTemplate}
        </p>
      )}
    </section>
  );
}
