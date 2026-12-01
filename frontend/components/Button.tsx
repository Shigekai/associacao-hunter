import clsx from 'clsx';
import Link from 'next/link';
import type { ComponentProps } from 'react';

type ButtonStyle = {
  variant:
    | 'primary'
    | 'light'
    | 'secondary'
    | 'outline'
    | 'inverse'
    | 'dashed'
    | 'ghost';
  size?: 'md' | 'sm' | 'compact' | 'xs' | 'icon';
  className?: string;
};

export function buttonClassName({
  variant,
  size = 'md',
  className,
}: ButtonStyle) {
  return clsx(
    'flex cursor-pointer items-center justify-center uppercase',
    size === 'md' && 'h-13 rounded-md desktop:h-12',
    size === 'sm' && 'h-12 rounded-[10px] desktop:h-11',
    size === 'compact' && 'h-11 rounded-md px-3.5',
    size === 'xs' && 'h-9 rounded-md px-2.5',
    size === 'icon' && 'size-11 shrink-0 rounded-lg',
    variant === 'primary' &&
      'gap-2.5 border-[1.5px] border-ink bg-white text-body font-extrabold tracking-caps-xs text-ink font-stretch-112% hover:bg-ink hover:text-white disabled:cursor-not-allowed disabled:border-ink-muted disabled:bg-ink-muted disabled:text-field',
    variant === 'light' &&
      'gap-2.5 border-[1.5px] border-white bg-white text-body font-extrabold tracking-caps-xs text-ink font-stretch-112% hover:bg-field focus-visible:outline-accent-on-ink disabled:cursor-not-allowed disabled:border-ink-muted disabled:bg-ink-muted disabled:text-field',
    variant === 'secondary' &&
      'gap-2 border-[1.5px] border-ink bg-transparent font-mono text-label font-semibold tracking-caps text-ink hover:bg-white',
    variant === 'outline' &&
      'gap-2 border-[1.5px] border-ink bg-white font-mono text-label font-semibold tracking-caps text-ink hover:bg-ink hover:text-white',
    variant === 'inverse' && 'text-white hover:bg-ink-hover',
    variant === 'ghost' &&
      'gap-1.5 bg-transparent font-mono text-label-sm font-semibold tracking-caps-sm text-ink-muted hover:bg-paper hover:text-ink',
    variant === 'dashed' &&
      'gap-2 border-[1.5px] border-dashed border-on-ink-subtle bg-transparent font-mono text-label font-semibold tracking-caps text-ink hover:bg-paper',
    className,
  );
}

type ButtonProps = ComponentProps<'button'> & ButtonStyle;

export function Button({ variant, size, className, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      className={buttonClassName({ variant, size, className })}
    />
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & ButtonStyle;

export function ButtonLink({
  variant,
  size,
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={buttonClassName({ variant, size, className })}
    />
  );
}
