'use client';
import { filterHabits, type HabitListFilter } from '../utils/filter-habits';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { LIST_PAGE_SIZE } from '@/lib/supabase/pagination';
import type { Habit } from '../types';
import { useQueryIdentity } from '@/components/providers/query-provider';
import { habitsService } from './supabase';
import { habitKeys } from './query-keys';
import { isMobileApp } from '@/lib/native/runtime';
import { useMobileHabits } from '../store/mobile-habit-store';
import { syncMobileHabits } from './sync-mobile-habits';

const EMPTY_HABITS: Habit[] = [];

export function useHabitList(type?: 'habit' | 'task') {
  const userId = useQueryIdentity();
  const local = useMobileHabits();
  const scope = `${userId}:${type}`;
  const [pagination, setPagination] = useState({ scope, limit: LIST_PAGE_SIZE });
  const limit = pagination.scope === scope ? pagination.limit : LIST_PAGE_SIZE;
  const localRows = useMemo(
    () =>
      local.habits
        .filter((habit) => !type || (habit.type ?? 'habit') === type)
        .toSorted((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id.localeCompare(b.id)),
    [local.habits, type],
  );
  const query = useInfiniteQuery({
    queryKey: ['habits', userId, 'infinite', type ?? 'all'],
    enabled: Boolean(userId) && !isMobileApp,
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => habitsService.list(pageParam, signal, type),
    getNextPageParam: (page) => page.nextPage,
  });
  return {
    ...query,
    habits: isMobileApp
      ? localRows.slice(0, limit)
      : (query.data?.pages.flatMap((page) => page.rows) ?? []),
    isLoaded: isMobileApp ? local.ready : !query.isPending,
    ...(isMobileApp
      ? {
          isError: local.hydrationError,
          isFetching: false,
          hasNextPage: localRows.length > limit,
          fetchNextPage: async () =>
            setPagination((previous) => ({
              scope,
              limit: (previous.scope === scope ? previous.limit : LIST_PAGE_SIZE) + LIST_PAGE_SIZE,
            })),
          refetch: syncMobileHabits,
        }
      : {}),
    loadError: query.isError ? 'Could not load habits. Please retry.' : null,
  };
}

export function useHabitDetail(id: string) {
  const userId = useQueryIdentity();
  const local = useMobileHabits();
  const query = useQuery({
    queryKey: habitKeys.detail(userId, id),
    enabled: Boolean(userId && id) && !isMobileApp,
    queryFn: ({ signal }) => habitsService.detail(id, signal),
  });
  return isMobileApp
    ? {
        ...query,
        data: local.habits.find((habit) => habit.id === id) ?? null,
        isPending: !local.ready,
        isLoading: !local.ready,
        isError: local.hydrationError,
        refetch: syncMobileHabits,
      }
    : query;
}

export function useHabitSummary(dates: string[], remindersOnly = false) {
  const userId = useQueryIdentity();
  const local = useMobileHabits();
  const localRows = useMemo(
    () => (remindersOnly ? local.habits.filter((habit) => habit.reminderTime) : local.habits),
    [local.habits, remindersOnly],
  );
  const query = useQuery({
    queryKey: ['habits', userId, 'summary', dates, remindersOnly],
    enabled: Boolean(userId) && !isMobileApp,
    queryFn: ({ signal }) => habitsService.summary(dates, remindersOnly, signal),
  });
  return {
    ...query,
    habits: isMobileApp ? localRows : (query.data ?? EMPTY_HABITS),
    isLoaded: isMobileApp ? local.ready : !query.isPending,
    ...(isMobileApp
      ? { isError: local.hydrationError, isFetching: false, refetch: syncMobileHabits }
      : {}),
    loadError: query.isError ? 'Could not load habits.' : null,
  };
}

export function useHabitReport() {
  const userId = useQueryIdentity();
  const local = useMobileHabits();
  const query = useQuery({
    queryKey: ['habits', userId, 'report'],
    enabled: Boolean(userId) && !isMobileApp,
    queryFn: async () => {
      const rows = await habitsService.fetchHabits();
      if (!rows) throw new Error('Could not load your habits.');
      return rows;
    },
  });
  return {
    ...query,
    habits: isMobileApp ? local.habits : (query.data ?? []),
    isLoaded: isMobileApp ? local.ready : !query.isPending,
    ...(isMobileApp
      ? { isError: local.hydrationError, isFetching: false, refetch: syncMobileHabits }
      : {}),
    loadError: query.isError ? 'Could not load habits.' : null,
  };
}

export function useTodayHabits(filters: HabitListFilter) {
  const userId = useQueryIdentity();
  const summary = useHabitSummary([filters.date]);
  const { date, status, hideCompleted, sortBy } = filters;
  const scope = JSON.stringify([userId, date, status, hideCompleted, sortBy]);
  const [pagination, setPagination] = useState({ scope, limit: LIST_PAGE_SIZE });
  const limit = pagination.scope === scope ? pagination.limit : LIST_PAGE_SIZE;
  // The date projection already contains every field used by today's cards and
  // dialogs. Mutations fetch the full record before saving its history.
  const filtered = useMemo(
    () => filterHabits(summary.habits, { date, status, hideCompleted, sortBy }),
    [summary.habits, date, status, hideCompleted, sortBy],
  );
  return {
    ...summary,
    habits: filtered.slice(0, limit),
    hasNextPage: filtered.length > limit,
    isFetchingNextPage: false,
    fetchNextPage: async () => {
      setPagination((previous) => ({
        scope,
        limit: (previous.scope === scope ? previous.limit : LIST_PAGE_SIZE) + LIST_PAGE_SIZE,
      }));
    },
  };
}
