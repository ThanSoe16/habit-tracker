import { eachDayOfInterval, endOfWeek, format, parseISO, startOfWeek, subWeeks } from 'date-fns';
import { isHabitDayComplete } from '@/features/habits/utils/progress';
import type { Habit } from '@/features/habits/types';
import type { MoodEntry } from '@/features/mood/types';
import type { CurrencyCode } from '@/features/budget/types';
import { isHabitRequiredOnDate, getLocalDateString } from '@/utils/date-utils';

export function reviewWeek(today: string, last: boolean) {
  const now = parseISO(today);
  const start = startOfWeek(last ? subWeeks(now, 1) : now, { weekStartsOn: 1 });
  const end = last ? endOfWeek(start, { weekStartsOn: 1 }) : now;
  const dates = eachDayOfInterval({ start, end });
  const days = dates.map((d) => getLocalDateString(d));
  const previous = dates.map((d) => getLocalDateString(subWeeks(d, 1)));
  return {
    days,
    previous,
    from: days[0],
    to: days[days.length - 1],
    compareFrom: previous[0],
    compareTo: previous[previous.length - 1],
    label:
      dates.length === 1
        ? format(start, 'MMM d, yyyy')
        : format(start, 'MMM d') + ' – ' + format(dates[dates.length - 1], 'MMM d, yyyy'),
  };
}

export function habitReview(habits: Habit[], days: string[]) {
  const dates = days.map((day) => parseISO(day));
  const rows = habits
    .filter((h) => h.type !== 'task')
    .map((h) => {
      let done = 0,
        due = 0;
      for (const date of dates) {
        if (!isHabitRequiredOnDate(h, date)) continue;
        due++;
        if (isHabitDayComplete(h, getLocalDateString(date))) done++;
      }
      return { id: h.id, name: h.name, done, due };
    })
    .filter((row) => row.due)
    .sort((a, b) => b.done - a.done || a.name.localeCompare(b.name));
  const done = rows.reduce((sum, row) => sum + row.done, 0);
  const due = rows.reduce((sum, row) => sum + row.due, 0);
  const missed = rows
    .filter((row) => row.done < row.due)
    .sort((a, b) => b.due - b.done - (a.due - a.done))[0];
  return { rows, done, due, missed };
}

export type ReviewLog = {
  date_key: string;
  completed: boolean | null;
  cycle?: boolean | null;
  hasExercises: boolean;
  title: string;
};
export function workoutDays(logs: ReviewLog[]) {
  const workouts = logs.filter((log) => log.completed && log.hasExercises);
  const rests = logs.filter((log) => log.completed && log.cycle && !log.hasExercises);
  return { workouts, rests };
}

export function moodReview(days: string[], history: Record<string, MoodEntry>, logs?: ReviewLog[]) {
  const entries = days.flatMap((date) => (history[date] ? [{ date, ...history[date] }] : []));
  const { workouts, rests } = workoutDays(logs ?? []);
  const onDays = (rows: ReviewLog[]) =>
    entries.filter((entry) => rows.some((row) => row.date_key === entry.date));
  return { entries, workouts: onDays(workouts), rests: onDays(rests) };
}

export type Expense = { date: string; currency: CurrencyCode; amount: number; category: string };
export function spendingReview(entries: Expense[], week: ReturnType<typeof reviewWeek>) {
  const totals = new Map<
    CurrencyCode,
    { total: number; prior: number; categories: Map<string, number> }
  >();
  for (const { date, currency, amount, category } of entries) {
    if (!week.days.includes(date) && !week.previous.includes(date)) continue;
    const row = totals.get(currency) ?? {
      total: 0,
      prior: 0,
      categories: new Map<string, number>(),
    };
    if (week.days.includes(date)) {
      row.total += amount;
      row.categories.set(category, (row.categories.get(category) ?? 0) + amount);
    } else row.prior += amount;
    totals.set(currency, row);
  }
  return Array.from(totals, ([currency, row]) => ({
    currency,
    total: row.total,
    change: Math.round((row.total - row.prior) * 100) / 100,
    categories: Array.from(row.categories).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
  }));
}
