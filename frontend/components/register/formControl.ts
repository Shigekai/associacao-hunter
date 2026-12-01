import clsx from 'clsx';

const formControlBaseClassName =
  'w-full rounded-md border-[1.5px] border-ink bg-white pl-3.5 text-base text-ink placeholder:text-ink-subtle desktop:text-body aria-invalid:border-accent aria-invalid:ring-1 aria-invalid:ring-accent disabled:cursor-not-allowed disabled:border-on-ink-subtle disabled:bg-paper disabled:text-ink-muted';

export const formControlClassName = clsx(
  formControlBaseClassName,
  'h-12 desktop:h-11',
);

export const textAreaClassName = clsx(
  formControlBaseClassName,
  'resize-y py-2.5 pr-3.5 leading-normal',
);

export function describedBy(...ids: (string | false | null | undefined)[]) {
  const value = ids.filter(Boolean).join(' ');
  return value === '' ? undefined : value;
}
