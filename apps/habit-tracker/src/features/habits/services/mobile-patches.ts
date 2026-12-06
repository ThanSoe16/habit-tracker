import { z } from 'zod';
import { habitRecordSchema, type Habit } from '../types';
import { calculateStreak } from '../utils/streak';

export const mobilePatchSchema = z
  .object({
    token: z.string().min(1),
    habitId: z.string().min(1),
    date: z.string().date().optional(),
    entry: habitRecordSchema.shape.history.valueSchema.nullable().optional(),
    reminderTime: z
      .string()
      .regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
  })
  .refine(
    (value) =>
      (value.date !== undefined && value.entry !== undefined) || value.reminderTime !== undefined,
  );

export type MobilePatch = z.infer<typeof mobilePatchSchema>;

export function applyMobilePatch(habit: Habit, patch: MobilePatch): Habit {
  if (habit.id !== patch.habitId) return habit;
  const history = { ...habit.history };
  if (patch.date && patch.entry !== undefined) {
    if (patch.entry === null) delete history[patch.date];
    else history[patch.date] = patch.entry;
  }
  return {
    ...habit,
    history,
    streak: calculateStreak(habit, history),
    ...(patch.reminderTime !== undefined ? { reminderTime: patch.reminderTime } : {}),
  };
}

/** Cloud metadata and other dates win; queued local intent wins on the same field/date. */
export function overlayMobilePatches(habits: Habit[], pending: MobilePatch[]) {
  return habits.map((habit) => pending.reduce(applyMobilePatch, habit));
}

export async function syncMobilePatches(
  pending: MobilePatch[],
  save: (patch: MobilePatch) => Promise<Habit>,
  acknowledge: (patch: MobilePatch, saved: Habit) => Promise<void>,
  assertCurrent: () => void,
) {
  for (const patch of pending) {
    assertCurrent();
    const saved = await save(patch);
    assertCurrent();
    await acknowledge(patch, saved);
  }
}
