import { CircleAlert } from 'lucide-react';
import type { Ref } from 'react';
import type { SummaryItem } from '@/lib/registerFormErrors';

type ErrorSummaryProps = {
  items: SummaryItem[];
  ref?: Ref<HTMLDivElement>;
};

export function ErrorSummary({ items, ref }: ErrorSummaryProps) {
  const title =
    items.length === 1
      ? '1 campo precisa de atenção'
      : `${items.length} campos precisam de atenção`;

  return (
    <div
      ref={ref}
      role="alert"
      tabIndex={-1}
      aria-labelledby="register-summary-title"
      className="flex gap-3 rounded-[10px] border-[1.5px] border-accent bg-white px-5 py-4"
    >
      <CircleAlert
        size={20}
        strokeWidth={2.25}
        aria-hidden
        className="mt-px shrink-0 text-accent"
      />
      <div className="flex min-w-0 flex-col gap-2">
        <h2
          id="register-summary-title"
          className="text-highlight font-stretch-112%"
        >
          {title}
        </h2>
        <ul className="flex flex-col gap-1.5">
          {items.map((item) => (
            <li key={item.path} className="text-body-sm">
              <a
                href={item.href}
                className="font-bold text-ink underline underline-offset-3"
              >
                {item.label}
              </a>
              <span className="text-ink-muted"> · {item.message}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
