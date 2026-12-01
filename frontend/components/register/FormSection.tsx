import type { ReactNode } from 'react';
import {
  sectionElementId,
  type RegisterSectionId,
} from '@/lib/registerFormErrors';

type FormSectionProps = {
  section: RegisterSectionId;
  number: string;
  title: string;
  hint?: string;
  hintId?: string;
  children: ReactNode;
};

export function FormSection({
  section,
  number,
  title,
  hint,
  hintId,
  children,
}: FormSectionProps) {
  const id = sectionElementId(section);
  const headingId = `${id}-heading`;

  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className="scroll-mt-6 rounded-xl border border-line bg-white"
    >
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-b border-line-subtle px-4 py-3.5 desktop:px-6 desktop:py-4">
        <span className="font-mono text-label font-semibold text-ink-muted">
          {number}
        </span>
        <h2
          id={headingId}
          className="text-name-sm font-extrabold font-stretch-112%"
        >
          {title}
        </h2>
        {hint && (
          <span
            id={hintId}
            className="ml-auto font-mono text-caption text-ink-muted uppercase"
          >
            {hint}
          </span>
        )}
      </div>
      <div className="p-4 desktop:p-6">{children}</div>
    </section>
  );
}
