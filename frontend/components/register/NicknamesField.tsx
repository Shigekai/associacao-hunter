'use client';

import { FieldArray, useFormikContext } from 'formik';
import type { RegisterFormValues } from '@/lib/registerForm';
import { newNickname } from '@/lib/registerForm';
import { FieldError } from './FieldError';
import { FieldLabel } from './FieldLabel';
import { describedBy, formControlClassName } from './formControl';
import { AddButton, RemoveRowButton } from './ListControls';
import { useRegisterField, useRegisterForm } from './registerFormContext';
import clsx from 'clsx';

const labelId = 'register-nicknames-label';

function NicknameRow({
  index,
  onRemove,
}: {
  index: number;
  onRemove: () => void;
}) {
  const { field, error, id, errorId } = useRegisterField<string>(
    `nicknames.${index}.name`,
  );
  const position = index + 1;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-[minmax(0,1fr)_2.75rem] items-center gap-2">
        <input
          {...field}
          id={id}
          type="text"
          maxLength={100}
          required
          aria-label={`Apelido ${position}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(error && errorId)}
          className={clsx(formControlClassName, 'pr-3.5')}
        />
        <RemoveRowButton
          label={`Remover apelido ${position}`}
          onClick={onRemove}
        />
      </div>
      <FieldError id={errorId} message={error} />
    </div>
  );
}

export function NicknamesField() {
  const { values } = useFormikContext<RegisterFormValues>();
  const { clearServerError } = useRegisterForm();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <FieldLabel id={labelId}>Apelidos</FieldLabel>
        <span className="font-mono text-caption text-ink-muted uppercase">
          Até 100 caracteres cada
        </span>
      </div>
      <FieldArray name="nicknames">
        {({ push, remove }) => (
          <>
            {values.nicknames.map((nickname, index) => (
              <NicknameRow
                key={nickname.key}
                index={index}
                onRemove={() => {
                  remove(index);
                  clearServerError('nicknames');
                }}
              />
            ))}
            <AddButton
              describedBy={labelId}
              onClick={() => push(newNickname())}
            >
              Adicionar apelido
            </AddButton>
          </>
        )}
      </FieldArray>
    </div>
  );
}
