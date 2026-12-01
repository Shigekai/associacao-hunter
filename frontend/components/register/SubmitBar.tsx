import { CircleAlert, LoaderCircle } from 'lucide-react';
import type { Ref } from 'react';
import { TokenField } from '@/components/access/TokenField';
import { Button } from '@/components/Button';
import { sectionElementId } from '@/lib/registerFormErrors';

export type SubmitBarState = 'idle' | 'unauthorized' | 'sending' | 'failed';

const copy: Record<SubmitBarState, { title: string; text: string }> = {
  idle: {
    title: 'Revise e cadastre',
    text: 'Tudo é enviado de uma vez. Se algo falhar, seus dados continuam aqui.',
  },
  unauthorized: {
    title: 'Confirme o token para enviar',
    text: 'O token foi recusado no último envio. Os dados continuam preenchidos.',
  },
  sending: {
    title: 'Enviando cadastro',
    text: 'Aguarde a resposta. O formulário fica travado até lá.',
  },
  failed: {
    title: 'Tente enviar de novo',
    text: 'Seus dados foram mantidos.',
  },
};

type SubmitBarProps = {
  state: SubmitBarState;
  showToken: boolean;
  tokenError: string | null;
  tokenRef: Ref<HTMLInputElement>;
};

export function SubmitBar({
  state,
  showToken,
  tokenError,
  tokenRef,
}: SubmitBarProps) {
  const id = sectionElementId('submit');
  const sending = state === 'sending';

  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className="flex scroll-mt-6 flex-col justify-between gap-5 rounded-xl bg-ink px-4 py-5 text-white desktop:flex-row desktop:items-end desktop:px-7 desktop:py-6"
    >
      <div className="flex max-w-110 flex-col gap-1.5">
        <span className="font-mono text-label-sm font-medium tracking-caps-md text-on-ink-subtle uppercase">
          07 · Envio
        </span>
        <h2
          id={`${id}-heading`}
          className="text-xl leading-tight font-extrabold font-stretch-112%"
        >
          {copy[state].title}
        </h2>
        <p className="text-body-sm text-on-ink-muted">{copy[state].text}</p>
      </div>
      <div className="flex w-full flex-col gap-3 desktop:w-85">
        {showToken && (
          <TokenField
            id="register-token"
            ref={tokenRef}
            tone="dark"
            placeholder="Cole o token de novo"
            error={tokenError}
          />
        )}
        {state === 'failed' && (
          <p className="flex items-start gap-2 text-body-sm font-semibold text-white">
            <CircleAlert
              size={16}
              strokeWidth={2.25}
              aria-hidden
              className="mt-0.5 shrink-0 text-accent-on-ink"
            />
            Não foi possível salvar agora. Tente de novo.
          </p>
        )}
        <Button type="submit" variant="light" disabled={sending}>
          {sending && (
            <LoaderCircle
              size={18}
              strokeWidth={2.5}
              aria-hidden
              className="animate-spin motion-reduce:animate-none"
            />
          )}
          {sending ? 'Enviando…' : 'Cadastrar hunter'}
        </Button>
      </div>
    </section>
  );
}
