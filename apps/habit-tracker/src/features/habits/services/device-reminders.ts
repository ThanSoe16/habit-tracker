import type {
  LocalNotificationSchema,
  LocalNotificationsPlugin,
} from '@capacitor/local-notifications';
import type { Habit } from '../types';
import { isHabitRequiredOnDate, getLocalDateString } from '@/utils/date-utils';
import { normalize24HourTime } from '@/utils/time-utils';

const owner = 'habit-tracker-reminder-v1';
export type ReminderInput = {
  userId: string | null;
  habits: Habit[];
  enabled: boolean;
  daily?: { habitTime?: string; moodTime?: string };
};

function notificationId(key: string) {
  let hash = 2166136261;
  for (const char of key) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return ((hash >>> 0) % 2147483646) + 1;
}

/** A bounded rolling horizon leaves room under iOS's 64 pending-notification limit. */
export function planDeviceReminders(input: ReminderInput, now: Date, exact = false, limit = 60) {
  const candidates: { key: string; at: Date; title: string; body: string; habitId?: string }[] = [];
  if (!input.userId || !input.enabled) return { notifications: [], total: 0 };
  for (let day = 0; day < 30; day++) {
    for (const [kind, time] of Object.entries(input.daily ?? {})) {
      if (!time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) continue;
      const at = new Date(now);
      at.setDate(at.getDate() + day);
      const [hours, minutes] = time.split(':').map(Number);
      at.setHours(hours, minutes, 0, 0);
      if (at <= now) continue;
      candidates.push({
        key: `${input.userId}:${kind}:${getLocalDateString(at)}`,
        at,
        title: kind === 'moodTime' ? 'How are you feeling?' : 'Time for your habits!',
        body:
          kind === 'moodTime'
            ? 'Take a moment to check in with your mood.'
            : 'Remember your daily habits.',
      });
    }
    for (const habit of input.habits) {
      if (!habit.reminderTime) continue;
      const time = normalize24HourTime(habit.reminderTime);
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) continue;
      const at = new Date(now);
      at.setDate(at.getDate() + day);
      const [hours, minutes] = time.split(':').map(Number);
      at.setHours(hours, minutes, 0, 0);
      if (at <= now || !isHabitRequiredOnDate(habit, at)) continue;
      const date = getLocalDateString(at);
      const entry = habit.history[date];
      if (entry === true || (typeof entry === 'object' && entry.completed)) continue;
      candidates.push({
        key: `${input.userId}:${habit.id}:${date}`,
        at,
        habitId: habit.id,
        title: 'Habit reminder',
        body:
          habit.habitKind === 'quit'
            ? `Check in: avoid ${habit.name} today.`
            : `Time for ${habit.name}.`,
      });
    }
  }
  candidates.sort((a, b) => a.at.getTime() - b.at.getTime() || a.key.localeCompare(b.key));
  const used = new Set<number>();
  const notifications: LocalNotificationSchema[] = candidates
    .slice(0, limit)
    .map(({ key, habitId, at, title, body }) => {
      let id = notificationId(key);
      while (used.has(id)) id = (id % 2147483646) + 1;
      used.add(id);
      const signature = JSON.stringify([key, at.getTime(), title, body, exact]);
      return {
        id,
        title,
        body,
        sound: 'reminder.wav',
        channelId: 'habit-reminders',
        isExactNotification: exact,
        schedule: { at, allowWhileIdle: true },
        extra: { owner, signature, userId: input.userId, ...(habitId ? { habitId } : {}) },
      };
    });
  return { notifications, total: candidates.length };
}

type NotificationApi = Pick<
  LocalNotificationsPlugin,
  'getPending' | 'cancel' | 'schedule' | 'checkPermissions'
>;
export function createReminderReconciler(api: NotificationApi) {
  let tail: Promise<unknown> = Promise.resolve();
  return (read: () => ReminderInput, exact = false) => {
    const task = tail
      .catch(() => {})
      .then(async () => {
        const input = read();
        const { display } = await api.checkPermissions();
        const pending = (await api.getPending()).notifications;
        const managed = pending.filter((item) => item.extra?.owner === owner);
        // The input may have changed while consulting native APIs. Always use the latest snapshot.
        const current = read();
        const plan = planDeviceReminders(
          { ...current, enabled: current.enabled && display === 'granted' },
          new Date(),
          exact,
          Math.max(0, 60 - pending.filter((item) => item.extra?.owner !== owner).length),
        );
        const expected = new Map(plan.notifications.map((item) => [item.id, item]));
        const cancel = managed.filter(
          (item) => expected.get(item.id)?.extra?.signature !== item.extra?.signature,
        );
        if (cancel.length) await api.cancel({ notifications: cancel.map(({ id }) => ({ id })) });
        // Superseded work never schedules another account's notifications.
        if (read().userId !== current.userId || input.userId !== current.userId)
          return { count: 0, total: 0, display };
        const existing = new Map(
          managed.filter((item) => !cancel.includes(item)).map((item) => [item.id, item]),
        );
        const additions = plan.notifications.filter((item) => !existing.has(item.id));
        if (additions.length) await api.schedule({ notifications: additions });
        return {
          count: plan.notifications.length,
          total: plan.total,
          display,
          through: plan.notifications.at(-1)?.schedule?.at?.toISOString(),
        };
      });
    tail = task;
    return task;
  };
}
