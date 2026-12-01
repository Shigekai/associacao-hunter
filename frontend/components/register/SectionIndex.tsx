import { Check } from 'lucide-react';
import {
  registerSections,
  sectionElementId,
  type RegisterSectionId,
} from '@/lib/registerFormErrors';

type SectionIndexProps = {
  errorCounts: Partial<Record<RegisterSectionId, number>> | null;
  completed: Partial<Record<RegisterSectionId, boolean>>;
};

export function SectionIndex({ errorCounts, completed }: SectionIndexProps) {
  return (
    <nav
      aria-label="Seções do cadastro"
      className="sticky top-6 hidden flex-col gap-0.5 rounded-xl border border-line bg-white p-3.5 desktop:flex"
    >
      <span className="px-2 pb-2 font-mono text-label-sm font-medium tracking-caps-md text-ink-muted uppercase">
        Seções
      </span>
      {registerSections.map((section) => {
        const errors = errorCounts?.[section.id] ?? 0;
        return (
          <a
            key={section.id}
            href={`#${sectionElementId(section.id)}`}
            className="flex min-h-10 items-center gap-2.5 rounded-md px-2 text-body-sm font-semibold text-ink hover:bg-paper"
          >
            <span className="w-5 font-mono text-label-sm font-medium text-ink-muted">
              {section.number}
            </span>
            <span className="flex-1">{section.title}</span>
            {errors > 0 && (
              <>
                <span
                  aria-hidden="true"
                  className="flex h-5.5 min-w-5.5 items-center justify-center rounded-full bg-accent px-1.5 text-data font-bold text-white"
                >
                  {errors}
                </span>
                <span className="sr-only">
                  {errors === 1 ? '1 erro' : `${errors} erros`}
                </span>
              </>
            )}
            {errors === 0 && completed[section.id] && (
              <Check
                size={16}
                strokeWidth={2.5}
                role="img"
                aria-label="preenchida"
              />
            )}
          </a>
        );
      })}
    </nav>
  );
}
