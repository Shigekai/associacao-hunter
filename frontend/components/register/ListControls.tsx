import { Plus, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/Button';

type AddButtonProps = {
  onClick: () => void;
  describedBy?: string;
  children: ReactNode;
};

export function AddButton({ onClick, describedBy, children }: AddButtonProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="compact"
      aria-describedby={describedBy}
      onClick={onClick}
      className="self-start border-dashed hover:border-solid"
    >
      <Plus size={16} aria-hidden />
      {children}
    </Button>
  );
}

type RemoveRowButtonProps = {
  label: string;
  onClick: () => void;
};

export function RemoveRowButton({ label, onClick }: RemoveRowButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={label}
      onClick={onClick}
    >
      <X size={18} aria-hidden />
    </Button>
  );
}

export function EmptyListNotice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-[10px] border-[1.5px] border-dashed border-on-ink-subtle p-4 text-body-sm text-ink-muted">
      {children}
    </p>
  );
}
