'use client';
import { useQuery } from '@tanstack/react-query';
import { useAdmin } from '@/components/shared/admin-provider';
import { supabase } from '@/lib/supabase/client';
import { createAnnouncementService } from './api';
import { announcementKeys } from './query-keys';
import type { AnnouncementType } from '../types';

export function useAnnouncements(page: number, type: AnnouncementType) {
  const { userId } = useAdmin();
  return useQuery({
    queryKey: announcementKeys.list(userId, page, type),
    queryFn: ({ signal }) => createAnnouncementService(supabase, userId).list(page, type, signal),
  });
}

export function useInvitationResponseCounts(id: string) {
  const { userId } = useAdmin();
  return useQuery({
    queryKey: announcementKeys.responseCounts(userId, id),
    queryFn: ({ signal }) => createAnnouncementService(supabase, userId).responseCounts(id, signal),
    staleTime: 0,
    refetchOnMount: 'always',
    refetchInterval: 30_000,
    refetchIntervalInBackground: false,
  });
}
