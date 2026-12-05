import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';

import { LoginForm } from '@/features/auth';
import { RevealSection } from '@/shared/motion';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/shared/ui';

function LoginFormFallback() {
  return (
    <div className="flex flex-col gap-5">
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-16 w-full" />
      <Skeleton className="h-11 w-full rounded-[50px]" />
    </div>
  );
}

export default async function LoginPage() {
  const t = await getTranslations('auth');

  return (
    <main className="min-h-full bg-canvas bg-ambient-glow">
      <div className="container-site flex justify-center py-12 sm:py-16">
        <RevealSection className="w-full max-w-md">
          <Card variant="feature">
            <CardHeader>
              <CardTitle className="text-2xl">{t('signInTitle')}</CardTitle>
              <CardDescription>{t('signInDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
              <Suspense fallback={<LoginFormFallback />}>
                <LoginForm />
              </Suspense>
            </CardContent>
          </Card>
        </RevealSection>
      </div>
    </main>
  );
}
