'use client';

import { sexValues } from '@/lib/registerForm';
import { CheckboxField } from './CheckboxField';
import { ChoiceField } from './ChoiceField';
import { FormSection } from './FormSection';
import { NicknamesField } from './NicknamesField';
import { PortraitPicker } from './PortraitPicker';
import { useRegisterForm } from './registerFormContext';
import { TextField } from './TextField';

export function IdentitySection() {
  const { lists } = useRegisterForm();

  return (
    <FormSection section="identity" number="01" title="Identidade">
      <div className="grid items-start gap-6 desktop:grid-cols-[11rem_minmax(0,1fr)]">
        <PortraitPicker />
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 desktop:grid-cols-2">
            <TextField
              name="firstName"
              label="Nome"
              required
              maxLength={100}
              placeholder="Até 100 caracteres"
            />
            <TextField
              name="lastName"
              label="Sobrenome"
              maxLength={100}
              placeholder="Opcional"
            />
          </div>
          <NicknamesField />
          <div className="grid gap-4 desktop:grid-cols-3">
            <TextField name="birthDate" label="Nascimento" type="date" />
            <ChoiceField
              name="sex"
              label="Sexo"
              emptyLabel="Não informado"
              options={sexValues.map((sex) => ({ value: sex, label: sex }))}
            />
            <ChoiceField
              name="birthplaceId"
              label="Local de nascimento"
              emptyLabel="Desconhecido"
              options={lists.locations.map((location) => ({
                value: String(location.id),
                label: location.name,
              }))}
            />
          </div>
          <CheckboxField name="isAlive" label="Vivo" />
        </div>
      </div>
    </FormSection>
  );
}
