'use client';

import clsx from 'clsx';
import type { InputHTMLAttributes } from 'react';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy, formControlClassName } from './formControl';
import { useRegisterField } from './registerFormContext';

type TextFieldProps = {
  name: string;
  label: string;
  required?: boolean;
  complement?: string;
} & Pick<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'maxLength' | 'placeholder' | 'inputMode' | 'min' | 'max' | 'step'
>;

export function TextField({
  name,
  label,
  required = false,
  complement,
  type = 'text',
  ...inputProps
}: TextFieldProps) {
  const { field, error, id, errorId } = useRegisterField<string>(name);

  return (
    <div className="flex flex-col gap-1.5">
      <FieldLabel htmlFor={id} required={required} complement={complement}>
        {label}
      </FieldLabel>
      <input
        {...field}
        {...inputProps}
        id={id}
        type={type}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(error && errorId)}
        className={clsx(formControlClassName, 'pr-3.5')}
      />
      <FieldError id={errorId} message={error} />
    </div>
  );
}
