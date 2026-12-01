'use client';

import clsx from 'clsx';
import { UserPlus } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { ButtonLink } from '@/components/Button';

const registerPaths = ['/login', '/register'];

type RegisterLinkViewProps = {
  current: boolean;
};

export function RegisterLinkView({ current }: RegisterLinkViewProps) {
  return (
    <ButtonLink
      href="/register"
      variant={current ? 'inverse' : 'outline'}
      size="compact"
      aria-current={current ? 'page' : undefined}
      className={clsx(
        'ml-auto px-3 desktop:h-10 desktop:px-3.5',
        current &&
          'gap-2 border-[1.5px] border-ink bg-ink font-mono text-label font-semibold tracking-caps shadow-[inset_0_-3px_0] shadow-accent',
      )}
    >
      <UserPlus size={16} aria-hidden />
      Cadastrar
    </ButtonLink>
  );
}

export function RegisterLink() {
  return <RegisterLinkView current={registerPaths.includes(usePathname())} />;
}
