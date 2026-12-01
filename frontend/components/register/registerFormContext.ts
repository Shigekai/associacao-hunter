'use client';

import { getIn, useField } from 'formik';
import { createContext, use, type ChangeEvent } from 'react';
import type { Affiliation, Arc, Location, NenCategory } from '@/lib/api';
import { fieldId, type RegisterFormErrors } from '@/lib/registerFormErrors';

export type RegisterLists = {
  locations: Location[];
  affiliations: Affiliation[];
  arcs: Arc[];
  nenCategories: NenCategory[];
};

type RegisterFormContextValue = {
  lists: RegisterLists;
  errors: RegisterFormErrors;
  submitted: boolean;
  clearServerError: (path: string) => void;
};

export const RegisterFormContext =
  createContext<RegisterFormContextValue | null>(null);

export function useRegisterForm() {
  const context = use(RegisterFormContext);
  if (!context) {
    throw new Error('useRegisterForm must be used inside RegisterForm');
  }
  return context;
}

export function useFieldError(name: string, touched: boolean) {
  const { errors, submitted } = useRegisterForm();
  const error: unknown = getIn(errors, name);
  return typeof error === 'string' && (touched || submitted) ? error : null;
}

export function useRegisterField<Value>(name: string) {
  const [field, meta, helpers] = useField<Value>(name);
  const { clearServerError } = useRegisterForm();
  const error = useFieldError(name, meta.touched);
  const id = fieldId(name);

  function onChange(event: ChangeEvent<HTMLElement>) {
    field.onChange(event);
    clearServerError(name);
  }

  async function setValue(value: Value) {
    clearServerError(name);
    await helpers.setValue(value);
  }

  return {
    field: { ...field, onChange },
    setValue,
    setTouched: helpers.setTouched,
    error,
    id,
    errorId: `${id}-error`,
  };
}
