export type SyncTarget =
  | 'habits'
  | 'user'
  | 'mood'
  | 'media'
  | 'gym'
  | 'budget'
  | 'wellbeing-store'
  | 'wellbeing-event'
  | 'goals'
  | 'savings'
  | 'relationship-funds';

type RealtimeTarget = {
  table: string;
  sync: SyncTarget;
  userScoped?: boolean;
};

export const REALTIME_TARGETS: RealtimeTarget[] = [
  { table: 'relationship_fund_transactions', sync: 'relationship-funds', userScoped: true },
  { table: 'savings_goals', sync: 'savings', userScoped: true },
  { table: 'savings_transactions', sync: 'savings', userScoped: true },
  { table: 'habits', sync: 'habits', userScoped: true },
  { table: 'custom_units', sync: 'habits', userScoped: true },
  { table: 'user_profiles', sync: 'user', userScoped: true },
  { table: 'mood_entries', sync: 'mood', userScoped: true },
  { table: 'media_items', sync: 'media', userScoped: true },
  { table: 'gym_plans', sync: 'gym', userScoped: true },
  { table: 'gym_custom_exercises', sync: 'gym', userScoped: true },
  { table: 'gym_body_metrics', sync: 'gym', userScoped: true },
  { table: 'workout_logs', sync: 'gym', userScoped: true },
  { table: 'current_budget', sync: 'budget', userScoped: true },
  { table: 'family_budgets', sync: 'budget', userScoped: true },
  { table: 'incomes', sync: 'budget', userScoped: true },
  { table: 'expenses', sync: 'budget', userScoped: true },
  { table: 'currency_exchanges', sync: 'budget', userScoped: true },
  { table: 'monthly_salary', sync: 'budget', userScoped: true },
  { table: 'budget_settings', sync: 'budget', userScoped: true },
  { table: 'loans', sync: 'budget', userScoped: true },
  { table: 'gold_holdings', sync: 'budget', userScoped: true },
  { table: 'goals', sync: 'goals', userScoped: true },
  { table: 'goal_settings', sync: 'goals', userScoped: true },
  { table: 'digital_wellbeing_profiles', sync: 'wellbeing-store', userScoped: true },
  { table: 'social_media_sessions', sync: 'wellbeing-store', userScoped: true },
  { table: 'social_media_urges', sync: 'wellbeing-store', userScoped: true },
  { table: 'digital_wellbeing_daily_usage', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_app_usage', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_app_limits', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_focus_sessions', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_focus_session_apps', sync: 'wellbeing-event' },
  { table: 'digital_wellbeing_challenges', sync: 'wellbeing-event' },
  { table: 'digital_wellbeing_user_challenges', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_settings', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_bedtime_settings', sync: 'wellbeing-event', userScoped: true },
  { table: 'digital_wellbeing_insights', sync: 'wellbeing-event', userScoped: true },
];
