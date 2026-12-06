import { createContactHandler } from '@/features/contact/services/request-handler';
import { createContactRateLimit } from '@/features/contact/services/rate-limit';
import { deliverContactMessage } from '@/features/contact/services/smtp';

export const runtime = 'nodejs';
export const maxDuration = 30;

export const POST = createContactHandler({
  deliver: deliverContactMessage,
  allowRequest: createContactRateLimit(),
});
