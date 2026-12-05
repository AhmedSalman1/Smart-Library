import type { Metadata } from 'next';
import { IBM_Plex_Sans_Arabic, Inter, Montserrat } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import type { ReactNode } from 'react';

import { AppHeader } from '@/features/auth';
import { DEFAULT_LOCALE, getLocaleDirection, isLocale } from '@/i18n/config';
import { AppProviders } from '@/shared/providers';
import { cn } from '@/shared/utils';

import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['600'],
  variable: '--font-inter',
  display: 'swap',
});

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--font-montserrat',
  display: 'swap',
});

const ibmPlexSansArabic = IBM_Plex_Sans_Arabic({
  subsets: ['arabic', 'latin'],
  weight: ['400', '600'],
  variable: '--font-ibm-plex-sans-arabic',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Smart Library',
  description: 'Browse, borrow, and manage books with ease.',
};

export interface RootLayoutProps {
  children: ReactNode;
}

export default async function RootLayout({ children }: RootLayoutProps) {
  const rawLocale = await getLocale();
  const locale = isLocale(rawLocale) ? rawLocale : DEFAULT_LOCALE;
  const dir = getLocaleDirection(locale);
  const messages = await getMessages();

  return (
    <html
      lang={locale}
      dir={dir}
      suppressHydrationWarning
      className={cn(inter.variable, montserrat.variable, ibmPlexSansArabic.variable)}
    >
      <body
        suppressHydrationWarning
        className="min-h-screen bg-canvas font-sans text-body antialiased"
      >
        <NextIntlClientProvider locale={locale} messages={messages}>
          <AppProviders dir={dir}>
            <div className="flex min-h-screen flex-col">
              <AppHeader />
              <div className="flex-1">{children}</div>
            </div>
          </AppProviders>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
