import type { ChangeEvent, ReactElement } from 'react';

import type { Template } from '@coach/shared';
import type { TemplateIssue } from '../../../../packages/planner/src/index';

import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { NativeSelect } from '../components/ui/native-select';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { TemplatePreview } from './TemplatePreview';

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
    <section className="flex flex-col gap-[var(--form-section-gap)]">
      <div className="flex flex-col gap-2">
        <h2 className="text-[length:var(--font-size-heading)] font-extrabold leading-tight tracking-[var(--tracking-display)] text-[var(--foreground)]">
          {text.heading}
        </h2>
        <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
          {text.intro}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-template-builtin">{text.builtinLabel}</Label>
        <NativeSelect
          id="onboarding-template-builtin"
          disabled={disabled}
          value={templateSource === 'builtin' ? 'builtin' : ''}
          onChange={(event) => {
            if (event.target.value === 'builtin') {
              onSelectBuiltin();
            }
          }}
          className="active:opacity-90"
        >
          <option value="">{text.builtinPlaceholder}</option>
          <option value="builtin">{text.builtinOption}</option>
        </NativeSelect>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-template-upload">{text.uploadLabel}</Label>
        <Input
          id="onboarding-template-upload"
          type="file"
          accept="application/json,.json"
          disabled={disabled}
          aria-describedby="onboarding-template-upload-hint"
          className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
          onChange={(event: ChangeEvent<HTMLInputElement>) => {
            const file = event.target.files?.[0];

            if (file !== undefined) {
              onUploadFile(file);
            }
          }}
        />
        <p id="onboarding-template-upload-hint" className="text-sm text-[var(--muted-foreground)]">
          {text.uploadHint}
        </p>
      </div>

      {loadFailed ? (
        <p role="alert" className="text-base text-[var(--danger)]">
          {text.builtinFailed}
        </p>
      ) : null}

      {issues.length > 0 ? (
        <section className="flex flex-col gap-2">
          <h3 className="text-base font-semibold text-[var(--danger)]">{text.issuesHeading}</h3>
          <ul
            role="alert"
            className="flex list-disc flex-col gap-1 pl-5 text-base text-[var(--danger)]"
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
          <p role="status" className="text-base text-[var(--foreground)]">
            {formatUiText(text.selected, { name: template.name })}
          </p>
          <TemplatePreview template={template} />
        </>
      ) : (
        <p className="text-base text-[var(--muted-foreground)]">{text.noTemplate}</p>
      )}
    </section>
  );
}
