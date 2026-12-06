'use client';

import { useDailyReminder } from '@/hooks/use-daily-reminder';
import { isMobileApp } from '@/lib/native/runtime';

export function DailyReminderProvider({ children }: { children: React.ReactNode }) {
  return isMobileApp ? children : <BrowserDailyReminders>{children}</BrowserDailyReminders>;
}

function BrowserDailyReminders({ children }: { children: React.ReactNode }) {
  useDailyReminder();
  return <>{children}</>;
}
