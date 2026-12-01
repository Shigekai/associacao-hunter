import { ChevronLeft } from 'lucide-react';
import { ButtonLink } from '@/components/Button';
import { SignOutButton } from './SignOutButton';

export function RegisterHeading() {
  return (
    <div className="grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-start gap-x-3.5 gap-y-3">
      <ButtonLink
        href="/search"
        variant="secondary"
        size="icon"
        aria-label="Voltar para a busca"
      >
        <ChevronLeft size={20} />
      </ButtonLink>
      <div className="col-span-3 row-start-2 flex min-w-0 flex-col gap-2 desktop:col-span-1 desktop:col-start-2 desktop:row-start-1">
        <h1 className="text-title-sm font-black font-stretch-125% desktop:text-title">
          Cadastrar hunter
        </h1>
        <p className="text-body text-ink-muted">
          Campos com{' '}
          <span aria-hidden="true" className="font-bold text-accent">
            *
          </span>
          <span className="sr-only">asterisco</span> são obrigatórios. Tudo é
          enviado de uma vez, no fim.
        </p>
      </div>
      <SignOutButton className="col-start-3 row-start-1" />
    </div>
  );
}
