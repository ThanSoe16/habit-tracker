import { z } from 'zod';

export const contactTopics = [
  'General question',
  'Product support',
  'Feature idea',
  'Partnership',
] as const;

const defaultMessages = {
  nameRequired: 'Please enter your name.',
  nameMax: 'Use 100 characters or fewer.',
  emailInvalid: 'Enter a valid email address.',
  emailMax: 'Use 254 characters or fewer.',
  messageMin: 'Tell us a little more (at least 10 characters).',
  messageMax: 'Use 3,000 characters or fewer.',
};

export function createContactSchema(messages: typeof defaultMessages = defaultMessages) {
  return z
    .object({
      name: z.string().trim().min(2, messages.nameRequired).max(100, messages.nameMax),
      email: z.string().trim().email(messages.emailInvalid).max(254, messages.emailMax),
      topic: z.enum(contactTopics),
      message: z.string().trim().min(10, messages.messageMin).max(3000, messages.messageMax),
      website: z.string().max(0).default(''),
    })
    .strict();
}

export const contactSchema = createContactSchema();

export type ContactValues = z.infer<typeof contactSchema>;
