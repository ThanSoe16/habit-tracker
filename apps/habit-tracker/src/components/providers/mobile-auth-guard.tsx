'use client';
import { useAppPathname } from '@/hooks/use-app-pathname';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useNativeStatus } from '@/lib/native/status';
import { LoadingStatus } from '@/components/shared/loading-status';
import { RouteSyncProvider } from './route-sync-provider';
import { Button } from '@/components/ui/button';
import { hydrateNativeGoals } from '@/features/goals/services/native-hydration';

export function MobileAuthGuard({ children }: { children: React.ReactNode }) {
  const userId = useNativeStatus((state) => state.userId);
  const loading = useNativeStatus((state) => state.loading);
  const failed = useNativeStatus((state) => state.hydrationError);
  const router = useRouter();
  const pathname = useAppPathname();
  useEffect(() => {
    if (!loading && !userId)
      router.replace(`/login?next=${encodeURIComponent(pathname + window.location.search)}`);
  }, [loading, userId, pathname, router]);
  if (loading || !userId)
    return <LoadingStatus label="Opening your account…" className="min-h-screen" />;
  if (failed && pathname.startsWith('/goals'))
    return (
      <main className="mx-auto max-w-lg p-6">
        <p role="alert">Could not open saved goals. Stored data has been kept.</p>
        <Button onClick={() => void hydrateNativeGoals(userId)}>Retry opening goals</Button>
      </main>
    );
  return <RouteSyncProvider key={userId}>{children}</RouteSyncProvider>;
}
