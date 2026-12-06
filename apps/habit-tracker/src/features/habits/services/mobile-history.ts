import { mobileHabits } from '../store/mobile-habit-store';
import type { Habit } from '../types';

/** Resolve from the latest local row, including previous edits still waiting to upload. */
export async function changeMobileHistory(
  userId: string,
  id: string,
  date: string,
  change: (
    previous: Habit['history'][string] | undefined,
    habit: Habit,
  ) => Habit['history'][string] | null,
  runtime = mobileHabits,
) {
  const state = runtime.store.getState();
  if (state.userId !== userId || !state.ready)
    throw new Error('Open your signed-in account first.');
  const habit = state.habits.find((row) => row.id === id);
  if (!habit) throw new Error('This habit is unavailable.');
  await runtime.change({ habitId: id, date, entry: change(habit.history[date], habit) });
}
