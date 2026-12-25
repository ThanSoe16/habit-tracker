import type { Metadata, Viewport } from 'next';
import { Geist_Mono, Inter } from 'next/font/google';
import '../styles/globals.css';
import '../styles/mobile.css';
import { isMobileApp } from '@/lib/native/runtime';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  ...(isMobileApp ? { viewportFit: 'cover' as const } : {}),
};

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  preload: false,
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: {
    default: process.env.NEXT_PUBLIC_APP_NAME!,
    template: `%s | ${process.env.NEXT_PUBLIC_APP_NAME}`,
  },
  description: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
  manifest: '/manifest.json',

  openGraph: {
    type: 'website',
    title: process.env.NEXT_PUBLIC_APP_NAME,
    description: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
    url: process.env.NEXT_PUBLIC_APP_URL,
    siteName: process.env.NEXT_PUBLIC_APP_NAME,
    images: [
      {
        url: `${process.env.NEXT_PUBLIC_APP_URL}/cover-image.png`,
        width: 1200,
        height: 630,
        alt: process.env.NEXT_PUBLIC_APP_NAME,
      },
    ],
  },

  twitter: {
    card: 'summary_large_image',
    title: process.env.NEXT_PUBLIC_APP_NAME,
    description: process.env.NEXT_PUBLIC_APP_DESCRIPTION,
    images: [`${process.env.NEXT_PUBLIC_APP_URL}/cover-image.png`],
  },

  icons: {
    icon: '/favicon.ico',
  },

  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: process.env.NEXT_PUBLIC_APP_NAME,
  },
};

import { NuqsAdapter } from 'nuqs/adapters/next/app';
import { DailyReminderProvider } from '@/components/providers/daily-reminder-provider';
import { SupabaseSyncProvider } from '@/components/providers/supabase-sync-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { SettingsSyncToasts } from '@/components/settings/settings-sync-toasts';
import { Toaster } from 'sonner';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable}${isMobileApp ? ' mobile-app' : ''}`}>
      <body className={`${geistMono.variable} antialiased`}>
        <NuqsAdapter>
          <SupabaseSyncProvider>
            <ThemeProvider>
              <DailyReminderProvider>{children}</DailyReminderProvider>
            </ThemeProvider>
          </SupabaseSyncProvider>
          <SettingsSyncToasts />
          <Toaster position="top-center" richColors closeButton />
        </NuqsAdapter>
      </body>
    </html>
  );
}
