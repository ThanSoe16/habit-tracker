import nodemailer from 'nodemailer';
import { z } from 'zod';
import { contactSchema, type ContactValues } from '../types';
import { siteConfig } from '@/lib/site-config';
import { createContactArchive, deliverWithArchive } from './archive';

const smtpSchema = z.object({
  host: z.string().trim().min(1),
  port: z.coerce
    .number()
    .int()
    .refine((port) => port === 465 || port === 587),
  user: z.string().min(1),
  pass: z.string().min(1),
  from: z.string().email(),
});

export class ContactUnavailableError extends Error {}

export function getSmtpConfiguration(env: NodeJS.ProcessEnv) {
  const parsed = smtpSchema.safeParse({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT ?? '465',
    user: env.SMTP_USER,
    pass: env.SMTP_PASS,
    from: env.SMTP_FROM,
  });
  if (!parsed.success) throw new ContactUnavailableError('SMTP configuration is unavailable.');
  const config = parsed.data;
  return {
    from: { name: siteConfig.name, address: config.from },
    transport: {
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      requireTLS: config.port === 587,
      auth: { user: config.user, pass: config.pass },
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      disableFileAccess: true,
      disableUrlAccess: true,
      logger: false,
      debug: false,
    },
  };
}

export async function deliverContactMessage(values: ContactValues): Promise<void> {
  const message = contactSchema.parse(values);
  const config = getSmtpConfiguration(process.env);
  const transport = nodemailer.createTransport(config.transport);
  await deliverWithArchive(
    message,
    async () => {
      const result = await transport.sendMail({
        from: config.from,
        to: siteConfig.contactEmail,
        replyTo: { name: message.name, address: message.email },
        subject: `Habit Tracker — ${message.topic}`,
        text: `Name: ${message.name}\nEmail: ${message.email}\nTopic: ${message.topic}\n\n${message.message}`,
        disableFileAccess: true,
        disableUrlAccess: true,
      });
      if (
        !result.accepted.some(
          (address) => String(address).toLowerCase() === siteConfig.contactEmail.toLowerCase(),
        )
      ) {
        throw new Error('The SMTP server did not accept the recipient.');
      }
    },
    createContactArchive(process.env),
  );
}
