import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { create } from 'zustand';
import { mobileHabits } from '../store/mobile-habit-store';
import { createReminderReconciler } from './device-reminders';
import { useUserStore } from '@/store/use-user-store';
import { isMobileApp } from '@/lib/native/runtime';

type ReminderStatus = {
  permission: string;
  exact: boolean;
  count: number;
  total: number;
  through?: string;
  error: string | null;
  busy: boolean;
};
export const useDeviceReminderStatus = create<ReminderStatus>(() => ({
  permission: 'checking',
  exact: false,
  count: 0,
  total: 0,
  error: null,
  busy: false,
}));
const reconcile = createReminderReconciler(LocalNotifications);

export async function refreshMobileReminders(requestPermission = false) {
  if (!Capacitor.isNativePlatform()) {
    useDeviceReminderStatus.setState({ permission: 'preview', busy: false });
    return;
  }
  useDeviceReminderStatus.setState({ busy: true, error: null });
  try {
    if (requestPermission) await LocalNotifications.requestPermissions();
    const android = Capacitor.getPlatform() === 'android';
    const exact =
      android &&
      (await LocalNotifications.checkExactNotificationSetting()).exact_alarm === 'granted';
    if (android)
      await LocalNotifications.createChannel({
        id: 'habit-reminders',
        name: 'Habit reminders',
        description: 'Scheduled habit reminders',
        importance: 4,
        sound: 'reminder.wav',
        vibration: true,
      });
    const result = await reconcile(() => {
      const { userId, habits, remindersEnabled, ready } = mobileHabits.store.getState();
      const profile = useUserStore.getState();
      return {
        userId,
        habits,
        enabled: ready && remindersEnabled,
        daily:
          isMobileApp && profile.isLoaded
            ? {
                habitTime: profile.remindersEnabled ? profile.dailyReminderTime : undefined,
                moodTime: profile.moodSettings.remindersEnabled
                  ? profile.moodSettings.reminderTime
                  : undefined,
              }
            : undefined,
      };
    }, exact);
    useDeviceReminderStatus.setState({
      permission: result.display,
      exact,
      count: result.count,
      total: result.total,
      through: result.through,
      busy: false,
    });
  } catch {
    useDeviceReminderStatus.setState({
      error: 'Could not update device reminders. Retry setup.',
      busy: false,
    });
  }
}

export async function openExactAlarmSettings() {
  try {
    await LocalNotifications.changeExactNotificationSetting();
    await refreshMobileReminders();
  } catch {
    useDeviceReminderStatus.setState({
      error: 'Could not open alarm settings. Use your device settings.',
    });
  }
}
