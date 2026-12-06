import { contactSchema, type ContactValues } from '../types';
import { ContactUnavailableError } from './smtp';

type Dependencies = {
  deliver: (values: ContactValues) => Promise<void>;
  allowRequest: (key: string) => boolean;
};

const maxBytes = 16_384;
const json = (body: object, status: number) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });

async function readBody(request: Request): Promise<string | null> {
  if (!request.body) return '';
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(body);
}

export function createContactHandler({ deliver, allowRequest }: Dependencies) {
  return async function handleContact(request: Request): Promise<Response> {
    if (request.headers.get('origin') !== new URL(request.url).origin) {
      return json({ error: 'Please refresh the page and try again.' }, 403);
    }
    if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') {
      return json({ error: 'Please submit the message using the contact form.' }, 415);
    }
    const key = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'shared';
    if (!allowRequest(key))
      return json(
        { error: 'Too many attempts. Please wait a few minutes before trying again.' },
        429,
      );
    let input: unknown;
    try {
      const body = await readBody(request);
      if (body === null)
        return json({ error: 'Your message is too long. Please shorten it.' }, 413);
      input = JSON.parse(body);
    } catch {
      return json({ error: 'Please check the message and try again.' }, 400);
    }
    const parsed = contactSchema.safeParse(input);
    if (!parsed.success) return json({ error: 'Please check your name, email, and message.' }, 400);
    try {
      await deliver(parsed.data);
      return json({ sent: true }, 200);
    } catch (error) {
      if (error instanceof ContactUnavailableError) {
        return json(
          {
            error:
              'The message form is temporarily unavailable. Your text has been kept. Please email us directly.',
          },
          503,
        );
      }
      return json(
        {
          error:
            'We couldn’t confirm sending. Your text has been kept. Please try again or email us directly.',
        },
        502,
      );
    }
  };
}
