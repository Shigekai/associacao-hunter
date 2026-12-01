'use client';

import { LoaderCircle, LogIn } from 'lucide-react';
import { useActionState, useEffect, useRef } from 'react';
import { Button } from '@/components/Button';
import { signIn, type AccessState } from '@/lib/access';
import { TokenField } from './TokenField';

const initialState: AccessState = { accepted: false, error: null };

export function LoginForm() {
  const [state, formAction, pending] = useActionState(signIn, initialState);
  const tokenRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (state.error) {
      tokenRef.current?.focus();
    }
  }, [state]);

  return (
    <form
      action={formAction}
      aria-label="Acesso de registrador"
      className="flex flex-col gap-3 px-4 pt-4 pb-4.5 desktop:px-5 desktop:pt-4.5 desktop:pb-5"
    >
      <p className="text-body">
        Cadastrar um hunter exige o token de registrador fornecido pela
        Associação.
      </p>
      <TokenField id="access-token" error={state.error} ref={tokenRef} />
      <Button
        type="submit"
        variant="primary"
        disabled={pending}
        className="mt-1"
      >
        {pending ? (
          <>
            <LoaderCircle
              size={18}
              strokeWidth={2.5}
              className="animate-spin motion-reduce:animate-none"
            />
            Entrando…
          </>
        ) : (
          <>
            Entrar
            <LogIn size={18} strokeWidth={2.25} />
          </>
        )}
      </Button>
    </form>
  );
}
