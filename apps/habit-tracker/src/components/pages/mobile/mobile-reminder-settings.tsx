'use client';

import { Capacitor } from '@capacitor/core';
import { useId } from 'react';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { mobileHabits, useMobileHabits } from '@/features/habits/store/mobile-habit-store';
import {
  useDeviceReminderStatus,
  refreshMobileReminders,
  openExactAlarmSettings,
} from '@/features/habits/services/mobile-reminders';

export function MobileReminderSettings() {
  const toggleId = useId();
  const enabled = useMobileHabits((state) => state.remindersEnabled);
  const permission = useDeviceReminderStatus((state) => state.permission);
  const exact = useDeviceReminderStatus((state) => state.exact);
  const count = useDeviceReminderStatus((state) => state.count);
  const total = useDeviceReminderStatus((state) => state.total);
  const through = useDeviceReminderStatus((state) => state.through);
  const busy = useDeviceReminderStatus((state) => state.busy);
  const error = useDeviceReminderStatus((state) => state.error);
  return (
    <details>
      <summary className="cursor-pointer text-sm font-medium">
        Reminder setup ·{' '}
        {permission === 'granted'
          ? `${count} scheduled`
          : permission === 'denied'
            ? 'blocked'
            : permission === 'preview'
              ? 'device app required'
              : 'permission needed'}
      </summary>
      <Flex direction="column" gap="3" className="pt-3">
        <Flex gap="3" align="center">
          <Switch
            id={toggleId}
            checked={enabled}
            onCheckedChange={(value) => {
              void mobileHabits.setRemindersEnabled(value).catch(() => {});
            }}
          />
          <label htmlFor={toggleId}>Device reminders</label>
        </Flex>
        <p role="status" className="text-sm text-muted-foreground">
          {permission === 'preview'
            ? 'Device notifications require the installed iOS or Android app.'
            : permission === 'denied'
              ? 'Notifications are blocked. Enable them in your device’s app notification settings.'
              : permission === 'prompt-with-rationale'
                ? 'Notifications were declined. Choose Allow notifications to try again, or change your device settings.'
                : permission !== 'granted'
                  ? 'Notification permission is needed. Use Allow notifications below.'
                  : `${count} reminders scheduled${through ? ` through ${new Date(through).toLocaleString()}` : ''}.`}
          {permission === 'granted' &&
            count === 0 &&
            ' Set a reminder time when editing a habit or in account settings.'}
        </p>
        {total > count && (
          <p className="text-sm text-muted-foreground">
            The nearest {count} reminders fit on this device. Open the app regularly to extend the
            schedule.
          </p>
        )}
        {permission !== 'preview' && (
          <Flex gap="2" wrap="wrap">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void refreshMobileReminders(permission !== 'granted' && permission !== 'denied')
              }
            >
              {busy
                ? 'Checking…'
                : permission === 'granted' || permission === 'denied'
                  ? 'Refresh reminder setup'
                  : 'Allow notifications'}
            </Button>
            {Capacitor.getPlatform() === 'android' && !exact && (
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void openExactAlarmSettings()}
              >
                Allow precise reminder times
              </Button>
            )}
          </Flex>
        )}
        {Capacitor.getPlatform() === 'android' && (
          <p className="text-sm text-muted-foreground">
            {exact
              ? 'Exact-alarm access is allowed.'
              : 'Exact-alarm access is off; reminder times may be delayed.'}
          </p>
        )}
        <p className="text-xs text-muted-foreground">
          Scheduled reminders work while the app is closed. Focus modes, battery limits, device
          settings and force-stop can delay or suppress them. Reopen after changing time zone or
          device settings.
        </p>
        {error && <p role="alert">{error}</p>}
      </Flex>
    </details>
  );
}
