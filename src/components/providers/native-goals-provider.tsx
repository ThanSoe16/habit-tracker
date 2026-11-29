'use client';

import { useEffect } from 'react';
import { z } from 'zod';
import { supabase } from '@/lib/supabase/client';
import { hydrateNativeGoals } from '@/features/goals/services/native-hydration';
import { useNativeStatus } from '@/lib/native/status';
import { mobileHabits } from '@/features/habits/store/mobile-habit-store';
import { readDeviceConnection } from '@/lib/native/connectivity';

const accountKey = 'native-last-account';

export function NativeGoalsProvider({
  children,
  onAccountChange,
}: {
  children: React.ReactNode;
  onAccountChange?: (userId: string | null) => void;
}) {
  useEffect(() => {
    let disposed = false;
    let activeId: string | null | undefined;
    let observed = false;
    let authGeneration = 0;
    const cached = z.string().uuid().safeParse(localStorage.getItem(accountKey));
    const connection = readDeviceConnection().catch(() => navigator.onLine);

    function selectAccount(userId: string | null) {
      if (disposed || activeId === userId) return;
      activeId = userId;
      onAccountChange?.(userId);
      if (userId) localStorage.setItem(accountKey, userId);
      else localStorage.removeItem(accountKey);
      void mobileHabits.selectAccount(userId);
      void hydrateNativeGoals(userId).catch(() => {
        if (!disposed && activeId === userId) {
          useNativeStatus.setState({ loading: false, hydrationError: true });
        }
      });
    }

    // Only the last signed-in account is available offline; cloud sync still requires a session.
    void connection.then((connected) => {
      if (disposed || observed) return;
      if (!connected && cached.success) {
        selectAccount(cached.data);
        return;
      }
      void supabase.auth
        .getSession()
        .then(({ data, error }) => {
          if (disposed || observed) return;
          selectAccount(data.session?.user.id ?? (error && cached.success ? cached.data : null));
        })
        .catch(() => {
          if (!disposed && !observed) selectAccount(cached.success ? cached.data : null);
        });
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      observed = true;
      const generation = ++authGeneration;
      if (event === 'INITIAL_SESSION') {
        void connection.then((connected) => {
          if (disposed || generation !== authGeneration) return;
          selectAccount(session?.user.id ?? (!connected && cached.success ? cached.data : null));
        });
      } else selectAccount(session?.user.id ?? null);
    });
    return () => {
      disposed = true;
      subscription.unsubscribe();
    };
  }, [onAccountChange]);
  return children;
}
