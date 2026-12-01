import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/Button';

type RepeatableCardProps = {
  title: string;
  onRemove: () => void;
  children: ReactNode;
};

export function RepeatableCard({
  title,
  onRemove,
  children,
}: RepeatableCardProps) {
  return (
    <div
      role="group"
      aria-label={title}
      className="flex flex-col gap-3.5 rounded-[10px] border border-line px-3 pt-3 pb-3.5 desktop:px-4 desktop:pt-3.5 desktop:pb-4"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-label-sm font-semibold tracking-caps-md uppercase">
          {title}
        </span>
        <RemoveButton
          label={`Remover ${title.toLowerCase()}`}
          onClick={onRemove}
        >
          Remover
        </RemoveButton>
      </div>
      {children}
    </div>
  );
}

type RemoveButtonProps = {
  label: string;
  onClick: () => void;
  children: ReactNode;
};

export function RemoveButton({ label, onClick, children }: RemoveButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="xs"
      aria-label={label}
      onClick={onClick}
    >
      <Trash2 size={15} aria-hidden />
      {children}
    </Button>
  );
}
