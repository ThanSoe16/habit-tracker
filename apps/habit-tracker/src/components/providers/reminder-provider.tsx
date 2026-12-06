'use client';

import { useReminders } from '@/hooks/use-reminders';
import { isMobileApp } from '@/lib/native/runtime';

export function ReminderProvider({ children }: { children: React.ReactNode }) {
  return isMobileApp ? children : <BrowserReminders>{children}</BrowserReminders>;
}

function BrowserReminders({ children }: { children: React.ReactNode }) {
  useReminders();
  return <>{children}</>;
}
