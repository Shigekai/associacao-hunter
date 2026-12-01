import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoadingIndicator } from '@/components/LoadingIndicator';
import { RegisterFormLoader } from '@/components/register/RegisterFormLoader';
import { RegisterHeading } from '@/components/register/RegisterHeading';

export const metadata: Metadata = {
  title: 'Cadastro',
};

export default function RegisterPage() {
  return (
    <main className="page-container flex flex-col gap-6 pt-4 pb-12 desktop:pb-16">
      <RegisterHeading />
      <Suspense
        fallback={
          <div className="flex min-h-80 items-center justify-center">
            <LoadingIndicator />
          </div>
        }
      >
        <RegisterFormLoader />
      </Suspense>
    </main>
  );
}
