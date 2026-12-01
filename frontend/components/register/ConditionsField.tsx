'use client';

import clsx from 'clsx';
import { FieldArray, useFormikContext } from 'formik';
import {
  conditionTypes,
  newCondition,
  type RegisterFormValues,
} from '@/lib/registerForm';
import { ChoiceField } from './ChoiceField';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy, formControlClassName } from './formControl';
import { AddButton, RemoveRowButton } from './ListControls';
import { useRegisterField, useRegisterForm } from './registerFormContext';

function ConditionRow({
  name,
  position,
  onRemove,
}: {
  name: string;
  position: number;
  onRemove: () => void;
}) {
  const { field, error, id, errorId } = useRegisterField<string>(
    `${name}.description`,
  );

  return (
    <div
      role="group"
      aria-label={`Condição ${position}`}
      className="grid grid-cols-[minmax(0,1fr)_2.75rem] items-start gap-2 desktop:grid-cols-[minmax(0,1fr)_10.625rem_2.75rem]"
    >
      <div className="col-span-full flex flex-col gap-1.5 desktop:col-span-1">
        <input
          {...field}
          id={id}
          type="text"
          maxLength={255}
          required
          aria-label={`Descrição da condição ${position}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(error && errorId)}
          className={clsx(formControlClassName, 'pr-3.5')}
        />
        <FieldError id={errorId} message={error} />
      </div>
      <ChoiceField
        name={`${name}.type`}
        label={`Tipo da condição ${position}`}
        hideLabel
        required
        emptyLabel="Tipo"
        options={conditionTypes.map((type) => ({ value: type, label: type }))}
      />
      <RemoveRowButton
        label={`Remover condição ${position}`}
        onClick={onRemove}
      />
    </div>
  );
}

export function ConditionsField({ abilityIndex }: { abilityIndex: number }) {
  const { values } = useFormikContext<RegisterFormValues>();
  const { clearServerError } = useRegisterForm();
  const name = `abilities.${abilityIndex}.conditions`;
  const conditions = values.abilities[abilityIndex].conditions;

  return (
    <div className="flex flex-col gap-2">
      <FieldLabel>Condições</FieldLabel>
      <FieldArray name={name}>
        {({ push, remove }) => (
          <>
            {conditions.map((condition, index) => (
              <ConditionRow
                key={condition.key}
                name={`${name}.${index}`}
                position={index + 1}
                onRemove={() => {
                  remove(index);
                  clearServerError(name);
                }}
              />
            ))}
            <AddButton onClick={() => push(newCondition())}>
              Adicionar condição
            </AddButton>
          </>
        )}
      </FieldArray>
    </div>
  );
}
