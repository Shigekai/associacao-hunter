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
      <h1 className="col-span-3 row-start-2 text-title-sm font-black font-stretch-125% desktop:col-span-1 desktop:col-start-2 desktop:row-start-1 desktop:text-title">
        Cadastrar hunter
      </h1>
      <SignOutButton className="col-start-3 row-start-1" />
    </div>
  );
}
