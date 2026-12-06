import { z } from 'zod';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '../../../../../packages/database-types/src/index.ts';

const archiveSchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('create'),
      id: z.string().uuid(),
      name: z.string().trim().min(2).max(100),
      email: z.string().trim().email().max(254),
      topic: z.enum(['General question', 'Product support', 'Feature idea', 'Partnership']),
      message: z.string().trim().min(10).max(3000),
    })
    .strict(),
  z
    .object({
      action: z.literal('complete'),
      id: z.string().uuid(),
      status: z.enum(['sent', 'failed']),
    })
    .strict(),
]);
const json = (body: object, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export function createArchiveHandler(client: SupabaseClient<Database>, secret: string | undefined) {
  return async (request: Request): Promise<Response> => {
    if (!secret || secret.length < 32) return json({ error: 'Unavailable.' }, 503);
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    // A server-only shared secret. No browser CORS access and no public insert grant.
    const supplied = request.headers.get('x-contact-archive-secret') ?? '';
    const encode = new TextEncoder();
    const digest = async (value: string) =>
      new Uint8Array(await crypto.subtle.digest('SHA-256', encode.encode(value)));
    const [a, b] = await Promise.all([digest(secret), digest(supplied)]);
    let difference = 0;
    for (let i = 0; i < a.length; i++) difference |= a[i] ^ b[i];
    if (difference !== 0) return json({ error: 'Forbidden.' }, 403);
    let input: unknown;
    try {
      const reader = request.body?.getReader();
      if (!reader) return json({ error: 'Invalid request.' }, 400);
      const decoder = new TextDecoder();
      let body = '';
      let size = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 16384) {
          await reader.cancel();
          return json({ error: 'Too large.' }, 413);
        }
        body += decoder.decode(value, { stream: true });
      }
      input = JSON.parse(body + decoder.decode());
    } catch {
      return json({ error: 'Invalid request.' }, 400);
    }
    const parsed = archiveSchema.safeParse(input);
    if (!parsed.success) return json({ error: 'Invalid request.' }, 400);
    const command = parsed.data;
    const result =
      command.action === 'create'
        ? await client.rpc('portal_archive_contact', {
            p_id: command.id,
            p_name: command.name,
            p_email: command.email,
            p_topic: command.topic,
            p_message: command.message,
          })
        : await client.rpc('portal_complete_contact', {
            p_id: command.id,
            p_status: command.status,
          });
    return result.error
      ? json({ error: 'Could not archive message.' }, 503)
      : json({ archived: true });
  };
}
