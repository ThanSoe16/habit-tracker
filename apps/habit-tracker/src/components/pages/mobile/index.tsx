'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { useNativeStatus } from '@/lib/native/status';
import { useDeviceConnection } from '@/lib/native/connectivity';
import { authService } from '@/lib/supabase/auth';
import { mobileHabits, useMobileHabits } from '@/features/habits/store/mobile-habit-store';
import { syncMobileHabits } from '@/components/providers/mobile-habits-provider';
import { getLocalDateString, isHabitRequiredOnDate } from '@/utils/date-utils';
import { MobileReminderSettings } from './mobile-reminder-settings';
import { MobileHabitCard } from './mobile-habit-card';
import { MobileSyncRecovery } from './mobile-sync-recovery';

export default function MobileHabitsPage() {
  const router = useRouter();
  const userId = useMobileHabits((state) => state.userId);
  const ready = useMobileHabits((state) => state.ready);
  const habits = useMobileHabits((state) => state.habits);
  const pending = useMobileHabits((state) => state.pending.length);
  const syncing = useMobileHabits((state) => state.syncing);
  const error = useMobileHabits((state) => state.syncError);
  const hydrationError = useMobileHabits((state) => state.hydrationError);
  const storageError = useMobileHabits((state) => state.storageError);
  const accountId = useNativeStatus((state) => state.userId);
  const loading = useNativeStatus((state) => state.loading);
  const online = useDeviceConnection((state) => state.connected === true);
  const [date, setDate] = useState(() => getLocalDateString());
  const [all, setAll] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  useEffect(() => {
    if (!loading && !accountId) router.replace('/login');
  }, [loading, accountId, router]);
  useEffect(() => {
    const update = () => {
      setDate(getLocalDateString());
    };
    update();
    const interval = setInterval(update, 15_000);
    return () => {
      clearInterval(interval);
    };
  }, []);
  if (hydrationError)
    return (
      <main className="mx-auto max-w-lg p-6">
        <Flex direction="column" gap="3">
          <p role="alert">Could not open your saved habits. Stored data has been kept.</p>
          <Button onClick={() => void mobileHabits.selectAccount(accountId)}>
            Retry opening habits
          </Button>
        </Flex>
      </main>
    );
  if (!ready || !userId || userId !== accountId)
    return (
      <main className="p-6">
        <Skeleton className="h-24 w-full" aria-label="Opening your habits" />
      </main>
    );
  const visible = all
    ? habits
    : habits.filter((habit) => isHabitRequiredOnDate(habit, new Date(`${date}T12:00:00`)));
  return (
    <main className="mx-auto max-w-lg p-4">
      <Flex direction="column" gap="5">
        <Flex justify="between" align="center" gap="3">
          <h1 className="text-2xl font-semibold">Today’s habits</h1>
          <Link href="/goals" className="text-sm underline">
            Goals
          </Link>
        </Flex>
        <Card>
          <CardHeader>
            <CardTitle>Device & sync status</CardTitle>
          </CardHeader>
          <CardContent>
            <Flex direction="column" gap="4">
              <p role="status">
                {online ? 'Online' : 'Offline'} ·{' '}
                {syncing
                  ? 'Syncing…'
                  : pending
                    ? `${pending} ${pending === 1 ? 'change' : 'changes'} waiting to sync`
                    : 'No changes waiting to sync'}
              </p>
              <p className="text-xs text-muted-foreground">
                Open online once to download habits. Completions and reminder edits are saved on
                this device, then synced to your account.
              </p>
              {error && (
                <p role="alert">
                  Sync failed. Your local changes are kept. Sign in again if your session expired,
                  then retry.
                </p>
              )}
              <MobileSyncRecovery key={userId} />
              {storageError && (
                <p role="alert">
                  Changes are not saved on this device. Keep the app open and retry the device save.
                </p>
              )}
              <Flex gap="2" wrap="wrap">
                <Button
                  variant="outline"
                  disabled={!online || syncing}
                  onClick={() => void syncMobileHabits()}
                >
                  {syncing ? 'Syncing…' : 'Sync now'}
                </Button>
                {storageError && (
                  <Button
                    variant="outline"
                    onClick={() => void mobileHabits.retryStorage().catch(() => {})}
                  >
                    Retry device save
                  </Button>
                )}
              </Flex>
              <MobileReminderSettings />
            </Flex>
          </CardContent>
        </Card>
        <Button variant="outline" aria-pressed={all} onClick={() => setAll((value) => !value)}>
          {all ? 'Show today’s habits' : 'Reminder setup for all habits'}
        </Button>
        {!visible.length && (
          <p>
            No {all ? 'saved' : 'scheduled'} habits
            {online
              ? '. Sync to refresh, or create habits in the web app.'
              : ' cached. Reconnect to download your habits.'}
          </p>
        )}
        {visible.map((habit) => (
          <MobileHabitCard
            key={`${userId}:${habit.id}`}
            habit={habit}
            date={date}
            userId={userId}
            today={isHabitRequiredOnDate(habit, new Date(`${date}T12:00:00`))}
          />
        ))}
        <Button
          variant="ghost"
          disabled={signingOut}
          onClick={() => {
            setSigningOut(true);
            setSignOutError(false);
            void authService
              .signOut()
              .catch(() => setSignOutError(true))
              .finally(() => setSigningOut(false));
          }}
        >
          {signingOut ? 'Signing out…' : 'Sign out'}
        </Button>
        {signOutError && <p role="alert">Could not sign out. Reconnect and retry.</p>}
      </Flex>
    </main>
  );
}
