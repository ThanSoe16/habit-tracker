import { z } from 'zod';
import {
  habitSettingsFieldsSchema,
  habitSettingsRowSchema,
  validateHabitSettings,
} from '@habit-tracker/habit-settings';

export const announcementFieldsSchema = habitSettingsFieldsSchema.extend({
  name: z.string().trim().min(1, 'Enter a habit name.').max(120),
  description: z.string().trim().min(1, 'Describe this habit for users.').max(3000),
  habitKind: z.enum(['build', 'quit']),
});
export const announcementSchema = announcementFieldsSchema.superRefine((value, context) => {
  validateHabitSettings(value, context);
  if (value.type === 'task' && value.habitKind !== 'build')
    context.addIssue({
      code: 'custom',
      path: ['habitKind'],
      message: 'One-time tasks do not have a build/quit direction.',
    });
});
export type AnnouncementType = AnnouncementValues['type'];
export const announcementRowSchema = habitSettingsRowSchema.extend({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string(),
  habit_kind: z.enum(['build', 'quit']),
  created_at: z.string(),
  status: z.enum(['draft', 'published']),
  published_at: z.string().nullable(),
  revision: z.number().int().positive(),
});
export type AnnouncementValues = z.infer<typeof announcementFieldsSchema>;
export type HabitAnnouncement = z.infer<typeof announcementRowSchema>;
export type AnnouncementPage = { items: HabitAnnouncement[]; total: number };

export function draftValues(habit: HabitAnnouncement): AnnouncementValues {
  return {
    type: habit.type,
    name: habit.name,
    description: habit.description,
    habitKind: habit.habit_kind,
    frequency: habit.frequency,
    repeatDays: habit.repeat_days,
    startDate: habit.start_date ?? '',
    specificDates: habit.type === 'task' ? [] : habit.specific_dates,
    unitType: habit.unit_type,
    goalValue: habit.goal_value ?? 1,
    timerMode: habit.timer_mode ?? 'down',
    timeUnit: habit.time_unit ?? 'min',
    unit: habit.unit ?? 'Count',
    endHabitEnabled: Boolean(habit.end_habit_date || habit.end_habit_days),
    endHabitMode: habit.end_habit_days ? 'days' : 'date',
    endHabitDate: habit.end_habit_date ?? '',
    endHabitDays: habit.end_habit_days ?? 365,
  };
}

export const invitationResponseCountsSchema = z
  .object({
    announcement_id: z.string().uuid(),
    total: z.number().int().nonnegative().safe(),
    accepted: z.number().int().nonnegative().safe(),
    rejected: z.number().int().nonnegative().safe(),
    pending: z.number().int().nonnegative().safe(),
  })
  .refine((counts) => counts.total === counts.accepted + counts.rejected + counts.pending);
export type InvitationResponseCounts = z.infer<typeof invitationResponseCountsSchema>;
