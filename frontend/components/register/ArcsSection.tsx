'use client';

import { ChipGroup } from './ChipGroup';
import { FormSection } from './FormSection';
import { useRegisterForm } from './registerFormContext';

export function ArcsSection() {
  const { lists } = useRegisterForm();

  return (
    <FormSection
      section="arcs"
      number="04"
      title="Arcos"
      hint="Onde o hunter aparece"
    >
      <ChipGroup
        name="arcIds"
        legend="Arcos em que o hunter aparece"
        hideLegend
        options={lists.arcs.map((arc) => ({
          value: String(arc.id),
          label: arc.name,
        }))}
      />
    </FormSection>
  );
}
