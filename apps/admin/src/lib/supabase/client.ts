import { createClient } from '@supabase/supabase-js';
import type { Database } from '@habit-tracker/database-types';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
export const configured = Boolean(url && key);

// Same Supabase browser-session lifecycle as Habit Tracker. The storage namespace
// isolates this app on localhost; credentials are managed only by supabase-js.
export const supabase = createClient<Database>(
  url || 'https://placeholder.supabase.co',
  key || 'placeholder',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
      storageKey: 'habit-admin-auth',
    },
  },
);
