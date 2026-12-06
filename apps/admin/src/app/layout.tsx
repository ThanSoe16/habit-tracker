import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Theme } from '@radix-ui/themes';
import { NuqsAdapter } from 'nuqs/adapters/next/app';
import '@radix-ui/themes/styles.css';
import './globals.css';
import { AdminProvider } from '@/components/shared/admin-provider';

export const metadata: Metadata = {
  title: 'Habit Tracker · Admin',
  description: 'Habit Tracker administration workspace',
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Theme accentColor="indigo" grayColor="slate" radius="large" scaling="100%">
          <Suspense fallback={<p>Loading workspace…</p>}>
            <NuqsAdapter>
              <AdminProvider>{children}</AdminProvider>
            </NuqsAdapter>
          </Suspense>
        </Theme>
      </body>
    </html>
  );
}
