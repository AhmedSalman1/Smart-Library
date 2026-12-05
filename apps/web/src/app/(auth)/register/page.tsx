import { getTranslations } from 'next-intl/server';

import { RegisterForm } from '@/features/auth';
import { RevealSection } from '@/shared/motion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

export default async function RegisterPage() {
  const t = await getTranslations('auth');

  return (
    <main className="min-h-full bg-canvas bg-ambient-glow">
      <div className="container-site flex justify-center py-12 sm:py-16">
        <RevealSection className="w-full max-w-md">
          <Card variant="feature">
            <CardHeader>
              <CardTitle className="text-2xl">{t('registerTitle')}</CardTitle>
              <CardDescription>{t('registerDescription')}</CardDescription>
            </CardHeader>
            <CardContent>
              <RegisterForm />
            </CardContent>
          </Card>
        </RevealSection>
      </div>
    </main>
  );
}
