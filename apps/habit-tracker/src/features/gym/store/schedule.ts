import { differenceInCalendarDays, parseISO } from 'date-fns';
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

export function cycleIndex({ gymSettings, lastCycleDay }: Schedule, date: string) {
  const plan = gymSettings.cyclePlan;
  if (!plan) return 0;
  const workouts = workoutCount(plan);
  // Workouts wait for completion. Only consecutive rest days advance with the calendar.
  if (
    !lastCycleDay ||
    (gymSettings.cycleStartAfter && lastCycleDay.date <= gymSettings.cycleStartAfter)
  ) {
    const start = Math.min(gymSettings.cycleStart ?? 0, plan.length - 1);
    if (start < workouts) return start;
    // Older manual starts have no date. Don't leave them stuck on rest forever.
    if (!gymSettings.cycleStartDate) return 0;
    const elapsed = differenceInCalendarDays(parseISO(date), parseISO(gymSettings.cycleStartDate));
    // A manual rest chosen after today's workout starts on the following day.
    const delay = gymSettings.cycleStartDate === lastCycleDay?.date ? 1 : 0;
    const index = start + Math.max(0, elapsed - delay);
    return index < plan.length ? index : 0;
  }

  const next = lastCycleDay.dayIndex + 1;
  // Expanding a cycle after its last workout should preserve the recovery period.
  if (next < Math.min(workouts, lastCycleDay.cycleWorkouts ?? 4)) return next;
  const elapsed = differenceInCalendarDays(parseISO(date), parseISO(lastCycleDay.date));
  // The first rest day is the day after the last workout.
  const index = workouts + Math.max(0, elapsed - 1);
  return index < plan.length ? index : 0;
}

export function scheduledDay(state: Schedule, date: string) {
  if (state.gymSettings.rotating && state.gymSettings.cyclePlan) return cycleIndex(state, date);
  return (new Date(date + 'T00:00:00').getDay() + 6) % 7;
}
