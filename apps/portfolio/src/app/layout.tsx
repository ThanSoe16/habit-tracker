import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { DM_Sans, Instrument_Serif } from 'next/font/google';
import { siteConfig } from '@/lib/site-config';
import './globals.css';

const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const serif = Instrument_Serif({
  weight: '400',
  style: ['normal', 'italic'],
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
});
const publicHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ||
      (publicHost ? `https://${publicHost}` : 'http://localhost:3002'),
  ),
  title: 'Habit Tracker — Small steps. Better days.',
  description: siteConfig.description,
  applicationName: siteConfig.name,
  openGraph: {
    type: 'website',
    locale: 'en_US',
    siteName: siteConfig.name,
    title: 'Habit Tracker — Small steps. Better days.',
    description: siteConfig.description,
    images: [
      { url: '/brand/cover.webp', width: 1536, height: 1024, alt: 'Habit Tracker product cover' },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Habit Tracker — Small steps. Better days.',
    description: siteConfig.description,
    images: ['/brand/cover.webp'],
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
