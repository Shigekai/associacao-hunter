import type { Metadata } from 'next';
import { LoginForm } from '@/components/access/LoginForm';
import { License } from '@/components/License';
import { PageHeading } from '@/components/PageHeading';

export const metadata: Metadata = {
  title: 'Acesso',
};

export default function LoginPage() {
  return (
    <main className="page-container flex justify-center pt-4 pb-6">
      <div className="flex w-full flex-col gap-4 desktop:max-w-form">
        <PageHeading title="Acesso" />
        <License label="Licença de registrador" caption="Acesso ao cadastro">
          <LoginForm />
        </License>
      </div>
    </main>
  );
}
