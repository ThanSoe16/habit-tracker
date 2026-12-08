'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase/client';
import { createAnnouncementService } from './api';
import { announcementKeys } from './query-keys';
import type { AnnouncementPage, AnnouncementValues, HabitAnnouncement } from '../types';

function useRefreshAnnouncements() {
  const client = useQueryClient();
  return async (saved: HabitAnnouncement, userId: string) => {
    client.setQueriesData<AnnouncementPage>(
      { queryKey: announcementKeys.lists(userId) },
      (page) =>
        page && {
          ...page,
          items: page.items.map((item) => (item.id === saved.id ? saved : item)),
        },
    );
    await client.invalidateQueries({ queryKey: announcementKeys.scope(userId) });
  };
}

export function useSaveHabitDraft() {
  const refresh = useRefreshAnnouncements();
  return useMutation({
    mutationFn: ({
      userId,
      id,
      values,
      revision,
    }: {
      userId: string;
      id: string;
      values: AnnouncementValues;
      revision?: number;
    }) => createAnnouncementService(supabase, userId).saveDraft(id, values, revision),
    retry: false,
    onSuccess: (saved, { userId }) => refresh(saved, userId),
  });
}

export function usePublishHabit() {
  const refresh = useRefreshAnnouncements();
  return useMutation({
    mutationFn: ({ userId, id, revision }: { userId: string; id: string; revision: number }) =>
      createAnnouncementService(supabase, userId).publish(id, revision),
    retry: false,
    onSuccess: (saved, { userId }) => refresh(saved, userId),
  });
}
