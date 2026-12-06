import { createClient } from 'npm:@supabase/supabase-js@2.111.0';
import { createArchiveHandler } from './handler.ts';
import type { Database } from '../../../../../packages/database-types/src/index.ts';

const client = createClient<Database>(
  Deno.env.get('SUPABASE_URL')!,
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  {
    auth: { persistSession: false, autoRefreshToken: false },
  },
);
Deno.serve(createArchiveHandler(client, Deno.env.get('CONTACT_ARCHIVE_SECRET')));
