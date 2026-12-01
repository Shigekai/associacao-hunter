import clsx from 'clsx';
import type { ReactNode } from 'react';

export const fieldLabelClassName =
  'font-mono text-label font-medium tracking-caps text-ink-muted uppercase';

type FieldLabelProps = {
  htmlFor?: string;
  id?: string;
  required?: boolean;
  complement?: string;
  className?: string;
  children: ReactNode;
};

export function FieldLabel({
  htmlFor,
  id,
  required = false,
  complement,
  className,
  children,
}: FieldLabelProps) {
  const content = (
    <>
      {children}
      {required && (
        <span aria-hidden="true" className="text-accent">
          {' '}
          *
        </span>
      )}
      {complement && (
        <>
          {' · '}
          <span className="tracking-[0.04em]">{complement}</span>
        </>
      )}
    </>
  );
  if (htmlFor) {
    return (
      <label
        htmlFor={htmlFor}
        id={id}
        className={clsx(fieldLabelClassName, className)}
      >
        {content}
      </label>
    );
  }
  return (
    <span id={id} className={clsx(fieldLabelClassName, className)}>
      {content}
    </span>
  );
}
