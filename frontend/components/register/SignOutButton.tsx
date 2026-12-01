import { LogOut } from 'lucide-react';
import { Button } from '@/components/Button';
import { signOut } from '@/lib/access';

export function SignOutButton({ className }: { className?: string }) {
  return (
    <form action={signOut} className={className}>
      <Button type="submit" variant="outline" size="compact">
        <LogOut size={16} />
        Sair
      </Button>
    </form>
  );
}
