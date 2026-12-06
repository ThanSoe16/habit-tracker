import { contactSchema, type ContactValues } from '../types';

export class ContactRequestError extends Error {
  readonly status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ContactRequestError';
    this.status = status;
  }
}

export async function sendContactMessage(values: ContactValues): Promise<void> {
  const body = contactSchema.parse(values);
  let response: Response;
  try {
    response = await fetch('/api/contact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    throw new ContactRequestError(
      'We couldn’t confirm sending. Your message is still here. Please check your connection.',
    );
  }
  const result: unknown = await response.json().catch(() => null);
  if (
    !response.ok ||
    !result ||
    typeof result !== 'object' ||
    !('sent' in result) ||
    result.sent !== true
  ) {
    const message =
      result && typeof result === 'object' && 'error' in result && typeof result.error === 'string'
        ? result.error
        : 'We couldn’t confirm sending. Your message is still here. Please try again or email us directly.';
    throw new ContactRequestError(message, response.status);
  }
}
