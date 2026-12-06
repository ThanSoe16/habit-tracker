import { accountService } from '@/lib/supabase/account-client';
import { requireResult } from '@/lib/supabase/request';
import { habitRowSchema, mapHabitRow } from '../types/habit-row';
import { applyMobilePatch, mobilePatchSchema, type MobilePatch } from './mobile-patches';
import { habitColumns } from './supabase';

/** Compare-and-swap protects concurrent JSON history edits without a database migration. */
export async function saveMobilePatch(userId: string, input: MobilePatch) {
  const patch = mobilePatchSchema.parse(input);
  const account = await accountService.getClient();
  if (account.userId !== userId) throw new Error('Your session changed. Sign in again.');
  const client = account.supabase;
  for (let attempt = 0; attempt < 3; attempt++) {
    const result = await client
      .from('habits')
      .select(habitColumns)
      .eq('user_id', userId)
      .eq('id', patch.habitId)
      .maybeSingle();
    if (result.error) throw new Error('Could not sync your habit. Please retry.');
    if (!result.data)
      throw new Error('A queued habit was deleted or is unavailable. Your changes have been kept.');
    const row = habitRowSchema.parse(result.data);
    const next = applyMobilePatch(mapHabitRow(row), patch);
    let request = client
      .from('habits')
      .update({
        ...(patch.date ? { history: next.history, streak: next.streak } : {}),
        ...(patch.reminderTime !== undefined ? { reminder_time: patch.reminderTime || null } : {}),
      })
      .eq('id', patch.habitId)
      .eq('user_id', userId);
    if (patch.date)
      request =
        row.history == null
          ? request.is('history', null)
          : request.eq('history', JSON.stringify(row.history));
    if (patch.reminderTime !== undefined)
      request =
        row.reminder_time == null
          ? request.is('reminder_time', null)
          : request.eq('reminder_time', row.reminder_time);
    const saved = requireResult(await request.select(habitColumns));
    if (saved.length === 1) return mapHabitRow(saved[0]);
  }
  throw new Error('This habit is changing on another device. Retry sync.');
}
