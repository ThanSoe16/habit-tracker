import { z } from 'zod';

export const habitSettingsFieldsSchema = z.object({
  type: z.enum(['habit', 'task']),
  startDate: z.string().date('Choose a valid start date.'),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'specific']),
  repeatDays: z.array(z.number().int().min(0).max(31)).max(31),
  specificDates: z.array(z.string().date()).max(366),
  unitType: z.enum(['simple', 'duration', 'time', 'count']),
  goalValue: z.number().finite().min(1, 'Enter a target of at least 1.'),
  timerMode: z.enum(['down', 'up']),
  timeUnit: z.enum(['hr', 'min', 'sec']),
  unit: z.string().trim().max(80),
  endHabitEnabled: z.boolean(),
  endHabitMode: z.enum(['date', 'days']),
  endHabitDate: z.string(),
  endHabitDays: z.number().int().min(1, 'Duration must be at least 1 day.').max(2147483647),
});
export type HabitSettingsValues = z.infer<typeof habitSettingsFieldsSchema>;

export function validateHabitSettings(value: HabitSettingsValues, context: z.RefinementCtx) {
  const issue = (path: keyof HabitSettingsValues, message: string) =>
    context.addIssue({ code: 'custom', path: [path], message });
  if (value.type === 'task') {
    if (value.frequency !== 'specific' || value.repeatDays.length || value.specificDates.length)
      issue('frequency', 'A one-time task uses its task date without a repeat schedule.');
    if (value.unitType !== 'simple') issue('unitType', 'One-time tasks use simple completion.');
    if (value.endHabitEnabled)
      issue('endHabitEnabled', 'One-time tasks use their single task date.');
    return;
  }
  if (value.endHabitEnabled) {
    const endDate =
      value.endHabitMode === 'date'
        ? value.endHabitDate
        : calculateEndDate(value.startDate, value.endHabitDays);
    if (!z.string().date().safeParse(endDate).success)
      issue(
        value.endHabitMode === 'date' ? 'endHabitDate' : 'endHabitDays',
        'Choose a valid end condition.',
      );
    else if (endDate < value.startDate)
      issue('endHabitDate', 'End date must be on or after the start date.');
    else if (value.specificDates.some((date) => date > endDate))
      issue('specificDates', 'Specific dates must be on or before the end date.');
  }
  if (value.frequency === 'daily' || value.frequency === 'weekly') {
    if (!value.repeatDays.length || value.repeatDays.some((day) => day > 6))
      issue('repeatDays', 'Choose at least one weekday.');
  } else if (value.frequency === 'monthly') {
    if (!value.repeatDays.length || value.repeatDays.some((day) => day < 1))
      issue('repeatDays', 'Choose at least one day of the month.');
  } else {
    if (value.repeatDays.length) issue('repeatDays', 'Specific dates do not use repeat days.');
    if (!value.specificDates.length) issue('specificDates', 'Choose at least one date.');
    if (value.specificDates.some((date) => date < value.startDate))
      issue('specificDates', 'Specific dates must be on or after the start date.');
  }
  if (new Set(value.repeatDays).size !== value.repeatDays.length)
    issue('repeatDays', 'Choose each day only once.');
  if (new Set(value.specificDates).size !== value.specificDates.length)
    issue('specificDates', 'Choose each date only once.');
  if (value.frequency !== 'specific' && value.specificDates.length)
    issue('specificDates', 'Use specific dates only with the Specific Dates schedule.');
  if (value.unitType === 'count' && !value.unit) issue('unit', 'Enter a count unit.');
}

export const habitSettingsSchema = habitSettingsFieldsSchema.superRefine(validateHabitSettings);

// Row contract shared by admin publication previews and recipient invitations.
export const habitSettingsRowSchema = z.object({
  type: z.enum(['habit', 'task']),
  frequency: z.enum(['daily', 'weekly', 'monthly', 'specific']),
  repeat_days: z.array(z.number().int().min(0).max(31)),
  start_date: z.string().date().nullable(),
  specific_dates: z.array(z.string().date()),
  unit_type: z.enum(['simple', 'duration', 'time', 'count']),
  goal_value: z.number().positive().nullable(),
  timer_mode: z.enum(['down', 'up']).nullable(),
  time_unit: z.enum(['hr', 'min', 'sec']).nullable(),
  unit: z.string().nullable(),
  end_habit_date: z.string().date().nullable(),
  end_habit_days: z.number().int().positive().nullable(),
});
export type HabitSettingsRow = z.infer<typeof habitSettingsRowSchema>;
export const habitSettingsColumns =
  'type,frequency,repeat_days,start_date,specific_dates,unit_type,goal_value,timer_mode,time_unit,unit,end_habit_date,end_habit_days';

/** Calendar-day arithmetic is timezone independent; the start date is day 1. */
export function calculateEndDate(startDate: string, days: number): string {
  if (!z.string().date().safeParse(startDate).success || !Number.isInteger(days) || days < 1)
    return '';
  const end = new Date(`${startDate}T00:00:00Z`);
  end.setUTCDate(end.getUTCDate() + days - 1);
  if (!Number.isFinite(end.getTime()) || end.getUTCFullYear() > 9999 || end.getUTCFullYear() < 1)
    return '';
  return end.toISOString().slice(0, 10);
}

export function calculateDurationDays(startDate: string, endDate: string): number {
  if (![startDate, endDate].every((date) => z.string().date().safeParse(date).success)) return 0;
  return (Date.parse(`${endDate}T00:00:00Z`) - Date.parse(`${startDate}T00:00:00Z`)) / 86400000 + 1;
}

export function describeHabitEndCondition(settings: HabitSettingsRow): string {
  if (settings.end_habit_date) return `Ends on ${settings.end_habit_date}`;
  if (settings.end_habit_days) {
    const end = settings.start_date
      ? calculateEndDate(settings.start_date, settings.end_habit_days)
      : '';
    return `${settings.end_habit_days} calendar ${settings.end_habit_days === 1 ? 'day' : 'days'}${end ? ` · Ends on ${end}` : ''}`;
  }
  return 'No end condition';
}

export function describeHabitSchedule(settings: HabitSettingsRow): string {
  if (settings.type === 'task')
    return `One-time on ${settings.start_date ?? 'the acceptance date'}`;
  if (settings.frequency === 'specific')
    return `Specific dates: ${settings.specific_dates.join(', ')}`;
  if (settings.frequency === 'monthly') return `Monthly on days ${settings.repeat_days.join(', ')}`;
  if (
    settings.repeat_days.length === 7 ||
    (settings.frequency === 'daily' && !settings.repeat_days.length)
  )
    return 'Every day';
  return settings.repeat_days
    .map((day) => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day])
    .join(', ');
}

export function describeHabitMeasurement(settings: HabitSettingsRow): string {
  if (settings.unit_type === 'simple') return 'Yes / No · Done / Undone + Remark';
  if (settings.unit_type === 'duration')
    return `Duration · ${settings.goal_value} minutes · ${settings.timer_mode === 'up' ? 'Count Up' : 'Count Down'}`;
  if (settings.unit_type === 'time')
    return `Time · ${settings.goal_value} ${{ hr: 'hours', min: 'minutes', sec: 'seconds' }[settings.time_unit ?? 'min']}`;
  return `Count · ${settings.goal_value} ${settings.unit}`;
}
