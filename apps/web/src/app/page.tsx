import { getTranslations } from 'next-intl/server';

import { RevealSection } from '@/shared/motion';
import { Badge, Card, CardDescription, CardHeader, CardTitle } from '@/shared/ui';

export default async function HomePage() {
  const t = await getTranslations('common');

  return (
    <main className="min-h-full bg-canvas bg-ambient-glow">
      <div className="container-site py-12">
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
