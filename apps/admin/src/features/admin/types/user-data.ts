import { z } from 'zod';
import { accountSchema } from './index';

export const userDatasetKeys = [
  'habits',
  'custom_units',
  'habit_reminder_deliveries',
  'goals',
  'goal_settings',
  'mood_entries',
  'gym_plans',
  'workout_logs',
  'gym_body_metrics',
  'gym_custom_exercises',
  'workout_exercises',
  'current_budget',
  'incomes',
  'expenses',
  'monthly_salary',
  'family_budgets',
  'currency_exchanges',
  'loans',
  'gold_holdings',
  'savings_goals',
  'savings_transactions',
  'relationship_fund_transactions',
  'budget_settings',
  'digital_wellbeing_daily_usage',
  'digital_wellbeing_app_usage',
  'digital_wellbeing_app_limits',
  'digital_wellbeing_focus_sessions',
  'digital_wellbeing_focus_session_apps',
  'digital_wellbeing_user_challenges',
  'digital_wellbeing_insights',
  'digital_wellbeing_bedtime_settings',
  'digital_wellbeing_settings',
  'digital_wellbeing_profiles',
  'social_media_sessions',
  'social_media_urges',
  'media_items',
  'user_profiles',
] as const;

export const userDatasetSchema = z.enum(userDatasetKeys);
export type UserDataset = z.infer<typeof userDatasetSchema>;
export type DataValue =
  | string
  | number
  | boolean
  | null
  | DataValue[]
  | { [key: string]: DataValue };
export const dataValueSchema: z.ZodType<DataValue> = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(dataValueSchema),
    z.record(dataValueSchema),
  ]),
);
export const recordKeySchema = z
  .record(z.union([z.string().min(1).max(500), z.number().finite()]))
  .refine(
    (key) =>
      Object.keys(key).length >= 1 &&
      Object.keys(key).length <= 3 &&
      Object.keys(key).every((field) => /^[a-z_]+$/.test(field)),
    'Invalid record key.',
  );
export type RecordKey = z.infer<typeof recordKeySchema>;
export const userSummarySchema = z.object({
  account: accountSchema,
  datasets: z
    .array(
      z
        .object({
          key: userDatasetSchema,
          label: z.string(),
          group: z.string(),
          available: z.boolean(),
          count: z.number().int().nonnegative().nullable(),
        })
        .refine((item) => (item.available ? item.count !== null : item.count === null)),
    )
    .length(userDatasetKeys.length)
    .refine((items) => new Set(items.map((item) => item.key)).size === userDatasetKeys.length),
});
export type UserSummary = z.infer<typeof userSummarySchema>;
export const userDataParamsSchema = z.object({
  userId: z.string().uuid(),
  dataset: userDatasetSchema,
  page: z.number().int().min(1).max(100000),
});
export type UserDataParams = z.infer<typeof userDataParamsSchema>;
export const userRecordsSchema = z
  .object({
    items: z.array(z.object({ key: recordKeySchema, values: z.record(dataValueSchema) })).max(20),
    total: z.number().int().nonnegative(),
    fields: z.array(z.string()).min(1).max(8),
  })
  .refine(
    (page) =>
      new Set(page.fields).size === page.fields.length &&
      page.items.every((item) => page.fields.every((field) => Object.hasOwn(item.values, field))),
    'Incomplete record values.',
  );
export type UserRecord = z.infer<typeof userRecordsSchema>['items'][number];
export const userRecordSchema = z.record(dataValueSchema);
