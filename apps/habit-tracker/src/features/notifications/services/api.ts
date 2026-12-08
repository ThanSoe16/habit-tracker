import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@habit-tracker/database-types';
import { z } from 'zod';
import { habitSettingsColumns } from '@habit-tracker/habit-settings';
import { listPage, pageRange } from '@/lib/supabase/pagination';
import { invitationSchema, notificationSchema, type InvitationDecision } from '../types';

const columns = 'id,announcement_id,user_id,status,habit_id,read_at,responded_at,created_at';
export function createNotificationService(client: SupabaseClient<Database>, userId: string) {
  z.string().uuid().parse(userId);
  return {
    async list(page: number, signal: AbortSignal) {
      const range = pageRange(page);
      const result = listPage(
        await client
          .from('habit_invitations')
          .select(
            `${columns},habit_announcements(name,description,habit_kind,${habitSettingsColumns})`,
            { count: 'exact' },
          )
          .eq('user_id', userId)
          .order('created_at', { ascending: false })
          .order('id', { ascending: false })
          .range(...range)
          .abortSignal(signal),
        page,
      );
      return { ...result, rows: notificationSchema.array().parse(result.rows) };
    },
    async unread(signal: AbortSignal) {
      const { error, count } = await client
        .from('habit_invitations')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .is('read_at', null)
        .abortSignal(signal);
      if (error || count === null) throw new Error('Could not load notifications.');
      return count;
    },
    async read(id: string) {
      const { data, error } = await client.rpc('read_habit_invitation', {
        p_id: z.string().uuid().parse(id),
      });
      if (error) throw new Error('Could not mark this notification as read. Please retry.');
      return invitationSchema.parse(data);
    },
    async respond(id: string, decision: InvitationDecision, startDate: string) {
      const payload = z
        .object({
          id: z.string().uuid(),
          decision: z.enum(['accepted', 'rejected']),
          startDate: z.string().date(),
        })
        .parse({ id, decision, startDate });
      const { data, error } = await client.rpc('respond_habit_invitation', {
        p_id: payload.id,
        p_decision: payload.decision,
        p_start_date: payload.startDate,
      });
      if (error) throw new Error('Could not save your response. Please refresh and try again.');
      return invitationSchema.parse(data);
    },
  };
}
