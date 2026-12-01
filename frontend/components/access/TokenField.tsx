'use client';

import clsx from 'clsx';
import { CircleAlert, Eye, EyeOff, KeyRound } from 'lucide-react';
import { useState, type Ref } from 'react';
import { controlClassName, Field } from '@/components/search/Field';

type TokenFieldProps = {
  id: string;
  error: string | null;
  ref?: Ref<HTMLInputElement>;
  tone?: 'light' | 'dark';
  placeholder?: string;
};

export function TokenField({
  id,
  error,
  ref,
  tone = 'light',
  placeholder = 'Cole o token aqui',
}: TokenFieldProps) {
  const [token, setToken] = useState('');
  const [visible, setVisible] = useState(false);
  const errorId = `${id}-error`;
  const EyeIcon = visible ? EyeOff : Eye;

  return (
    <div className="flex flex-col gap-1.5">
      <Field id={id} label="Token de registrador" icon={KeyRound} tone={tone}>
        <input
          ref={ref}
          id={id}
          name="token"
          type={visible ? 'text' : 'password'}
          value={token}
          onChange={(event) => setToken(event.target.value)}
          required
          autoComplete="current-password"
          spellCheck={false}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={clsx(
            controlClassName,
            'pr-13 aria-invalid:border-accent aria-invalid:ring-1 aria-invalid:ring-accent',
            tone === 'dark' && 'focus-visible:outline-accent-on-ink',
          )}
        />
        <button
          type="button"
          aria-label="Mostrar token"
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
          className="absolute top-0.5 right-0.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-sm text-ink-muted hover:bg-paper desktop:h-10"
        >
          <EyeIcon size={18} />
        </button>
      </Field>
      {error && (
        <p
          id={errorId}
          role="alert"
          className={clsx(
            'flex items-center gap-1.5 text-body-sm font-bold',
            tone === 'light' ? 'text-ink' : 'text-white',
          )}
        >
          <CircleAlert
            size={16}
            strokeWidth={2.5}
            className={tone === 'light' ? 'text-accent' : 'text-accent-on-ink'}
          />
          {error}
        </p>
      )}
    </div>
  );
}
