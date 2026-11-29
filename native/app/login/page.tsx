'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { Flex } from '@radix-ui/themes';
import { EmailAuthForm } from '@/components/pages/auth/_components/email-auth-form';
import { useNativeStatus } from '@/lib/native/status';
import { Capacitor } from '@capacitor/core';

export default function Page() {
  const router = useRouter();
  const userId = useNativeStatus((state) => state.userId);
  const loading = useNativeStatus((state) => state.loading);
  useEffect(() => {
    if (userId && !loading)
      router.replace(Capacitor.isNativePlatform() ? '/habits/today' : '/goals');
  }, [userId, loading, router]);
  return (
    <main className="mx-auto w-full max-w-sm px-6 py-12">
      <Flex direction="column" gap="6">
        <Flex direction="column" gap="3">
          <Image src="/logo/196.png" alt="" width={56} height={56} />
          <h1 className="text-2xl font-semibold">Habit Tracker</h1>
          <p className="text-sm text-muted-foreground">Sign in to your account.</p>
        </Flex>
        <EmailAuthForm
          onSignedIn={() =>
            router.replace(Capacitor.isNativePlatform() ? '/habits/today' : '/goals')
          }
        />
      </Flex>
    </main>
  );
}
