'use client';
import { ReactQueryProvider } from './query-provider';

import { routeStores } from '@/features/sync/route-stores';
import { useSettingsSync } from '@/features/settings/sync-status';
import { partitionIdentityStores, setIdentityScope } from '@/lib/supabase/identity-scope';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { useUserStore } from '@/store/use-user-store';
import { isNativeApp } from '@/lib/native/runtime';
import { MobileAppProvider } from './mobile-app-provider';
import { SyncIdentity } from './sync-identity';
export { useSyncIdentity } from './sync-identity';

import { REALTIME_TARGETS, type SyncTarget } from '@/features/sync/realtime-targets';

export function SupabaseSyncProvider({ children }: { children: React.ReactNode }) {
  return isNativeApp ? (
    <MobileAppProvider>{children}</MobileAppProvider>
  ) : (
    <BrowserSyncProvider>{children}</BrowserSyncProvider>
  );
}

function BrowserSyncProvider({ children }: { children: React.ReactNode }) {
  const [readyUserId, setReadyUserId] = useState<string | null>(null);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'development' || !('serviceWorker' in navigator)) return;

    void navigator.serviceWorker
      .getRegistrations()
      .then((registrations) =>
        Promise.all(registrations.map((registration) => registration.unregister())),
      )
      .catch((error) =>
        console.warn('Unable to unregister the development service worker:', error),
      );
  }, []);

  useEffect(() => {
    let syncedUserId: string | null = null;
    let realtimeChannel: ReturnType<typeof supabase.channel> | null = null;
    let cancelled = false;
    let authObserved = false;
    const refreshTimers = new Map<SyncTarget, number>();

    function scheduleSync(target: SyncTarget) {
      const currentTimer = refreshTimers.get(target);
      if (currentTimer) window.clearTimeout(currentTimer);

      const timer = window.setTimeout(() => {
        refreshTimers.delete(target);
        window.dispatchEvent(new CustomEvent('server-data-change', { detail: target }));
        if (target === 'wellbeing-event')
          window.dispatchEvent(new Event('digital-wellbeing-change'));
      }, 250);
      refreshTimers.set(target, timer);
    }

    function startRealtimeSync(userId: string) {
      if (realtimeChannel) {
        void supabase.removeChannel(realtimeChannel);
      }

      let channel = supabase.channel(`user-db-changes:${userId}`);
      for (const target of REALTIME_TARGETS) {
        const config = {
          event: '*' as const,
          schema: 'public',
          table: target.table,
          ...(target.userScoped ? { filter: `user_id=eq.${userId}` } : {}),
        };
        channel = channel.on('postgres_changes', config, () => scheduleSync(target.sync));
      }

      realtimeChannel = channel.subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn(`Realtime synchronization channel status: ${status}`);
        }
      });
    }

    function partitionAccounts(userId: string | null) {
      setReadyUserId(null);
      setIdentityScope(userId);
      routeStores.selectAccount(userId);
      if ('serviceWorker' in navigator) {
        void navigator.serviceWorker.ready
          .then((registration) => {
            // Read the latest identity when the worker becomes ready, including logout.
            registration.active?.postMessage({ type: 'ACCOUNT_CHANGED', userId: syncedUserId });
          })
          .catch(() => undefined);
      }
      partitionIdentityStores(() => {
        useUserStore.setState(useUserStore.getInitialState(), true);
        useSettingsSync.setState(useSettingsSync.getInitialState(), true);
      });
    }

    function syncForUser(userId: string) {
      if (syncedUserId === userId) return;
      clearUserSync();
      partitionAccounts(userId);
      syncedUserId = userId;
      startRealtimeSync(userId);
      if (!cancelled) setReadyUserId(userId);
    }

    function clearUserSync() {
      syncedUserId = null;
      if (realtimeChannel) {
        void supabase.removeChannel(realtimeChannel);
        realtimeChannel = null;
      }
      refreshTimers.forEach((timer) => window.clearTimeout(timer));
      refreshTimers.clear();
    }

    async function checkAuthStatus() {
      try {
        const { data } = await supabase.auth.getSession();
        if (cancelled || authObserved) return;
        const user = data?.session?.user || null;

        if (user) {
          syncForUser(user.id);
        }
      } catch (error) {
        console.warn('Auth check error:', error);
      }
    }

    void checkAuthStatus();
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      authObserved = true;
      const user = session?.user || null;
      if (user) {
        syncForUser(user.id);
      } else {
        partitionAccounts(null);
        clearUserSync();
      }
    });

    return () => {
      cancelled = true;
      clearUserSync();
      authListener.subscription.unsubscribe();
    };
  }, []);

  return (
    <SyncIdentity.Provider value={readyUserId}>
      <ReactQueryProvider key={readyUserId ?? 'signed-out'} userId={readyUserId}>
        {children}
      </ReactQueryProvider>
    </SyncIdentity.Provider>
  );
}
