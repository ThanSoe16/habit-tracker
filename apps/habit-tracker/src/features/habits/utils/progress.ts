import type { Habit } from '../types';
import { parseTimeTakenToSeconds } from '@/utils/time-utils';

export function parseHabitCount(value: unknown): number {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

/** Match the completion rings on the Habits calendar, including recorded goal progress. */
export function isHabitDayComplete(habit: Habit, dateStr: string): boolean {
  const entry = habit.history[dateStr];
  if (typeof entry === 'boolean') return entry;
  if (!entry) return false;
  if (entry.completed) return true;
  if (habit.unitType === 'count') return parseHabitCount(entry.count) >= (habit.goalValue || 1);
  if (habit.unitType === 'time' || habit.unitType === 'duration')
    return (
      parseTimeTakenToSeconds(entry.timeTaken) >=
      (habit.goalValue || 1) * (habit.timeUnit === 'hr' ? 3600 : 60)
    );
  return false;
}
