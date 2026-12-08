'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountService } from '@/lib/supabase/account-client';
import { requireIdentity } from '@/lib/supabase/require-identity';
import { syncMobileHabits } from '@/features/habits/services/sync-mobile-habits';
import { habitsService } from '@/features/habits/services/supabase';
import { mobileHabits } from '@/features/habits/store/mobile-habit-store';
import { isMobileApp } from '@/lib/native/runtime';
import { habitKeys } from '@/features/habits/services/query-keys';
import { createNotificationService } from './api';
import { notificationKeys } from './query-keys';
import type { Invitation, InvitationDecision } from '../types';

type Input = { userId: string; id: string };
async function service(userId: string) {
  await requireIdentity(userId);
  const { supabase, userId: currentId } = await accountService.getClient();
  if (currentId !== userId) throw new Error('Your session changed.');
  return createNotificationService(supabase, userId);
}
export function useReadNotification() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, id }: Input) => (await service(userId)).read(id),
    retry: false,
    onSuccess: async (_, { userId }) => {
      await client.invalidateQueries({ queryKey: notificationKeys.scope(userId) });
    },
  });
}
export function useRespondToInvitation() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      id,
      decision,
      startDate,
    }: Input & { decision: InvitationDecision; startDate: string }) =>
      (await service(userId)).respond(id, decision, startDate),
    retry: false,
    onSuccess: async (saved: Invitation, { userId }) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: notificationKeys.scope(userId) }),
        ...(saved.status === 'accepted'
          ? [client.invalidateQueries({ queryKey: habitKeys.scope(userId) })]
          : []),
      ]);
      if (saved.status === 'accepted') {
        // Reuse the existing device merge and pending-write queue. Refresh failure
        // must not turn a committed acceptance into a failed write.
        try {
          await requireIdentity(userId);
          await syncMobileHabits();
          if (isMobileApp && saved.habit_id) {
            const habit = await habitsService.detail(saved.habit_id);
            await requireIdentity(userId);
            if (habit) await mobileHabits.acceptRemote(userId, habit, habit.id);
          }
        } catch {
          /* Existing sync UI offers retry. */
        }
      }
    },
  });
}
