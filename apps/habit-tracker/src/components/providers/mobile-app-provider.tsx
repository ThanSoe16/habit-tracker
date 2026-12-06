'use client';

import { useCallback, useEffect, useState } from 'react';
import { NativeGoalsProvider } from './native-goals-provider';
import { MobileHabitsProvider } from './mobile-habits-provider';
import { ReactQueryProvider } from './query-provider';
import { SyncIdentity } from './sync-identity';
import { routeStores } from '@/features/sync/route-stores';
import { partitionIdentityStores } from '@/lib/supabase/identity-scope';
import { useNativeStatus } from '@/lib/native/status';
import { useUserStore } from '@/store/use-user-store';
import { useSettingsSync } from '@/features/settings/sync-status';
import { mobileProfileCache } from '@/lib/native/profile-cache';
import { subscribeMobileRealtime } from './mobile-realtime';

function MobileAccountQueries({
  children,
  readyUserId,
}: {
  children: React.ReactNode;
  readyUserId: string | null;
}) {
  const userId = useNativeStatus((state) => state.userId);
  useEffect(() => {
    let disposed = false;
    if (!userId) return;
    const stopRealtime = subscribeMobileRealtime(userId);
    // A late disk read must never replace a fresh response or another account's preferences.
    void mobileProfileCache
      .read(userId)
      .then((profile) => {
        if (
          !disposed &&
          useNativeStatus.getState().userId === userId &&
          profile &&
          !useUserStore.getState().isLoaded
        )
          useUserStore.setState({ ...profile, isLoaded: true });
      })
      .catch(() => {});
    const unsubscribe = useUserStore.subscribe((state) => {
      if (!disposed && state.isLoaded && useNativeStatus.getState().userId === userId)
        void mobileProfileCache.save(userId, state).catch(() => {});
    });
    return () => {
      disposed = true;
      unsubscribe();
      stopRealtime();
    };
  }, [userId]);
  return (
    <SyncIdentity.Provider value={readyUserId === userId ? userId : null}>
      <ReactQueryProvider key={userId ?? 'signed-out'} userId={userId}>
        <MobileHabitsProvider>{children}</MobileHabitsProvider>
      </ReactQueryProvider>
    </SyncIdentity.Provider>
  );
}

/** Keep the existing account-scoped device data/auth lifecycle beneath the shared web UI. */
export function MobileAppProvider({ children }: { children: React.ReactNode }) {
  const [readyUserId, setReadyUserId] = useState<string | null>(null);
  const selectAccount = useCallback((userId: string | null) => {
    routeStores.selectAccount(userId);
    partitionIdentityStores(() => {
      useUserStore.setState(useUserStore.getInitialState(), true);
      useSettingsSync.setState(useSettingsSync.getInitialState(), true);
    });
    setReadyUserId(userId);
  }, []);
  return (
    <NativeGoalsProvider onAccountChange={selectAccount}>
      <MobileAccountQueries readyUserId={readyUserId}>{children}</MobileAccountQueries>
    </NativeGoalsProvider>
  );
}
