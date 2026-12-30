import { z } from 'zod';
import { accountService } from '@/lib/supabase/account-client';
import { readCompleteList } from '@/lib/supabase/request';
import { currencyCodeSchema } from '@/features/budget/types';
import { gymService } from '@/features/gym/services/supabase';
import { DEFAULT_GYM_SETTINGS, gymSettingsSchema } from '@/features/gym/store/model';
import { cycleIndex } from '@/features/gym/store/schedule';

const date = z.string().date();
const expense = z.object({
  date,
  amount: z.coerce.number().finite().positive(),
  currency: currencyCodeSchema,
  category: z
    .string()
    .trim()
    .nullish()
    .transform((value) => value || 'Uncategorized'),
});

export async function reviewExpenses(from: string, to: string, signal: AbortSignal) {
  const { supabase } = await accountService.getClient();
  const { data } = await readCompleteList(
    supabase
      .from('expenses')
      .select('id,date,category,currency,amount', { count: 'exact' })
      .gte('date', date.parse(from))
      .lte('date', date.parse(to))
      .order('date')
      .order('id')
      .abortSignal(signal),
  );
  return expense.array().parse(data);
}

const session = z.object({
  date_key: date,
  completed: z.boolean().nullish(),
  cycle: z.boolean().nullish(),
  title: z.string().nullish(),
  first: z.string().nullish(),
});

export async function reviewSessions(from: string, to: string, signal: AbortSignal) {
  const { supabase } = await accountService.getClient();
  const { data } = await readCompleteList(
    supabase
      .from('workout_logs')
      .select(
        'date_key,completed:workout_data->completed,cycle:workout_data->cycle,title:workout_data->>dayTitle,first:workout_data->exercises->0->>id',
        { count: 'exact' },
      )
      .gte('date_key', date.parse(from))
      .lte('date_key', date.parse(to))
      .order('date_key')
      .abortSignal(signal),
  );
  return session
    .array()
    .parse(data)
    .map((row) => ({
      date_key: row.date_key,
      completed: row.completed ?? false,
      cycle: row.cycle,
      title: row.title || 'Workout',
      hasExercises: !!row.first,
    }));
}

export async function nextCycleDay(today: string) {
  const settings = await gymService.fetchGymSettings();
  if (!settings?.rotating) return null;
  const gymSettings = gymSettingsSchema
    .pick({
      rotating: true,
      cyclePlan: true,
      cycleStart: true,
      cycleStartDate: true,
      cycleStartAfter: true,
    })
    .parse(settings);
  const plan = gymSettings.cyclePlan;
  if (!plan) return null;
  const lastCycleDay = await gymService.latestCycleDay();
  const index = cycleIndex(
    {
      gymSettings: { ...DEFAULT_GYM_SETTINGS, ...gymSettings },
      lastCycleDay,
      weeklyPlan: [],
    },
    today,
  );
  return { day: index + 1, total: plan.length, title: plan[index].title };
}
