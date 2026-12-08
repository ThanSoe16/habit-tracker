import { z } from 'zod';
import { habitSettingsRowSchema } from '@habit-tracker/habit-settings';

export const invitationSchema = z.object({
  id: z.string().uuid(),
  announcement_id: z.string().uuid(),
  user_id: z.string().uuid(),
  status: z.enum(['pending', 'accepted', 'rejected']),
  habit_id: z.string().nullable(),
  read_at: z.string().nullable(),
  responded_at: z.string().nullable(),
  created_at: z.string(),
});
export const notificationSchema = invitationSchema.extend({
  habit_announcements: habitSettingsRowSchema.extend({
    name: z.string(),
    description: z.string(),
    habit_kind: z.enum(['build', 'quit']),
  }),
});
export type HabitNotification = z.infer<typeof notificationSchema>;
export type Invitation = z.infer<typeof invitationSchema>;
export type InvitationDecision = 'accepted' | 'rejected';
