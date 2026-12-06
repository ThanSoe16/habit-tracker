'use client';

import { useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Network } from '@capacitor/network';
import { readDeviceConnection, useDeviceConnection } from '@/lib/native/connectivity';
import { supabase } from '@/lib/supabase/client';
import { mobileHabits } from '@/features/habits/store/mobile-habit-store';
import { refreshMobileReminders } from '@/features/habits/services/mobile-reminders';
import { useUserStore } from '@/store/use-user-store';
import { isMobileApp, isNativeApp } from '@/lib/native/runtime';
import { runNativeGoalsSync } from '@/features/goals/services/native-sync';
import { useNativeStatus } from '@/lib/native/status';
import { useGoalsStore } from '@/features/goals/store/use-goals-store';
import { useQueryClient } from '@tanstack/react-query';
import { syncMobileHabits } from '@/features/habits/services/sync-mobile-habits';
export { syncMobileHabits } from '@/features/habits/services/sync-mobile-habits';

export function MobileHabitsProvider({ children }: { children: React.ReactNode }) {
  return isMobileApp ? (
    <ConnectedMobileHabits>{children}</ConnectedMobileHabits>
  ) : (
    <DeviceHabits>{children}</DeviceHabits>
  );
}

function ConnectedMobileHabits({ children }: { children: React.ReactNode }) {
  const client = useQueryClient();
  useEffect(() => {
    const resume = () => {
      void client.invalidateQueries();
    };
    window.addEventListener('mobile-app-resume', resume);
    return () => window.removeEventListener('mobile-app-resume', resume);
  }, [client]);
  return <DeviceHabits>{children}</DeviceHabits>;
}

function DeviceHabits({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    let disposed = false;
    let goalsTimer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      void readDeviceConnection()
        .then((connected) => {
          if (!disposed && connected) {
            void syncMobileHabits();
            if (isNativeApp) void runNativeGoalsSync();
          }
        })
        .catch(() => {});
      void refreshMobileReminders();
    };
    const unsubscribe = mobileHabits.store.subscribe((state, before) => {
      if (
        state.ready !== before.ready ||
        state.userId !== before.userId ||
        state.pending !== before.pending
      )
        void syncMobileHabits();
      if (
        state.ready !== before.ready ||
        state.userId !== before.userId ||
        state.habits !== before.habits ||
        state.remindersEnabled !== before.remindersEnabled
      )
        void refreshMobileReminders();
    });
    const unsubscribeProfile = useUserStore.subscribe((state, before) => {
      if (
        state.isLoaded !== before.isLoaded ||
        state.remindersEnabled !== before.remindersEnabled ||
        state.dailyReminderTime !== before.dailyReminderTime ||
        state.moodSettings !== before.moodSettings
      )
        void refreshMobileReminders();
    });
    const onServerChange = (event: Event) => {
      const target = (event as CustomEvent).detail;
      if (target === 'habits' || target === 'goals') refresh();
    };
    const unsubscribeAccount = useNativeStatus.subscribe((state, before) => {
      if (isNativeApp && !state.loading && (before.loading || state.userId !== before.userId))
        refresh();
    });
    const unsubscribeGoals = useGoalsStore.subscribe((state, before) => {
      if (
        !isNativeApp ||
        !state.ready ||
        state.cloudSnapshot !== before.cloudSnapshot ||
        (state.goals === before.goals && state.settings === before.settings)
      )
        return;
      clearTimeout(goalsTimer);
      goalsTimer = setTimeout(() => {
        if (useDeviceConnection.getState().connected === true) void runNativeGoalsSync();
      }, 500);
    });
    window.addEventListener('server-data-change', onServerChange);
    window.addEventListener('online', refresh);
    window.addEventListener('focus', refresh);
    const visibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', visibility);
    const interval = window.setInterval(refresh, 60_000);
    const listener = Capacitor.isNativePlatform()
      ? App.addListener('appStateChange', ({ isActive }) => {
          if (isActive) {
            supabase.auth.startAutoRefresh();
            refresh();
            window.dispatchEvent(new Event('mobile-app-resume'));
          } else supabase.auth.stopAutoRefresh();
        })
      : undefined;
    const networkListener = Capacitor.isNativePlatform()
      ? Network.addListener('networkStatusChange', ({ connected }) => {
          useDeviceConnection.setState({ connected });
          if (connected) refresh();
        })
      : undefined;
    refresh();
    return () => {
      disposed = true;
      unsubscribe();
      unsubscribeProfile();
      unsubscribeAccount();
      unsubscribeGoals();
      clearTimeout(goalsTimer);
      window.removeEventListener('server-data-change', onServerChange);
      window.removeEventListener('online', refresh);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', visibility);
      window.clearInterval(interval);
      void listener?.then((handle) => handle.remove());
      void networkListener?.then((handle) => handle.remove());
    };
  }, []);
  return children;
}
