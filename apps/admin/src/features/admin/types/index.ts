import { z } from 'zod';

export const accountFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(100),
  email: z.string().trim().email('Enter a valid email.').max(254),
});
export const createAccountSchema = accountFieldsSchema.extend({
  password: z.string().min(12, 'Use at least 12 characters.').max(128),
});
export type AccountValues = z.infer<typeof accountFieldsSchema>;
export type CreateAccountValues = z.infer<typeof createAccountSchema>;
export const accountSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().nullable(),
  created_at: z.string(),
  last_sign_in_at: z.string().nullable(),
  banned_until: z.string().nullable(),
  email_confirmed_at: z.string().nullable(),
  is_admin: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;
export const auditSchema = z.object({
  id: z.string().uuid(),
  actor_id: z.string().uuid(),
  actor: z.string(),
  action: z.enum(['create', 'update', 'delete', 'block', 'unblock']),
  target_id: z.string().uuid().nullable(),
  status: z.enum(['pending', 'succeeded', 'failed']),
  created_at: z.string(),
  completed_at: z.string().nullable(),
});
export const messageSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string(),
  topic: z.string(),
  status: z.enum(['pending', 'sent', 'failed']),
  created_at: z.string(),
  completed_at: z.string().nullable(),
});
export const messageDetailSchema = messageSchema.extend({ message: z.string() });
export type ContactMessage = z.infer<typeof messageSchema>;
export const overviewSchema = z.object({
  accounts: z.number().int().nonnegative(),
  blocked: z.number().int().nonnegative(),
  unconfirmed: z.number().int().nonnegative(),
  messages: z.number().int().nonnegative(),
  sent: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
});
export const listParamsSchema = z.object({
  search: z.string().max(254),
  status: z.string(),
  page: z.number().int().min(1).max(100000),
});
export type ListParams = z.infer<typeof listParamsSchema>;
export type AccountCommand =
  | ({ action: 'create' } & CreateAccountValues)
  | ({ action: 'update'; id: string } & AccountValues)
  | { action: 'delete' | 'block' | 'unblock'; id: string };
export const commandSchema = z.discriminatedUnion('action', [
  createAccountSchema.extend({ action: z.literal('create') }).strict(),
  accountFieldsSchema.extend({ action: z.literal('update'), id: z.string().uuid() }).strict(),
  z.object({ action: z.enum(['delete', 'block', 'unblock']), id: z.string().uuid() }).strict(),
]);
export const commandResultSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().nullable(),
  auditPending: z.boolean(),
});
export function isBlocked(account: Account) {
  return Boolean(account.banned_until && new Date(account.banned_until).getTime() > Date.now());
}
