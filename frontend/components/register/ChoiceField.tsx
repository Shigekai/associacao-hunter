'use client';

import clsx from 'clsx';
import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy, formControlClassName } from './formControl';
import { useRegisterField, useRegisterForm } from './registerFormContext';

export type ChoiceOption = { value: string; label: string };

type ChoiceFieldProps = {
  name: string;
  label: string;
  emptyLabel: string;
  options: ChoiceOption[];
  required?: boolean;
  disabled?: boolean;
  hideLabel?: boolean;
  hint?: ReactNode;
  onValueChange?: (value: string) => void;
};

export function ChoiceField({
  name,
  label,
  emptyLabel,
  options,
  required = false,
  disabled = false,
  hideLabel = false,
  hint,
  onValueChange,
}: ChoiceFieldProps) {
  const { field, error, id, errorId } = useRegisterField<string>(name);
  const { clearServerError } = useRegisterForm();
  const hintId = `${id}-hint`;

  return (
    <div className="flex flex-col gap-1.5">
      {!hideLabel && (
        <FieldLabel htmlFor={id} required={required}>
          {label}
        </FieldLabel>
      )}
      <div className="relative">
        <select
          {...field}
          onChange={(event) => {
            if (onValueChange) {
              clearServerError(name);
              onValueChange(event.target.value);
            } else {
              field.onChange(event);
            }
          }}
          id={id}
          required={required}
          disabled={disabled}
          aria-label={hideLabel ? label : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(
            hint !== undefined && hintId,
            error && errorId,
          )}
          className={clsx(
            formControlClassName,
            'cursor-pointer appearance-none pr-10',
          )}
        >
          <option value="">{emptyLabel}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          size={18}
          aria-hidden
          className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2"
        />
      </div>
      {hint !== undefined && <div id={hintId}>{hint}</div>}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
