'use client';

import { useRegisterField } from './registerFormContext';

type CheckboxFieldProps = {
  name: string;
  label: string;
  onCheckedChange?: (checked: boolean) => void;
};

export function CheckboxField({
  name,
  label,
  onCheckedChange,
}: CheckboxFieldProps) {
  const { field, setValue, id } = useRegisterField<boolean>(name);

  return (
    <label
      htmlFor={id}
      className="flex min-h-11 cursor-pointer items-center gap-2.5 self-start text-body font-semibold"
    >
      <input
        id={id}
        name={field.name}
        type="checkbox"
        checked={field.value}
        onBlur={field.onBlur}
        onChange={(event) => {
          if (onCheckedChange) {
            onCheckedChange(event.target.checked);
          } else {
            void setValue(event.target.checked);
          }
        }}
        className="size-4.5 accent-ink"
      />
      {label}
    </label>
  );
}
