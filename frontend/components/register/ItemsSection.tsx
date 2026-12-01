'use client';

import { FieldArray, getIn, useFormikContext } from 'formik';
import { Info } from 'lucide-react';
import { newItem, type RegisterFormValues } from '@/lib/registerForm';
import { CheckboxField } from './CheckboxField';
import { ChoiceField } from './ChoiceField';
import { FieldError } from './FieldError';
import { FormSection } from './FormSection';
import { AddButton, EmptyListNotice } from './ListControls';
import { RepeatableCard } from './RepeatableCard';
import { useRegisterForm } from './registerFormContext';
import { TextAreaField } from './TextAreaField';
import { TextField } from './TextField';

export function ItemsSection() {
  const { values, setFieldValue } = useFormikContext<RegisterFormValues>();
  const { lists, errors, submitted, clearServerError } = useRegisterForm();
  const arcOptions = lists.arcs.map((arc) => ({
    value: String(arc.id),
    label: arc.name,
  }));
  const conjurerOptions = values.abilities
    .map((ability, index) => ({ ability, index }))
    .filter(({ ability }) => ability.isNen)
    .map(({ ability, index }) => ({
      value: ability.key,
      label: ability.name.trim() || `Habilidade ${index + 1} (sem nome)`,
    }));
  const sectionError: unknown = getIn(errors, 'items');

  return (
    <FormSection section="items" number="06" title="Equipamentos">
      <FieldArray name="items">
        {({ push, remove }) => (
          <div className="flex flex-col gap-3">
            <FieldError
              id="register-items-error"
              message={
                submitted && typeof sectionError === 'string'
                  ? sectionError
                  : null
              }
            />
            {values.items.length === 0 && (
              <EmptyListNotice>Nenhum equipamento adicionado.</EmptyListNotice>
            )}
            {values.items.map((item, index) => (
              <RepeatableCard
                key={item.key}
                title={`Equipamento ${index + 1}`}
                onRemove={() => {
                  remove(index);
                  clearServerError('items');
                }}
              >
                <div className="grid items-start gap-4 desktop:grid-cols-2">
                  <TextField
                    name={`items.${index}.name`}
                    label="Nome"
                    required
                    maxLength={100}
                  />
                  <ChoiceField
                    name={`items.${index}.debutArcId`}
                    label="Arco de estreia"
                    emptyLabel="—"
                    options={arcOptions}
                  />
                </div>
                <TextAreaField
                  name={`items.${index}.description`}
                  label="Descrição"
                  required
                  maxLength={255}
                  rows={2}
                />
                <div className="grid items-end gap-4 desktop:grid-cols-2">
                  <CheckboxField
                    name={`items.${index}.isNen`}
                    label="É de Nen"
                    onCheckedChange={(checked) =>
                      void setFieldValue(`items.${index}`, {
                        ...item,
                        isNen: checked,
                        conjuredBy: checked ? item.conjuredBy : '',
                        conjuredByCleared: false,
                      })
                    }
                  />
                  <ChoiceField
                    name={`items.${index}.conjuredBy`}
                    label="Conjurado por"
                    emptyLabel="—"
                    options={conjurerOptions}
                    disabled={!item.isNen}
                    onValueChange={(conjuredBy) =>
                      void setFieldValue(`items.${index}`, {
                        ...item,
                        conjuredBy,
                        conjuredByCleared: false,
                      })
                    }
                    hint={
                      item.conjuredByCleared ? (
                        <p className="flex items-start gap-1.5 text-note leading-snug text-ink-muted">
                          <Info
                            size={14}
                            aria-hidden
                            className="mt-0.5 shrink-0"
                          />
                          A habilidade escolhida saiu da lista
                        </p>
                      ) : (
                        <span className="font-mono text-caption text-ink-muted uppercase">
                          Habilidades de Nen deste formulário
                        </span>
                      )
                    }
                  />
                </div>
              </RepeatableCard>
            ))}
            <AddButton onClick={() => push(newItem())}>
              Adicionar equipamento
            </AddButton>
          </div>
        )}
      </FieldArray>
    </FormSection>
  );
}
