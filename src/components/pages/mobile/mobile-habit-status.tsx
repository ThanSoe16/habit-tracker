'use client';

import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { useDeviceConnection } from '@/lib/native/connectivity';
import { mobileHabits, useMobileHabits } from '@/features/habits/store/mobile-habit-store';
import { syncMobileHabits } from '@/components/providers/mobile-habits-provider';
import { MobileReminderSettings } from './mobile-reminder-settings';
import { MobileSyncRecovery } from './mobile-sync-recovery';

export function MobileHabitStatus() {
  const pending = useMobileHabits((state) => state.pending.length);
  const syncing = useMobileHabits((state) => state.syncing);
  const error = useMobileHabits((state) => state.syncError);
  const storageError = useMobileHabits((state) => state.storageError);
  const hydrationError = useMobileHabits((state) => state.hydrationError);
  const userId = useMobileHabits((state) => state.userId);
  const online = useDeviceConnection((state) => state.connected === true);
  if (online && !pending && !error && !storageError && !hydrationError) return null;
  return (
    <details className="rounded-xl border border-border bg-card px-3 py-2 text-sm">
      <summary className="cursor-pointer text-muted-foreground">
        <span role="status">
          {online ? 'Online' : 'Offline'} ·{' '}
          {storageError || hydrationError
            ? 'Device save needs attention'
            : error
              ? 'Sync needs attention'
              : syncing
                ? 'Syncing…'
                : pending
                  ? `${pending} waiting to sync`
                  : 'Habits saved'}
        </span>
      </summary>
      <Flex direction="column" gap="3" className="pt-3">
        <p className="text-xs text-muted-foreground">
          Daily habit progress is saved on this device and synced to your account when connected.
        </p>
        {error && (
          <p role="alert">
            Sync failed. Your local changes are kept. Reconnect or sign in again, then retry.
          </p>
        )}
        {hydrationError && (
          <p role="alert">Could not open saved habits. Stored data has been kept.</p>
        )}
        {storageError && (
          <p role="alert">Changes are not saved on this device. Keep the app open and retry.</p>
        )}
        <Flex gap="2" wrap="wrap">
          <Button
            variant="outline"
            size="sm"
            disabled={!online || syncing}
            onClick={() => void syncMobileHabits()}
          >
            Sync now
          </Button>
          {storageError && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void mobileHabits.retryStorage().catch(() => {})}
            >
              Retry device save
            </Button>
          )}
          {hydrationError && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => void mobileHabits.selectAccount(userId)}
            >
              Retry opening habits
            </Button>
          )}
        </Flex>
        <MobileSyncRecovery key={userId} />
        <MobileReminderSettings />
      </Flex>
    </details>
  );
}
