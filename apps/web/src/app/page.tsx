import { getTranslations } from 'next-intl/server';

import { RevealSection } from '@/shared/motion';
import {
  Badge,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  LanguageToggle,
  ThemeToggle,
} from '@/shared/ui';

export default async function HomePage() {
  const t = await getTranslations('common');

  return (
    <main className="min-h-screen bg-canvas bg-ambient-glow">
      <div className="container-site py-12">
        <div className="mb-10 flex items-center justify-between gap-4">
          <span className="font-heading text-lg font-semibold text-heading">
            <span className="text-gradient-signature">{t('appName')}</span>
          </span>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <ThemeToggle />
          </div>
        </div>

        <RevealSection>
          <Card variant="feature" className="max-w-2xl">
            <CardHeader>
              <div className="mb-2">
                <Badge variant="success">EN / AR · RTL</Badge>
              </div>
              <CardTitle className="text-3xl">{t('placeholderTitle')}</CardTitle>
              <CardDescription className="text-base">{t('placeholderDescription')}</CardDescription>
            </CardHeader>
          </Card>
        </RevealSection>
      </div>
    </main>
  );
}
