'use client';
import { useQuery } from '@tanstack/react-query';
import { useQueryIdentity } from '@/components/providers/query-provider';
import { accountService } from '@/lib/supabase/account-client';
import { requireIdentity } from '@/lib/supabase/require-identity';
import { createNotificationService } from './api';
import { notificationKeys } from './query-keys';

async function service(userId: string | null) {
  if (!userId) throw new Error('Sign in to see notifications.');
  await requireIdentity(userId);
  const { supabase, userId: currentId } = await accountService.getClient();
  if (currentId !== userId) throw new Error('Your session changed.');
  return createNotificationService(supabase, userId);
}
export function useNotifications(page: number) {
  const userId = useQueryIdentity();
  return useQuery({
    queryKey: notificationKeys.list(userId, page),
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => (await service(userId)).list(page, signal),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
export function useUnreadNotifications() {
  const userId = useQueryIdentity();
  return useQuery({
    queryKey: notificationKeys.unread(userId),
    enabled: Boolean(userId),
    queryFn: async ({ signal }) => (await service(userId)).unread(signal),
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
