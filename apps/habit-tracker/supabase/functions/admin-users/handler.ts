import { z } from 'zod';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import type { Database } from '../../../../../packages/database-types/src/index.ts';

const fields = {
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
};
export const commandSchema = z.discriminatedUnion('action', [
  z
    .object({ action: z.literal('create'), ...fields, password: z.string().min(12).max(128) })
    .strict(),
  z.object({ action: z.literal('update'), id: z.string().uuid(), ...fields }).strict(),
  z.object({ action: z.enum(['delete', 'block', 'unblock']), id: z.string().uuid() }).strict(),
]);

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control': 'no-store',
};
const json = (body: object, status = 200) => Response.json(body, { status, headers });
class RejectedAccountChange extends Error {}
function savedUser(result: {
  data: { user: User | null };
  error: { status?: number } | null;
}): User {
  if (result.error) {
    const status = result.error.status ?? 0;
    if (status >= 400 && status < 500 && status !== 408) throw new RejectedAccountChange();
    throw new Error('Unconfirmed account change');
  }
  if (!result.data.user) throw new Error('Incomplete account response');
  return result.data.user;
}

export function createAdminHandler(client: SupabaseClient<Database>) {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response(null, { headers });
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/i)?.[1];
    if (!token) return json({ error: 'Sign in to continue.' }, 401);
    const { data: identity, error: authError } = await client.auth.getUser(token);
    if (authError || !identity.user) return json({ error: 'Sign in to continue.' }, 401);

    let input: unknown;
    try {
      // Streaming limit also covers callers omitting Content-Length.
      const reader = request.body?.getReader();
      if (!reader) return json({ error: 'Invalid request.' }, 400);
      let text = '';
      let size = 0;
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4096) {
          await reader.cancel();
          return json({ error: 'Request too large.' }, 413);
        }
        text += decoder.decode(value, { stream: true });
      }
      input = JSON.parse(text + decoder.decode());
    } catch {
      return json({ error: 'Invalid request.' }, 400);
    }
    const parsed = commandSchema.safeParse(input);
    if (!parsed.success) return json({ error: 'Check the account details.' }, 400);
    const command = parsed.data;
    const target = 'id' in command ? command.id : null;
    const { data: logId, error: denied } = await client.rpc('portal_prepare_action', {
      p_actor: identity.user.id,
      p_action: command.action,
      ...(target ? { p_target: target } : {}),
    });
    if (denied || typeof logId !== 'string')
      return json({ error: 'You cannot manage this account.' }, 403);

    let saved: User | null = null;
    try {
      if (command.action === 'create') {
        const result = await client.auth.admin.createUser({
          email: command.email,
          password: command.password,
          user_metadata: { name: command.name },
          // The administrator verifies the email before provisioning. No email is sent.
          email_confirm: true,
        });
        saved = savedUser(result);
      } else if (command.action === 'delete') {
        const result = await client.auth.admin.deleteUser(command.id);
        saved = savedUser(result);
      } else {
        const result = await client.auth.admin.updateUserById(
          command.id,
          command.action === 'update'
            ? { email: command.email, user_metadata: { name: command.name } }
            : { ban_duration: command.action === 'block' ? '876000h' : 'none' },
        );
        saved = savedUser(result);
      }
    } catch (error) {
      // A timeout/5xx can happen after the Auth write committed. Keep the entry
      // pending until its outcome is reconciled instead of claiming it failed.
      if (error instanceof RejectedAccountChange) {
        await client.rpc('portal_finish_action', {
          p_id: logId,
          p_status: 'failed',
          ...(target ? { p_target: target } : {}),
        });
      }
      return json(
        { error: 'Could not complete the account change. Review the audit log before retrying.' },
        400,
      );
    }
    const { error: auditError } = await client.rpc('portal_finish_action', {
      p_id: logId,
      p_status: 'succeeded',
      p_target: saved.id,
    });
    // The operation is committed even if the follow-up audit write failed.
    return json({
      id: saved.id,
      email: saved.email ?? null,
      name: typeof saved.user_metadata?.name === 'string' ? saved.user_metadata.name : '',
      auditPending: Boolean(auditError),
    });
  };
}
