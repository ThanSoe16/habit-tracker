import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DM_Sans, Instrument_Serif, Noto_Sans_Myanmar } from 'next/font/google';
import { notFound } from 'next/navigation';
import { isLocale, locales } from '@/lib/i18n';
import { siteConfig } from '@/lib/site-config';
import '../globals.css';

const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const serif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});
const myanmar = Noto_Sans_Myanmar({
  weight: ['400', '700'],
  subsets: ['myanmar'],
  variable: '--font-myanmar',
  display: 'swap',
  preload: false,
});
const publicHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (publicHost ? `https://${publicHost}` : 'http://localhost:3002'),
  ),
  applicationName: siteConfig.name,
  robots: { index: true, follow: true },
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function RootLayout({
  children,
  params,
}: Readonly<{ children: ReactNode; params: Promise<{ locale: string }> }>) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <html lang={locale} className={`${sans.variable} ${serif.variable} ${myanmar.variable}`}>
      <body>{children}</body>
    </html>
  );
}
