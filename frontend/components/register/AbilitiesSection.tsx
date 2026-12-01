'use client';

import { FieldArray, getIn, useFormikContext } from 'formik';
import {
  hatsuTypes,
  newAbility,
  releaseConjuredItems,
  type RegisterFormValues,
} from '@/lib/registerForm';
import { CheckboxField } from './CheckboxField';
import { ChipGroup } from './ChipGroup';
import { ChoiceField } from './ChoiceField';
import { ConditionsField } from './ConditionsField';
import { FieldError } from './FieldError';
import { FormSection } from './FormSection';
import { AddButton, EmptyListNotice } from './ListControls';
import { RepeatableCard } from './RepeatableCard';
import { useRegisterForm } from './registerFormContext';
import { TextAreaField } from './TextAreaField';
import { TextField } from './TextField';

export function AbilitiesSection() {
  const { values, setValues, setFormikState, validateForm } =
    useFormikContext<RegisterFormValues>();
  const { lists, errors, submitted, clearServerError } = useRegisterForm();
  const arcOptions = lists.arcs.map((arc) => ({
    value: String(arc.id),
    label: arc.name,
  }));
  const categoryOptions = lists.nenCategories.map((category) => ({
    value: String(category.id),
    label: category.name,
  }));
  const sectionError: unknown = getIn(errors, 'abilities');

  function removeAbility(index: number) {
    const nextValues = {
      ...values,
      abilities: values.abilities.filter((_, current) => current !== index),
      items: releaseConjuredItems(values.items, values.abilities[index].key),
    };
    setFormikState((state) => ({
      ...state,
      values: nextValues,
      touched: {
        ...state.touched,
        abilities: Array.isArray(state.touched.abilities)
          ? state.touched.abilities.filter((_, current) => current !== index)
          : state.touched.abilities,
      },
    }));
    clearServerError('abilities');
    void validateForm(nextValues);
  }

  function setNen(index: number, isNen: boolean) {
    const ability = values.abilities[index];
    void setValues({
      ...values,
      abilities: values.abilities.map((current, position) =>
        position === index ? { ...current, isNen } : current,
      ),
      items: isNen
        ? values.items
        : releaseConjuredItems(values.items, ability.key),
    });
  }

  return (
    <FormSection
      section="abilities"
      number="05"
      title="Habilidades"
      hint="Nome único na base"
    >
      <FieldArray name="abilities">
        {({ push }) => (
          <div className="flex flex-col gap-3">
            <FieldError
              id="register-abilities-error"
              message={
                submitted && typeof sectionError === 'string'
                  ? sectionError
                  : null
              }
            />
            {values.abilities.length === 0 && (
              <EmptyListNotice>Nenhuma habilidade adicionada.</EmptyListNotice>
            )}
            {values.abilities.map((ability, index) => (
              <RepeatableCard
                key={ability.key}
                title={`Habilidade ${index + 1}`}
                onRemove={() => removeAbility(index)}
              >
                <div className="grid items-start gap-4 desktop:grid-cols-2">
                  <TextField
                    name={`abilities.${index}.name`}
                    label="Nome"
                    required
                    maxLength={100}
                  />
                  <ChoiceField
                    name={`abilities.${index}.debutArcId`}
                    label="Arco de estreia"
                    emptyLabel="—"
                    options={arcOptions}
                  />
                </div>
                <TextAreaField
                  name={`abilities.${index}.description`}
                  label="Descrição"
                  required
                  maxLength={255}
                  rows={3}
                />
                <CheckboxField
                  name={`abilities.${index}.isNen`}
                  label="É de Nen"
                  onCheckedChange={(checked) => setNen(index, checked)}
                />
                {ability.isNen && (
                  <div className="flex flex-col gap-4 rounded-lg border border-line-subtle bg-panel px-3 pt-3 pb-3.5 desktop:px-4 desktop:pt-3.5 desktop:pb-4">
                    <div className="grid items-start gap-4 desktop:grid-cols-2">
                      <ChoiceField
                        name={`abilities.${index}.hatsuType`}
                        label="Tipo de hatsu"
                        emptyLabel="—"
                        options={hatsuTypes.map((type) => ({
                          value: type,
                          label: type,
                        }))}
                      />
                      <TextField
                        name={`abilities.${index}.auraCost`}
                        label="Custo de aura"
                        complement="1 a 5"
                        required
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={5}
                        step={1}
                      />
                    </div>
                    <ChipGroup
                      name={`abilities.${index}.categoryIds`}
                      legend="Categorias"
                      complement="até 6"
                      options={categoryOptions}
                    />
                    <ConditionsField abilityIndex={index} />
                  </div>
                )}
              </RepeatableCard>
            ))}
            <AddButton onClick={() => push(newAbility())}>
              Adicionar habilidade
            </AddButton>
          </div>
        )}
      </FieldArray>
    </FormSection>
  );
}
