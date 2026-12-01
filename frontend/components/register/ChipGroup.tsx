'use client';

import { useField } from 'formik';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy } from './formControl';
import { useFieldError, useRegisterForm } from './registerFormContext';
import { fieldId } from '@/lib/registerFormErrors';

type ChipGroupProps = {
  name: string;
  legend: string;
  complement?: string;
  hideLegend?: boolean;
  options: { value: string; label: string }[];
};

export function ChipGroup({
  name,
  legend,
  complement,
  hideLegend = false,
  options,
}: ChipGroupProps) {
  const [field, meta, helpers] = useField<string[]>(name);
  const { clearServerError } = useRegisterForm();
  const error = useFieldError(name, Boolean(meta.touched));
  const id = fieldId(name);
  const errorId = `${id}-error`;

  function toggle(value: string, checked: boolean) {
    clearServerError(name);
    void helpers.setValue(
      checked
        ? [...field.value, value]
        : field.value.filter((current) => current !== value),
    );
  }

  return (
    <fieldset
      id={id}
      aria-describedby={describedBy(error && errorId)}
      className="flex min-w-0 flex-col gap-2"
    >
      <legend className={hideLegend ? 'sr-only' : 'mb-2'}>
        <FieldLabel complement={complement}>{legend}</FieldLabel>
      </legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option.value}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-[1.5px] border-line bg-white px-3 text-note font-semibold text-ink-muted has-checked:border-ink has-checked:bg-field has-checked:text-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink-subtle desktop:min-h-9"
          >
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={field.value.includes(option.value)}
              onChange={(event) => toggle(option.value, event.target.checked)}
              onBlur={() => void helpers.setTouched(true)}
              className="size-4 accent-ink focus-visible:outline-none"
            />
            {option.label}
          </label>
        ))}
      </div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  );
}
