import type { Metadata } from 'next';
import { RegisterHeading } from '@/components/register/RegisterHeading';

export const metadata: Metadata = {
  title: 'Cadastro',
};

export default function RegisterPage() {
  return (
    <main className="page-container flex flex-col gap-6 pt-4 pb-12 desktop:pb-16">
      <RegisterHeading />
    </main>
  );
}
