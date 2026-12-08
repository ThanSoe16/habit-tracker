import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@habit-tracker/database-types';
import { z } from 'zod';
import { habitSettingsColumns } from '@habit-tracker/habit-settings';
import {
  announcementSchema,
  announcementRowSchema,
  invitationResponseCountsSchema,
  type AnnouncementValues,
  type AnnouncementType,
} from '../types';

export function createAnnouncementService(client: SupabaseClient<Database>, userId: string) {
  async function verifyIdentity() {
    const { data, error } = await client.auth.getSession();
    if (error || data.session?.user.id !== userId) throw new Error('Sign in again to continue.');
  }
  return {
    async responseCounts(id: string, signal: AbortSignal) {
      z.string().uuid().parse(id);
      await verifyIdentity();
      const { data, error } = await client
        .rpc('habit_invitation_response_counts', {
          p_id: id,
        })
        .abortSignal(signal);
      if (error) throw new Error('Could not load invitation responses. Please retry.');
      const result = invitationResponseCountsSchema.safeParse(data);
      if (!result.success || result.data.announcement_id !== id)
        throw new Error('The invitation response counts were incomplete. Please retry.');
      await verifyIdentity();
      return result.data;
    },
    async list(page: number, type: AnnouncementType, signal: AbortSignal) {
      z.number().int().min(1).max(100000).parse(page);
      z.enum(['habit', 'task']).parse(type);
      await verifyIdentity();
      const { data, error, count } = await client
        .from('habit_announcements')
        .select(
          `id,name,description,habit_kind,${habitSettingsColumns},created_at,status,published_at,revision`,
          {
            count: 'exact',
          },
        )
        .eq('type', type)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range((page - 1) * 20, page * 20 - 1)
        .abortSignal(signal);
      if (
        error ||
        data === null ||
        count === null ||
        data.length !== Math.min(20, Math.max(0, count - (page - 1) * 20))
      )
        throw new Error('Could not load habits and tasks. Please retry.');
      return { items: announcementRowSchema.array().parse(data), total: count };
    },
    async saveDraft(id: string, input: AnnouncementValues, revision?: number) {
      z.string().uuid().parse(id);
      const values = announcementSchema.parse(input);
      if (revision !== undefined) z.number().int().min(1).max(2147483646).parse(revision);
      await verifyIdentity();
      const { data, error } = await client.rpc('save_habit_draft', {
        p_id: id,
        p_expected_revision: revision,
        p_name: values.name,
        p_description: values.description,
        p_habit_kind: values.habitKind,
        p_frequency: values.frequency,
        p_repeat_days: values.repeatDays,
        p_settings: {
          type: values.type,
          start_date: values.startDate,
          specific_dates: values.type === 'task' ? [values.startDate] : values.specificDates,
          unit_type: values.unitType,
          goal_value: values.unitType === 'simple' ? null : values.goalValue,
          timer_mode: values.unitType === 'duration' ? values.timerMode : null,
          time_unit: values.unitType === 'time' ? values.timeUnit : null,
          unit: values.unitType === 'count' ? values.unit : null,
          end_habit_date:
            values.endHabitEnabled && values.endHabitMode === 'date' ? values.endHabitDate : null,
          end_habit_days:
            values.endHabitEnabled && values.endHabitMode === 'days' ? values.endHabitDays : null,
        },
      });
      if (error) {
        if (error.code === '40001' || error.code === '55000')
          throw new Error(
            'This item changed or was published. Refresh the table before editing again.',
          );
        throw new Error(
          'Could not confirm the draft save. Your input is kept; retry with the same details.',
        );
      }
      return announcementRowSchema
        .extend({ status: z.literal('draft'), published_at: z.null() })
        .parse(data);
    },
    async publish(id: string, revision: number) {
      z.string().uuid().parse(id);
      z.number().int().min(1).max(2147483646).parse(revision);
      await verifyIdentity();
      const { data, error } = await client.rpc('publish_habit_draft', {
        p_id: id,
        p_expected_revision: revision,
      });
      if (error) {
        if (error.code === '40001')
          throw new Error('This draft changed. Refresh the table and review it before publishing.');
        throw new Error('Could not confirm publication. Retry to safely confirm it.');
      }
      return announcementRowSchema
        .extend({
          status: z.literal('published'),
          published_at: z.string(),
          recipients: z.number().int().nonnegative(),
        })
        .parse(data);
    },
  };
}
