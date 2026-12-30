'use client';
import { useQuery } from '@tanstack/react-query';
import { useQueryIdentity } from '@/components/providers/query-provider';
import { requireIdentity } from '@/lib/supabase/require-identity';
import { useWorkoutDate } from '@/features/gym/hooks/use-workout-date';
import { nextCycleDay, reviewExpenses, reviewSessions } from './services';
import type { reviewWeek } from './summary';

export function useReviewData({ from, to, compareFrom }: ReturnType<typeof reviewWeek>) {
  const userId = useQueryIdentity();
  const options = { enabled: Boolean(userId), staleTime: 0, refetchOnWindowFocus: true };
  const sessions = useQuery({
    ...options,
    queryKey: ['gym', userId, 'review', from, to],
    queryFn: async ({ signal }) => {
      await requireIdentity(userId!);
      return reviewSessions(from, to, signal);
    },
  });
  const expenses = useQuery({
    ...options,
    queryKey: ['budget', userId, 'review', compareFrom, to],
    queryFn: async ({ signal }) => {
      await requireIdentity(userId!);
      return reviewExpenses(compareFrom, to, signal);
    },
  });
  const today = useWorkoutDate();
  const cycle = useQuery({
    ...options,
    queryKey: ['gym', userId, 'review-cycle', today],
    queryFn: async () => {
      await requireIdentity(userId!);
      return nextCycleDay(today);
    },
  });
  return { sessions, expenses, cycle };
}
