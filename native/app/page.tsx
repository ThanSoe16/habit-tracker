'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Capacitor } from '@capacitor/core';

export default function Page() {
  const router = useRouter();
  useEffect(() => {
    router.replace(Capacitor.isNativePlatform() ? '/habits/today' : '/goals');
  }, [router]);
  return (
    <p role="status" className="p-6 text-sm text-muted-foreground">
      Opening goals...
    </p>
  );
}
