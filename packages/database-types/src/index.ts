export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      budget_settings: {
        Row: {
          default_currency: string
          id: string
          last_processed_month: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          default_currency?: string
          id?: string
          last_processed_month?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          default_currency?: string
          id?: string
          last_processed_month?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      currency_exchanges: {
        Row: {
          created_at: string | null
          date: string
          from_amount: number
          from_currency: string
          id: string
          rate: number | null
          title: string
          to_amount: number
          to_currency: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          date: string
          from_amount: number
          from_currency: string
          id: string
          rate?: number | null
          title: string
          to_amount: number
          to_currency: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          date?: string
          from_amount?: number
          from_currency?: string
          id?: string
          rate?: number | null
          title?: string
          to_amount?: number
          to_currency?: string
          user_id?: string
        }
        Relationships: []
      }
      current_budget: {
        Row: {
          balance: number
          currency: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          currency: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          balance?: number
          currency?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      custom_units: {
        Row: {
          created_at: string | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          name: string
          user_id?: string
        }
        Update: {
          created_at?: string | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      digital_wellbeing_app_limits: {
        Row: {
          app_identifier: string
          app_name: string
          created_at: string
          daily_limit_seconds: number
          id: string
          is_enabled: boolean
          updated_at: string
          user_id: string
          warning_before_seconds: number
        }
        ComputedFields: never
        Insert: {
          app_identifier: string
          app_name: string
          created_at?: string
          daily_limit_seconds: number
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id: string
          warning_before_seconds?: number
        }
        Update: {
          app_identifier?: string
          app_name?: string
          created_at?: string
          daily_limit_seconds?: number
          id?: string
          is_enabled?: boolean
          updated_at?: string
          user_id?: string
          warning_before_seconds?: number
        }
        Relationships: []
      }
      digital_wellbeing_app_usage: {
        Row: {
          app_icon_url: string | null
          app_identifier: string
          app_name: string
          category: string | null
          created_at: string
          id: string
          notification_count: number
          open_count: number
          updated_at: string
          usage_date: string
          usage_seconds: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_icon_url?: string | null
          app_identifier: string
          app_name: string
          category?: string | null
          created_at?: string
          id?: string
          notification_count?: number
          open_count?: number
          updated_at?: string
          usage_date: string
          usage_seconds?: number
          user_id: string
        }
        Update: {
          app_icon_url?: string | null
          app_identifier?: string
          app_name?: string
          category?: string | null
          created_at?: string
          id?: string
          notification_count?: number
          open_count?: number
          updated_at?: string
          usage_date?: string
          usage_seconds?: number
          user_id?: string
        }
        Relationships: []
      }
      digital_wellbeing_bedtime_settings: {
        Row: {
          active_days: number[]
          bedtime: string | null
          bedtime_reminder_enabled: boolean
          created_at: string
          grayscale_enabled: boolean
          id: string
          reduce_distracting_apps: boolean
          reduce_notifications: boolean
          updated_at: string
          user_id: string
          wake_time: string | null
        }
        ComputedFields: never
        Insert: {
          active_days?: number[]
          bedtime?: string | null
          bedtime_reminder_enabled?: boolean
          created_at?: string
          grayscale_enabled?: boolean
          id?: string
          reduce_distracting_apps?: boolean
          reduce_notifications?: boolean
          updated_at?: string
          user_id: string
          wake_time?: string | null
        }
        Update: {
          active_days?: number[]
          bedtime?: string | null
          bedtime_reminder_enabled?: boolean
          created_at?: string
          grayscale_enabled?: boolean
          id?: string
          reduce_distracting_apps?: boolean
          reduce_notifications?: boolean
          updated_at?: string
          user_id?: string
          wake_time?: string | null
        }
        Relationships: []
      }
      digital_wellbeing_challenges: {
        Row: {
          challenge_type: string
          created_at: string
          description: string | null
          duration_days: number | null
          id: string
          is_active: boolean
          target_unit: string | null
          target_value: number | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          challenge_type: string
          created_at?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_active?: boolean
          target_unit?: string | null
          target_value?: number | null
          title: string
          updated_at?: string
        }
        Update: {
          challenge_type?: string
          created_at?: string
          description?: string | null
          duration_days?: number | null
          id?: string
          is_active?: boolean
          target_unit?: string | null
          target_value?: number | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      digital_wellbeing_daily_usage: {
        Row: {
          app_limit_violations: number
          created_at: string
          focus_time_seconds: number
          id: string
          late_night_usage_seconds: number
          notification_count: number
          pickup_count: number
          screen_time_seconds: number
          updated_at: string
          usage_date: string
          user_id: string
          wellbeing_score: number | null
        }
        ComputedFields: never
        Insert: {
          app_limit_violations?: number
          created_at?: string
          focus_time_seconds?: number
          id?: string
          late_night_usage_seconds?: number
          notification_count?: number
          pickup_count?: number
          screen_time_seconds?: number
          updated_at?: string
          usage_date: string
          user_id: string
          wellbeing_score?: number | null
        }
        Update: {
          app_limit_violations?: number
          created_at?: string
          focus_time_seconds?: number
          id?: string
          late_night_usage_seconds?: number
          notification_count?: number
          pickup_count?: number
          screen_time_seconds?: number
          updated_at?: string
          usage_date?: string
          user_id?: string
          wellbeing_score?: number | null
        }
        Relationships: []
      }
      digital_wellbeing_focus_session_apps: {
        Row: {
          app_identifier: string
          app_name: string
          created_at: string
          focus_session_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          app_identifier: string
          app_name: string
          created_at?: string
          focus_session_id: string
          id?: string
        }
        Update: {
          app_identifier?: string
          app_name?: string
          created_at?: string
          focus_session_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_wellbeing_focus_session_apps_focus_session_id_fkey"
            columns: ["focus_session_id"]
            isOneToOne: false
            referencedRelation: "digital_wellbeing_focus_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      digital_wellbeing_focus_sessions: {
        Row: {
          completed_duration_seconds: number
          created_at: string
          ended_at: string | null
          id: string
          pause_count: number
          planned_duration_seconds: number
          started_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_duration_seconds?: number
          created_at?: string
          ended_at?: string | null
          id?: string
          pause_count?: number
          planned_duration_seconds: number
          started_at: string
          status: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_duration_seconds?: number
          created_at?: string
          ended_at?: string | null
          id?: string
          pause_count?: number
          planned_duration_seconds?: number
          started_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      digital_wellbeing_insights: {
        Row: {
          change_percent: number | null
          created_at: string
          id: string
          insight_date: string
          insight_type: string
          is_read: boolean
          message: string
          previous_value: number | null
          severity: string
          title: string
          user_id: string
          value: number | null
        }
        ComputedFields: never
        Insert: {
          change_percent?: number | null
          created_at?: string
          id?: string
          insight_date: string
          insight_type: string
          is_read?: boolean
          message: string
          previous_value?: number | null
          severity?: string
          title: string
          user_id: string
          value?: number | null
        }
        Update: {
          change_percent?: number | null
          created_at?: string
          id?: string
          insight_date?: string
          insight_type?: string
          is_read?: boolean
          message?: string
          previous_value?: number | null
          severity?: string
          title?: string
          user_id?: string
          value?: number | null
        }
        Relationships: []
      }
      digital_wellbeing_profiles: {
        Row: {
          daily_limit_minutes: number
          reminder_interval_minutes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          daily_limit_minutes?: number
          reminder_interval_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          daily_limit_minutes?: number
          reminder_interval_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      digital_wellbeing_settings: {
        Row: {
          allow_emergency_focus_break: boolean
          app_limit_warning_enabled: boolean
          created_at: string
          daily_focus_goal_seconds: number | null
          daily_pickup_goal: number | null
          daily_screen_time_goal_seconds: number | null
          daily_summary_enabled: boolean
          data_retention_days: number | null
          default_focus_duration_seconds: number
          excessive_usage_warning_enabled: boolean
          focus_notifications_enabled: boolean
          id: string
          monthly_report_enabled: boolean
          screen_time_warning_enabled: boolean
          updated_at: string
          user_id: string
          weekly_report_enabled: boolean
        }
        ComputedFields: never
        Insert: {
          allow_emergency_focus_break?: boolean
          app_limit_warning_enabled?: boolean
          created_at?: string
          daily_focus_goal_seconds?: number | null
          daily_pickup_goal?: number | null
          daily_screen_time_goal_seconds?: number | null
          daily_summary_enabled?: boolean
          data_retention_days?: number | null
          default_focus_duration_seconds?: number
          excessive_usage_warning_enabled?: boolean
          focus_notifications_enabled?: boolean
          id?: string
          monthly_report_enabled?: boolean
          screen_time_warning_enabled?: boolean
          updated_at?: string
          user_id: string
          weekly_report_enabled?: boolean
        }
        Update: {
          allow_emergency_focus_break?: boolean
          app_limit_warning_enabled?: boolean
          created_at?: string
          daily_focus_goal_seconds?: number | null
          daily_pickup_goal?: number | null
          daily_screen_time_goal_seconds?: number | null
          daily_summary_enabled?: boolean
          data_retention_days?: number | null
          default_focus_duration_seconds?: number
          excessive_usage_warning_enabled?: boolean
          focus_notifications_enabled?: boolean
          id?: string
          monthly_report_enabled?: boolean
          screen_time_warning_enabled?: boolean
          updated_at?: string
          user_id?: string
          weekly_report_enabled?: boolean
        }
        Relationships: []
      }
      digital_wellbeing_user_challenges: {
        Row: {
          challenge_id: string
          completed_at: string | null
          created_at: string
          current_value: number
          ended_at: string | null
          id: string
          started_at: string
          status: string
          target_value: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          challenge_id: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          target_value: number
          updated_at?: string
          user_id: string
        }
        Update: {
          challenge_id?: string
          completed_at?: string | null
          created_at?: string
          current_value?: number
          ended_at?: string | null
          id?: string
          started_at?: string
          status?: string
          target_value?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "digital_wellbeing_user_challenges_challenge_id_fkey"
            columns: ["challenge_id"]
            isOneToOne: false
            referencedRelation: "digital_wellbeing_challenges"
            referencedColumns: ["id"]
          },
        ]
      }
      expenses: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          currency: string
          date: string
          id: string
          note: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string | null
          currency?: string
          date: string
          id: string
          note?: string | null
          title: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          currency?: string
          date?: string
          id?: string
          note?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      family_budgets: {
        Row: {
          add_to_current_budget: boolean | null
          amount: number
          created_at: string | null
          currency: string
          date: string
          entry_id: string | null
          id: string
          note: string | null
          person: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          add_to_current_budget?: boolean | null
          amount: number
          created_at?: string | null
          currency?: string
          date: string
          entry_id?: string | null
          id: string
          note?: string | null
          person: string
          type?: string
          user_id?: string
        }
        Update: {
          add_to_current_budget?: boolean | null
          amount?: number
          created_at?: string | null
          currency?: string
          date?: string
          entry_id?: string | null
          id?: string
          note?: string | null
          person?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      goal_settings: {
        Row: {
          show_completed_on_home: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          show_completed_on_home?: boolean
          user_id?: string
        }
        Update: {
          show_completed_on_home?: boolean
          user_id?: string
        }
        Relationships: []
      }
      goals: {
        Row: {
          completed_at: string | null
          completion_note: string
          created_at: string
          currency: string
          energy_score: number | null
          id: string
          places: string[]
          savings: NonNullable<Json>
          status: string
          sub_ideas: NonNullable<Json>
          target_amount: number | null
          target_date: string | null
          title: string
          updated_at: string
          user_id: string
          why: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completion_note?: string
          created_at?: string
          currency: string
          energy_score?: number | null
          id: string
          places?: string[]
          savings?: NonNullable<Json>
          status?: string
          sub_ideas?: NonNullable<Json>
          target_amount?: number | null
          target_date?: string | null
          title: string
          updated_at?: string
          user_id?: string
          why?: string
        }
        Update: {
          completed_at?: string | null
          completion_note?: string
          created_at?: string
          currency?: string
          energy_score?: number | null
          id?: string
          places?: string[]
          savings?: NonNullable<Json>
          status?: string
          sub_ideas?: NonNullable<Json>
          target_amount?: number | null
          target_date?: string | null
          title?: string
          updated_at?: string
          user_id?: string
          why?: string
        }
        Relationships: []
      }
      gold_holdings: {
        Row: {
          buy_price: number
          created_at: string | null
          currency: string
          id: string
          kyat: number
          note: string | null
          pae: number
          purchase_date: string
          sell_price: number | null
          sold_date: string | null
          status: string
          updated_at: string | null
          user_id: string
          yway: number
        }
        ComputedFields: never
        Insert: {
          buy_price: number
          created_at?: string | null
          currency?: string
          id: string
          kyat?: number
          note?: string | null
          pae?: number
          purchase_date: string
          sell_price?: number | null
          sold_date?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
          yway?: number
        }
        Update: {
          buy_price?: number
          created_at?: string | null
          currency?: string
          id?: string
          kyat?: number
          note?: string | null
          pae?: number
          purchase_date?: string
          sell_price?: number | null
          sold_date?: string | null
          status?: string
          updated_at?: string | null
          user_id?: string
          yway?: number
        }
        Relationships: []
      }
      gym_body_metrics: {
        Row: {
          activity_level: string | null
          body_fat_pct: number | null
          created_at: string | null
          dob: string | null
          fitness_goal: string | null
          gender: string | null
          height_cm: number | null
          id: string
          logged_at: string
          muscle_mass_kg: number | null
          notes: string | null
          target_weight_kg: number | null
          updated_at: string | null
          user_id: string
          weight_kg: number
        }
        ComputedFields: never
        Insert: {
          activity_level?: string | null
          body_fat_pct?: number | null
          created_at?: string | null
          dob?: string | null
          fitness_goal?: string | null
          gender?: string | null
          height_cm?: number | null
          id?: string
          logged_at?: string
          muscle_mass_kg?: number | null
          notes?: string | null
          target_weight_kg?: number | null
          updated_at?: string | null
          user_id?: string
          weight_kg: number
        }
        Update: {
          activity_level?: string | null
          body_fat_pct?: number | null
          created_at?: string | null
          dob?: string | null
          fitness_goal?: string | null
          gender?: string | null
          height_cm?: number | null
          id?: string
          logged_at?: string
          muscle_mass_kg?: number | null
          notes?: string | null
          target_weight_kg?: number | null
          updated_at?: string | null
          user_id?: string
          weight_kg?: number
        }
        Relationships: []
      }
      gym_custom_exercises: {
        Row: {
          category: string
          created_at: string | null
          default_reps: string | null
          default_sets: number | null
          id: string
          image_url: string | null
          is_custom: boolean | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string | null
          default_reps?: string | null
          default_sets?: number | null
          id: string
          image_url?: string | null
          is_custom?: boolean | null
          name: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string | null
          default_reps?: string | null
          default_sets?: number | null
          id?: string
          image_url?: string | null
          is_custom?: boolean | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      gym_plans: {
        Row: {
          day_index: number
          day_name: string
          exercises: Json | null
          is_rest_day: boolean | null
          title: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          day_index: number
          day_name: string
          exercises?: Json | null
          is_rest_day?: boolean | null
          title: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          day_index?: number
          day_name?: string
          exercises?: Json | null
          is_rest_day?: boolean | null
          title?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      habit_announcements: {
        Row: {
          created_at: string
          created_by: string | null
          description: string
          end_habit_date: string | null
          end_habit_days: number | null
          frequency: string
          goal_value: number | null
          habit_kind: string
          id: string
          name: string
          published_at: string | null
          repeat_days: number[]
          revision: number
          specific_dates: string[]
          start_date: string | null
          status: string
          time_unit: string | null
          timer_mode: string | null
          type: string
          unit: string | null
          unit_type: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          description: string
          end_habit_date?: string | null
          end_habit_days?: number | null
          frequency: string
          goal_value?: number | null
          habit_kind: string
          id: string
          name: string
          published_at?: string | null
          repeat_days?: number[]
          revision?: number
          specific_dates?: string[]
          start_date?: string | null
          status?: string
          time_unit?: string | null
          timer_mode?: string | null
          type?: string
          unit?: string | null
          unit_type?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          description?: string
          end_habit_date?: string | null
          end_habit_days?: number | null
          frequency?: string
          goal_value?: number | null
          habit_kind?: string
          id?: string
          name?: string
          published_at?: string | null
          repeat_days?: number[]
          revision?: number
          specific_dates?: string[]
          start_date?: string | null
          status?: string
          time_unit?: string | null
          timer_mode?: string | null
          type?: string
          unit?: string | null
          unit_type?: string
        }
        Relationships: []
      }
      habit_invitations: {
        Row: {
          announcement_id: string
          created_at: string
          habit_id: string | null
          id: string
          read_at: string | null
          responded_at: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          announcement_id: string
          created_at?: string
          habit_id?: string | null
          id?: string
          read_at?: string | null
          responded_at?: string | null
          status?: string
          user_id: string
        }
        Update: {
          announcement_id?: string
          created_at?: string
          habit_id?: string | null
          id?: string
          read_at?: string | null
          responded_at?: string | null
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_invitations_announcement_id_fkey"
            columns: ["announcement_id"]
            isOneToOne: false
            referencedRelation: "habit_announcements"
            referencedColumns: ["id"]
          },
        ]
      }
      habit_reminder_deliveries: {
        Row: {
          created_at: string
          habit_id: string
          id: string
          reminder_date: string
          scheduled_time: string
          sent_at: string | null
          snooze_sent_at: string | null
          snoozed_until: string | null
          subscription_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          habit_id: string
          id?: string
          reminder_date: string
          scheduled_time: string
          sent_at?: string | null
          snooze_sent_at?: string | null
          snoozed_until?: string | null
          subscription_id: string
          user_id?: string
        }
        Update: {
          created_at?: string
          habit_id?: string
          id?: string
          reminder_date?: string
          scheduled_time?: string
          sent_at?: string | null
          snooze_sent_at?: string | null
          snoozed_until?: string | null
          subscription_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "habit_reminder_deliveries_habit_id_fkey"
            columns: ["habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_reminder_deliveries_subscription_id_fkey"
            columns: ["subscription_id"]
            isOneToOne: false
            referencedRelation: "push_subscriptions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "habit_reminder_deliveries_user_id_habit_id_fkey"
            columns: ["user_id", "habit_id"]
            isOneToOne: false
            referencedRelation: "habits"
            referencedColumns: ["user_id", "id"]
          },
          {
            foreignKeyName: "habit_reminder_deliveries_user_id_subscription_id_fkey"
            columns: ["user_id", "subscription_id"]
            isOneToOne: false
            referencedRelation: "push_subscriptions"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      habits: {
        Row: {
          color: string
          created_at: string | null
          emoji: string | null
          end_date: string | null
          end_habit_date: string | null
          end_habit_days: number | null
          frequency: string
          goal_value: number | null
          habit_kind: string
          history: Json | null
          id: string
          name: string
          reminder_snooze_minutes: number
          reminder_time: string | null
          repeat_days: Json | null
          sort_order: number | null
          specific_dates: Json | null
          start_date: string | null
          streak: number | null
          time_of_day: string | null
          time_unit: string | null
          timer_mode: string | null
          type: string | null
          unit: string | null
          unit_type: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string | null
          emoji?: string | null
          end_date?: string | null
          end_habit_date?: string | null
          end_habit_days?: number | null
          frequency?: string
          goal_value?: number | null
          habit_kind?: string
          history?: Json | null
          id: string
          name: string
          reminder_snooze_minutes?: number
          reminder_time?: string | null
          repeat_days?: Json | null
          sort_order?: number | null
          specific_dates?: Json | null
          start_date?: string | null
          streak?: number | null
          time_of_day?: string | null
          time_unit?: string | null
          timer_mode?: string | null
          type?: string | null
          unit?: string | null
          unit_type?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          color?: string
          created_at?: string | null
          emoji?: string | null
          end_date?: string | null
          end_habit_date?: string | null
          end_habit_days?: number | null
          frequency?: string
          goal_value?: number | null
          habit_kind?: string
          history?: Json | null
          id?: string
          name?: string
          reminder_snooze_minutes?: number
          reminder_time?: string | null
          repeat_days?: Json | null
          sort_order?: number | null
          specific_dates?: Json | null
          start_date?: string | null
          streak?: number | null
          time_of_day?: string | null
          time_unit?: string | null
          timer_mode?: string | null
          type?: string | null
          unit?: string | null
          unit_type?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      incomes: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          currency: string
          date: string
          id: string
          note: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string | null
          currency?: string
          date: string
          id: string
          note?: string | null
          title: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          currency?: string
          date?: string
          id?: string
          note?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      loans: {
        Row: {
          amount: number
          created_at: string | null
          currency: string
          date: string
          due_date: string | null
          id: string
          note: string | null
          person_name: string
          repaid_amount: number | null
          status: string
          type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string | null
          currency: string
          date: string
          due_date?: string | null
          id: string
          note?: string | null
          person_name: string
          repaid_amount?: number | null
          status?: string
          type: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string | null
          currency?: string
          date?: string
          due_date?: string | null
          id?: string
          note?: string | null
          person_name?: string
          repaid_amount?: number | null
          status?: string
          type?: string
          user_id?: string
        }
        Relationships: []
      }
      media_items: {
        Row: {
          created_at: string | null
          data_url: string
          duration: number | null
          file_size: number | null
          id: string
          mime_type: string
          thumbnail_url: string | null
          title: string
          type: string
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          data_url: string
          duration?: number | null
          file_size?: number | null
          id?: string
          mime_type: string
          thumbnail_url?: string | null
          title: string
          type: string
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          created_at?: string | null
          data_url?: string
          duration?: number | null
          file_size?: number | null
          id?: string
          mime_type?: string
          thumbnail_url?: string | null
          title?: string
          type?: string
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      monthly_salary: {
        Row: {
          amount: number
          category: string
          created_at: string | null
          currency: string
          disabled_reason: string | null
          id: string
          is_enabled: boolean
          note: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          category?: string
          created_at?: string | null
          currency?: string
          disabled_reason?: string | null
          id: string
          is_enabled?: boolean
          note?: string | null
          title: string
          user_id?: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string | null
          currency?: string
          disabled_reason?: string | null
          id?: string
          is_enabled?: boolean
          note?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      mood_entries: {
        Row: {
          date_key: string
          emoji: string
          label: string
          mood: string
          note: string | null
          tag: string | null
          timestamp: string | null
          updated_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          date_key: string
          emoji: string
          label: string
          mood: string
          note?: string | null
          tag?: string | null
          timestamp?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Update: {
          date_key?: string
          emoji?: string
          label?: string
          mood?: string
          note?: string | null
          tag?: string | null
          timestamp?: string | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      portal_admins: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      portal_audit_logs: {
        Row: {
          action: string
          actor_id: string
          completed_at: string | null
          created_at: string
          id: string
          status: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          completed_at?: string | null
          created_at?: string
          id?: string
          status?: string
          target_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string
          completed_at?: string | null
          created_at?: string
          id?: string
          status?: string
          target_id?: string | null
        }
        Relationships: []
      }
      portal_contact_messages: {
        Row: {
          completed_at: string | null
          created_at: string
          email: string
          id: string
          message: string
          name: string
          status: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          email: string
          id: string
          message: string
          name: string
          status?: string
          topic: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          email?: string
          id?: string
          message?: string
          name?: string
          status?: string
          topic?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          action_token: string
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action_token?: string
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Update: {
          action_token?: string
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      relationship_fund_transactions: {
        Row: {
          amount: number
          created_at: string
          date: string
          id: string
          kind: string
          money_source: string
          note: string
          person: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          date: string
          id?: string
          kind: string
          money_source: string
          note?: string
          person?: string | null
          title: string
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          date?: string
          id?: string
          kind?: string
          money_source?: string
          note?: string
          person?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      savings_goals: {
        Row: {
          balance: number
          created_at: string
          currency: string
          id: string
          name: string
          note: string
          target_amount: number | null
          target_reached_at: string | null
          unlock_date: string | null
          unlock_rule: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance?: number
          created_at?: string
          currency: string
          id: string
          name: string
          note?: string
          target_amount?: number | null
          target_reached_at?: string | null
          unlock_date?: string | null
          unlock_rule: string
          user_id?: string
        }
        Update: {
          balance?: number
          created_at?: string
          currency?: string
          id?: string
          name?: string
          note?: string
          target_amount?: number | null
          target_reached_at?: string | null
          unlock_date?: string | null
          unlock_rule?: string
          user_id?: string
        }
        Relationships: []
      }
      savings_transactions: {
        Row: {
          amount: number
          created_at: string
          goal_id: string
          id: string
          kind: string
          note: string
          person: string
          to_budget: boolean
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          goal_id: string
          id: string
          kind: string
          note?: string
          person?: string
          to_budget?: boolean
          user_id?: string
        }
        Update: {
          amount?: number
          created_at?: string
          goal_id?: string
          id?: string
          kind?: string
          note?: string
          person?: string
          to_budget?: boolean
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "savings_transactions_user_id_goal_id_fkey"
            columns: ["user_id", "goal_id"]
            isOneToOne: false
            referencedRelation: "savings_goals"
            referencedColumns: ["user_id", "id"]
          },
        ]
      }
      social_media_sessions: {
        Row: {
          created_at: string
          duration_seconds: number
          ended_at: string
          id: string
          platform: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duration_seconds: number
          ended_at: string
          id: string
          platform: string
          started_at: string
          user_id: string
        }
        Update: {
          created_at?: string
          duration_seconds?: number
          ended_at?: string
          id?: string
          platform?: string
          started_at?: string
          user_id?: string
        }
        Relationships: []
      }
      social_media_urges: {
        Row: {
          created_at: string
          id: string
          outcome: string
          platform: string
          trigger: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
          outcome: string
          platform: string
          trigger: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          outcome?: string
          platform?: string
          trigger?: string
          user_id?: string
        }
        Relationships: []
      }
      user_profiles: {
        Row: {
          appearance_settings: Json | null
          avatar_emoji: string | null
          custom_ringtone_url: string | null
          daily_reminder_time: string | null
          gym_settings: Json | null
          home_settings: Json | null
          id: string
          joined_at: string | null
          mood_settings: Json | null
          name: string
          reminders_enabled: boolean | null
          ringtone: string | null
          theme: string | null
          updated_at: string | null
          user_id: string
          vibration_enabled: boolean | null
        }
        ComputedFields: never
        Insert: {
          appearance_settings?: Json | null
          avatar_emoji?: string | null
          custom_ringtone_url?: string | null
          daily_reminder_time?: string | null
          gym_settings?: Json | null
          home_settings?: Json | null
          id?: string
          joined_at?: string | null
          mood_settings?: Json | null
          name?: string
          reminders_enabled?: boolean | null
          ringtone?: string | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string
          vibration_enabled?: boolean | null
        }
        Update: {
          appearance_settings?: Json | null
          avatar_emoji?: string | null
          custom_ringtone_url?: string | null
          daily_reminder_time?: string | null
          gym_settings?: Json | null
          home_settings?: Json | null
          id?: string
          joined_at?: string | null
          mood_settings?: Json | null
          name?: string
          reminders_enabled?: boolean | null
          ringtone?: string | null
          theme?: string | null
          updated_at?: string | null
          user_id?: string
          vibration_enabled?: boolean | null
        }
        Relationships: []
      }
      workout_exercises: {
        Row: {
          category: string
          created_at: string
          default_reps: string | null
          default_sets: number | null
          id: string
          image_url: string | null
          is_custom: boolean | null
          name: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          default_reps?: string | null
          default_sets?: number | null
          id?: string
          image_url?: string | null
          is_custom?: boolean | null
          name: string
          user_id?: string
        }
        Update: {
          category?: string
          created_at?: string
          default_reps?: string | null
          default_sets?: number | null
          id?: string
          image_url?: string | null
          is_custom?: boolean | null
          name?: string
          user_id?: string
        }
        Relationships: []
      }
      workout_logs: {
        Row: {
          date_key: string
          updated_at: string | null
          user_id: string
          workout_data: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          date_key: string
          updated_at?: string | null
          user_id?: string
          workout_data: NonNullable<Json>
        }
        Update: {
          date_key?: string
          updated_at?: string | null
          user_id?: string
          workout_data?: NonNullable<Json>
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      account_is_active: { Args: Record<PropertyKey, never>; Returns: boolean }
      create_savings_goal: {
        Args: {
          p_currency: string
          p_id: string
          p_name: string
          p_note: string
          p_target_amount: number
          p_unlock_date: string
          p_unlock_rule: string
        }
        Returns: {
          balance: number
          created_at: string
          currency: string
          id: string
          name: string
          note: string
          target_amount: number | null
          target_reached_at: string | null
          unlock_date: string | null
          unlock_rule: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "savings_goals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      habit_invitation_response_counts: {
        Args: { p_id: string }
        Returns: Json
      }
      is_portal_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      portal_accounts: {
        Args: { p_page?: number; p_search?: string; p_status?: string }
        Returns: Json
      }
      portal_archive_contact: {
        Args: {
          p_email: string
          p_id: string
          p_message: string
          p_name: string
          p_topic: string
        }
        Returns: string
      }
      portal_audit: {
        Args: { p_page?: number; p_search?: string; p_status?: string }
        Returns: Json
      }
      portal_complete_contact: {
        Args: { p_id: string; p_status: string }
        Returns: undefined
      }
      portal_finish_action: {
        Args: { p_id: string; p_status: string; p_target?: string }
        Returns: undefined
      }
      portal_message: { Args: { p_id: string }; Returns: Json }
      portal_messages: {
        Args: { p_page?: number; p_search?: string; p_status?: string }
        Returns: Json
      }
      portal_overview: { Args: Record<PropertyKey, never>; Returns: Json }
      portal_prepare_action: {
        Args: { p_action: string; p_actor: string; p_target?: string }
        Returns: string
      }
      portal_user_record: {
        Args: { p_dataset: string; p_key: Json; p_user_id: string }
        Returns: Json
      }
      portal_user_records: {
        Args: { p_dataset: string; p_page?: number; p_user_id: string }
        Returns: Json
      }
      portal_user_summary: { Args: { p_user_id: string }; Returns: Json }
      publish_habit: {
        Args: {
          p_description: string
          p_frequency: string
          p_habit_kind: string
          p_id: string
          p_name: string
          p_repeat_days: number[]
          p_settings?: Json
        }
        Returns: Json
      }
      publish_habit_draft: {
        Args: { p_expected_revision: number; p_id: string }
        Returns: Json
      }
      read_habit_invitation: { Args: { p_id: string }; Returns: Json }
      record_savings_transaction: {
        Args: {
          p_amount: number
          p_goal_id: string
          p_id: string
          p_kind: string
          p_note: string
          p_person: string
          p_to_budget: boolean
        }
        Returns: {
          balance: number
          created_at: string
          currency: string
          id: string
          name: string
          note: string
          target_amount: number | null
          target_reached_at: string | null
          unlock_date: string | null
          unlock_rule: string
          user_id: string
        }
        SetofOptions: {
          from: "*"
          to: "savings_goals"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      respond_habit_invitation: {
        Args: { p_decision: string; p_id: string; p_start_date: string }
        Returns: Json
      }
      save_habit_draft: {
        Args: {
          p_description: string
          p_expected_revision?: number
          p_frequency: string
          p_habit_kind: string
          p_id: string
          p_name: string
          p_repeat_days: number[]
          p_settings: Json
        }
        Returns: Json
      }
      seed_digital_wellbeing_defaults: {
        Args: { target_user_id: string }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
