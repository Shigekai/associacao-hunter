'use client';

import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy, textAreaClassName } from './formControl';
import { useRegisterField } from './registerFormContext';

type TextAreaFieldProps = {
  name: string;
  label: string;
  maxLength: number;
  rows: number;
  required?: boolean;
};

export function TextAreaField({
  name,
  label,
  maxLength,
  rows,
  required = false,
}: TextAreaFieldProps) {
  const { field, error, id, errorId } = useRegisterField<string>(name);
  const counterId = `${id}-counter`;

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id} required={required}>
        {label}
      </FieldLabel>
      <textarea
        {...field}
        id={id}
        rows={rows}
        maxLength={maxLength}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(counterId, error && errorId)}
        className={textAreaClassName}
      />
      <span
        id={counterId}
        className="self-end font-mono text-label-sm text-ink-muted"
      >
        {field.value.length} / {maxLength}
      </span>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
