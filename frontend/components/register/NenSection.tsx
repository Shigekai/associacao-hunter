'use client';

import clsx from 'clsx';
import { getIn, useFormikContext } from 'formik';
import {
  affinityTypes,
  type AffinityType,
  type RegisterFormValues,
} from '@/lib/registerForm';
import { FieldError } from './FieldError';
import { FormSection } from './FormSection';
import { useRegisterForm } from './registerFormContext';

const hintId = 'register-nen-hint';

const roleLabelClassName =
  'relative flex min-h-10 flex-1 cursor-pointer items-center justify-center text-note font-semibold has-checked:bg-ink has-checked:text-white has-disabled:cursor-not-allowed has-disabled:opacity-45 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-ink-subtle';

export function NenSection() {
  const { values, setFieldValue } = useFormikContext<RegisterFormValues>();
  const { lists, errors, submitted, clearServerError } = useRegisterForm();
  const affinities = values.nenAffinities;
  const principalIndex = affinities.findIndex(
    (affinity) => affinity.affinityType === 'Principal',
  );
  const sectionError: unknown = getIn(errors, 'nenAffinities');
  const roleError = affinities
    .map((_, index): unknown =>
      getIn(errors, `nenAffinities.${index}.affinityType`),
    )
    .find((error) => typeof error === 'string');
  const error = submitted
    ? typeof sectionError === 'string'
      ? sectionError
      : ((roleError as string | undefined) ?? null)
    : null;

  function setAffinity(index: number, affinityType: '' | AffinityType) {
    clearServerError(`nenAffinities.${index}.affinityType`);
    void setFieldValue(`nenAffinities.${index}.affinityType`, affinityType);
  }

  return (
    <FormSection
      section="nen"
      number="02"
      title="Nen"
      hint="Até 6 · no máximo uma Principal"
      hintId={hintId}
    >
      <div className="flex flex-col gap-1">
        <FieldError id="register-nen-error" message={error} />
        {lists.nenCategories.map((category, index) => {
          const affinity = affinities[index]?.affinityType ?? '';
          const checked = affinity !== '';
          const principalTaken =
            principalIndex !== -1 && principalIndex !== index;
          return (
            <div
              key={category.id}
              className="grid items-center gap-x-6 gap-y-2 border-t border-line-faint py-2 desktop:grid-cols-[13.75rem_17.5rem]"
            >
              <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-body font-semibold">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) =>
                    setAffinity(index, event.target.checked ? 'Secundária' : '')
                  }
                  className="size-4.5 accent-ink"
                />
                {category.name}
              </label>
              <fieldset
                aria-describedby={hintId}
                disabled={!checked}
                className={clsx(
                  'flex overflow-hidden rounded-md border-[1.5px]',
                  checked ? 'border-ink' : 'border-on-ink-subtle opacity-45',
                )}
              >
                <legend className="sr-only">Papel de {category.name}</legend>
                {affinityTypes.map((type, typeIndex) => (
                  <label
                    key={type}
                    className={clsx(
                      roleLabelClassName,
                      typeIndex > 0 &&
                        (checked
                          ? 'border-l-[1.5px] border-ink'
                          : 'border-l-[1.5px] border-on-ink-subtle'),
                    )}
                  >
                    <input
                      type="radio"
                      name={`nenAffinities.${index}.affinityType`}
                      value={type}
                      checked={affinity === type}
                      disabled={
                        !checked || (type === 'Principal' && principalTaken)
                      }
                      onChange={() => setAffinity(index, type)}
                      className="sr-only"
                    />
                    {type}
                  </label>
                ))}
              </fieldset>
            </div>
          );
        })}
      </div>
    </FormSection>
  );
}
