import { z } from 'zod';

export const contactTopics = [
  'General question',
  'Product support',
  'Feature idea',
  'Partnership',
] as const;

export const contactSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, 'Please enter your name.')
      .max(100, 'Use 100 characters or fewer.'),
    email: z
      .string()
      .trim()
      .email('Enter a valid email address.')
      .max(254, 'Use 254 characters or fewer.'),
    topic: z.enum(contactTopics),
    message: z
      .string()
      .trim()
      .min(10, 'Tell us a little more (at least 10 characters).')
      .max(3000, 'Use 3,000 characters or fewer.'),
    website: z.string().max(0).default(''),
  })
  .strict();

export type ContactValues = z.infer<typeof contactSchema>;
