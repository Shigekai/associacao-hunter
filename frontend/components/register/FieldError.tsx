import { CircleAlert } from 'lucide-react';

type FieldErrorProps = {
  id: string;
  message: string | null;
};

export function FieldError({ id, message }: FieldErrorProps) {
  if (!message) {
    return null;
  }
  return (
    <p
      id={id}
      className="flex items-start gap-1.5 text-note leading-snug font-semibold text-accent"
    >
      <CircleAlert size={14} strokeWidth={2.25} className="mt-0.5 shrink-0" />
      {message}
    </p>
  );
}
