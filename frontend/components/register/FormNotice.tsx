import { CircleAlert, LoaderCircle } from 'lucide-react';
import { sectionElementId } from '@/lib/registerFormErrors';

type FormNoticeProps = {
  title: string;
  text: string;
};

export function FormNotice({ title, text }: FormNoticeProps) {
  return (
    <div
      role="alert"
      className="flex gap-3 rounded-[10px] border-[1.5px] border-accent bg-white px-5 py-4"
    >
      <CircleAlert
        size={20}
        strokeWidth={2.25}
        aria-hidden
        className="mt-px shrink-0 text-accent"
      />
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="text-highlight font-stretch-112%">{title}</h2>
        <p className="text-body-sm text-ink-muted">{text}</p>
        <a
          href={`#${sectionElementId('submit')}`}
          className="self-start text-body-sm font-bold text-ink underline underline-offset-3"
        >
          Ir para o envio
        </a>
      </div>
    </div>
  );
}

export function SendingNotice() {
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-[10px] border-[1.5px] border-ink bg-white px-5 py-3.5"
    >
      <LoaderCircle
        size={20}
        strokeWidth={2.5}
        aria-hidden
        className="shrink-0"
      />
      <p className="text-body-sm">
        <strong className="font-extrabold">Enviando cadastro…</strong>{' '}
        <span className="text-ink-muted">
          O formulário fica travado até a resposta.
        </span>
      </p>
    </div>
  );
}
