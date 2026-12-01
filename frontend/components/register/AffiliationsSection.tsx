'use client';

import { FieldArray, getIn, useFormikContext } from 'formik';
import { newAffiliation, type RegisterFormValues } from '@/lib/registerForm';
import { ChoiceField } from './ChoiceField';
import { FieldError } from './FieldError';
import { FormSection } from './FormSection';
import { AddButton, EmptyListNotice } from './ListControls';
import { RepeatableCard } from './RepeatableCard';
import { useRegisterForm } from './registerFormContext';
import { TextField } from './TextField';

export function AffiliationsSection() {
  const { values } = useFormikContext<RegisterFormValues>();
  const { lists, errors, submitted, clearServerError } = useRegisterForm();
  const sectionError: unknown = getIn(errors, 'affiliations');
  const affiliationOptions = lists.affiliations.map((affiliation) => ({
    value: String(affiliation.id),
    label: affiliation.name,
  }));
  const arcOptions = lists.arcs.map((arc) => ({
    value: String(arc.id),
    label: arc.name,
  }));

  return (
    <FormSection
      section="affiliations"
      number="03"
      title="Filiações"
      hint="Cada afiliação uma vez"
    >
      <FieldArray name="affiliations">
        {({ push, remove }) => (
          <div className="flex flex-col gap-3">
            <FieldError
              id="register-affiliations-error"
              message={
                submitted && typeof sectionError === 'string'
                  ? sectionError
                  : null
              }
            />
            {values.affiliations.length === 0 && (
              <EmptyListNotice>Nenhuma filiação adicionada.</EmptyListNotice>
            )}
            {values.affiliations.map((affiliation, index) => (
              <RepeatableCard
                key={affiliation.key}
                title={`Filiação ${index + 1}`}
                onRemove={() => {
                  remove(index);
                  clearServerError('affiliations');
                }}
              >
                <div className="grid items-start gap-4 desktop:grid-cols-4">
                  <ChoiceField
                    name={`affiliations.${index}.affiliationId`}
                    label="Afiliação"
                    required
                    emptyLabel="Escolha a afiliação"
                    options={affiliationOptions}
                  />
                  <TextField
                    name={`affiliations.${index}.role`}
                    label="Cargo"
                    required
                    maxLength={50}
                    placeholder="Ex.: Hunter"
                  />
                  <ChoiceField
                    name={`affiliations.${index}.joinedArcId`}
                    label="Arco de entrada"
                    required
                    emptyLabel="Escolha o arco"
                    options={arcOptions}
                  />
                  <ChoiceField
                    name={`affiliations.${index}.leftArcId`}
                    label="Arco de saída"
                    emptyLabel="—"
                    options={arcOptions}
                  />
                </div>
              </RepeatableCard>
            ))}
            <AddButton onClick={() => push(newAffiliation())}>
              Adicionar filiação
            </AddButton>
          </div>
        )}
      </FieldArray>
    </FormSection>
  );
}
