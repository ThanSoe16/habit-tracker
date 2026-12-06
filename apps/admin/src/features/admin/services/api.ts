import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@habit-tracker/database-types';
import { z } from 'zod';
import {
  accountSchema,
  auditSchema,
  messageSchema,
  messageDetailSchema,
  overviewSchema,
  listParamsSchema,
  commandSchema,
  commandResultSchema,
  type AccountCommand,
  type ListParams,
} from '../types';
import {
  userSummarySchema,
  userDataParamsSchema,
  userRecordsSchema,
  userRecordSchema,
  recordKeySchema,
  type UserDataParams,
  type RecordKey,
} from '../types/user-data';

const pageSchema = <T extends z.ZodTypeAny>(item: T) =>
  z.object({
    items: z.array(item),
    total: z.number().int().nonnegative(),
  });
export class AdminAccessError extends Error {}
export class AdminSetupError extends Error {}
type ReadFunction =
  | 'is_portal_admin'
  | 'portal_overview'
  | 'portal_accounts'
  | 'portal_audit'
  | 'portal_messages'
  | 'portal_message'
  | 'portal_user_summary'
  | 'portal_user_records'
  | 'portal_user_record';
type ReadArgs = Database['public']['Functions'][ReadFunction]['Args'];
export function createAdminService(client: SupabaseClient<Database>, userId: string) {
  async function verifyIdentity() {
    const { data, error } = await client.auth.getSession();
    if (error || data.session?.user.id !== userId)
      throw new AdminAccessError('Sign in again to continue.');
  }
  async function read<T>(
    name: ReadFunction,
    args: ReadArgs,
    schema: z.ZodType<T>,
    signal?: AbortSignal,
  ): Promise<T> {
    await verifyIdentity();
    const request = client.rpc(name, args);
    const { data, error } = await (signal ? request.abortSignal(signal) : request);
    if (error?.code === 'PGRST202')
      throw new AdminSetupError('The admin database functions are not installed in this project.');
    if (error?.code === '42501') throw new AdminAccessError('Administrator access is required.');
    if (error) throw new Error('Could not load this information. Please try again.');
    const parsed = schema.safeParse(data);
    if (!parsed.success) throw new Error('The response was incomplete. Please try again.');
    return parsed.data;
  }
  function params(input: ListParams, statuses: string[]) {
    const value = listParamsSchema.parse(input);
    if (!statuses.includes(value.status)) throw new Error('Invalid status.');
    return { p_search: value.search.trim(), p_status: value.status, p_page: value.page };
  }
  return {
    userSummary: (id: string, signal: AbortSignal) =>
      read(
        'portal_user_summary',
        { p_user_id: z.string().uuid().parse(id) },
        userSummarySchema.nullable(),
        signal,
      ),
    userRecords: (input: UserDataParams, signal: AbortSignal) => {
      const value = userDataParamsSchema.parse(input);
      return read(
        'portal_user_records',
        { p_user_id: value.userId, p_dataset: value.dataset, p_page: value.page },
        userRecordsSchema.nullable(),
        signal,
      );
    },
    userRecord: (input: Omit<UserDataParams, 'page'> & { key: RecordKey }, signal: AbortSignal) => {
      const value = userDataParamsSchema
        .omit({ page: true })
        .extend({ key: recordKeySchema })
        .parse(input);
      return read(
        'portal_user_record',
        { p_user_id: value.userId, p_dataset: value.dataset, p_key: value.key },
        userRecordSchema.nullable(),
        signal,
      );
    },
    access: (signal?: AbortSignal) => read('is_portal_admin', {}, z.boolean(), signal),
    overview: (signal: AbortSignal) => read('portal_overview', {}, overviewSchema, signal),
    accounts: (input: ListParams, signal: AbortSignal) =>
      read(
        'portal_accounts',
        params(input, ['all', 'active', 'blocked', 'unconfirmed']),
        pageSchema(accountSchema),
        signal,
      ),
    audit: (input: ListParams, signal: AbortSignal) =>
      read(
        'portal_audit',
        params(input, ['all', 'pending', 'succeeded', 'failed']),
        pageSchema(auditSchema),
        signal,
      ),
    messages: (input: ListParams, signal: AbortSignal) =>
      read(
        'portal_messages',
        params(input, ['all', 'pending', 'sent', 'failed']),
        pageSchema(messageSchema),
        signal,
      ),
    message: (id: string, signal: AbortSignal) =>
      read(
        'portal_message',
        { p_id: z.string().uuid().parse(id) },
        messageDetailSchema.nullable(),
        signal,
      ),
    async command(input: AccountCommand) {
      const command = commandSchema.parse(input);
      await verifyIdentity();
      // Recheck live membership before each write; the Edge Function independently
      // validates the JWT and membership in its database prepare call.
      if (!(await read('is_portal_admin', {}, z.boolean())))
        throw new AdminAccessError('Administrator access is required.');
      const { data, error } = await client.functions.invoke('admin-users', { body: command });
      if (error)
        throw new Error('Could not confirm the change. Check the audit log before retrying.');
      const parsed = commandResultSchema.safeParse(data);
      if (!parsed.success)
        throw new Error('Could not confirm the change. Check the audit log before retrying.');
      return parsed.data;
    },
  };
}
export type AdminService = ReturnType<typeof createAdminService>;
