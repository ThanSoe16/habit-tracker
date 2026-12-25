import type { GymStore } from './types';
import type { PlanDay } from './model';

type Schedule = Pick<GymStore, 'gymSettings' | 'weeklyPlan' | 'lastCycleDay'>;

export function createCycle(weekly: PlanDay[], workouts = 4, rests = 1): PlanDay[] {
  return Array.from({ length: workouts + rests }, (_, dayIndex) => {
    const source = weekly.find((day) => day.dayIndex === dayIndex);
    const isRestDay = dayIndex >= workouts;
    const copy = !isRestDay && source && !source.isRestDay;
    return {
      dayIndex,
      dayName: `Day ${dayIndex + 1}`,
      title: isRestDay ? 'Rest & Recovery' : copy ? source.title : `Workout ${dayIndex + 1}`,
      isRestDay,
      exercises: copy ? structuredClone(source.exercises) : [],
    };
  });
}

export function activePlan({ gymSettings, weeklyPlan }: Schedule) {
  return (gymSettings.rotating && gymSettings.cyclePlan) || weeklyPlan;
}

export function workoutCount(plan: PlanDay[]) {
  return plan.filter((day) => !day.isRestDay).length;
}

export function resizeCycle(settings: GymStore['gymSettings'], workouts: number, rests: number) {
  const previous = settings.cyclePlan ?? [];
  const saved = [
    ...previous.filter((day) => !day.isRestDay),
    ...(settings.savedCycleWorkouts ?? []),
  ];
  const recovery = previous.filter((day) => day.isRestDay);
  const cyclePlan = createCycle([], workouts, rests).map((day) => {
    const source = day.isRestDay ? recovery[day.dayIndex - workouts] : saved[day.dayIndex];
    return source ? { ...source, dayName: day.dayName, dayIndex: day.dayIndex } : day;
  });
  return { cyclePlan, savedCycleWorkouts: saved.slice(workouts) };
}

export function isCycleRest(log: { cycle?: boolean; dayIndex: number; cycleWorkouts?: number }) {
  // Logs from the original 4+1 cycle predate configurable lengths.
  return !!log.cycle && log.dayIndex >= (log.cycleWorkouts ?? 4);
}

export function cycleIndex({ gymSettings, lastCycleDay }: Schedule) {
  const plan = gymSettings.cyclePlan;
  if (!plan) return 0;
  // A manual start takes precedence until the next completed cycle day.
  if (
    !lastCycleDay ||
    (gymSettings.cycleStartAfter && lastCycleDay.date <= gymSettings.cycleStartAfter)
  ) {
    return Math.min(gymSettings.cycleStart ?? 0, plan.length - 1);
  }
  const workouts = workoutCount(plan);
  const previousWorkouts = lastCycleDay.cycleWorkouts ?? 4;
  const next = lastCycleDay.dayIndex + 1;
  if (next <= previousWorkouts) return Math.min(next, workouts);
  const nextRest = workouts + next - previousWorkouts;
  return nextRest < plan.length ? nextRest : 0;
}

export function scheduledDay(state: Schedule, date: string) {
  if (state.gymSettings.rotating && state.gymSettings.cyclePlan) return cycleIndex(state);
  return (new Date(date + 'T00:00:00').getDay() + 6) % 7;
}
