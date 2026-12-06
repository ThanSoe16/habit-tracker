import type { ContactValues } from '../types';

type ArchiveEvent =
  | ({ action: 'create'; id: string } & Pick<ContactValues, 'name' | 'email' | 'topic' | 'message'>)
  | { action: 'complete'; id: string; status: 'sent' | 'failed' };

export function createContactArchive(env: NodeJS.ProcessEnv, fetcher: typeof fetch = fetch) {
  const url = env.CONTACT_ARCHIVE_URL;
  const secret = env.CONTACT_ARCHIVE_SECRET;
  if (!url && !secret) return null;
  if (!url || !secret || secret.length < 32 || new URL(url).protocol !== 'https:') {
    throw new Error('Contact archiving is not configured.');
  }
  return async (event: ArchiveEvent): Promise<void> => {
    const response = await fetcher(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-contact-archive-secret': secret },
      body: JSON.stringify(event),
      signal: AbortSignal.timeout(5000),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Could not archive contact message.');
  };
}

// Archive before sending. A failed completion after SMTP acceptance must never
// encourage the sender to resend an email that has already been accepted.
export async function deliverWithArchive(
  values: ContactValues,
  deliver: () => Promise<void>,
  archive: ReturnType<typeof createContactArchive>,
  report: () => void = () => console.error('Contact archive status update failed.'),
) {
  const id = crypto.randomUUID();
  if (archive) {
    await archive({
      action: 'create',
      id,
      name: values.name,
      email: values.email,
      topic: values.topic,
      message: values.message,
    });
  }
  try {
    await deliver();
  } catch (error) {
    if (archive) {
      try {
        await archive({ action: 'complete', id, status: 'failed' });
      } catch {
        report();
      }
    }
    throw error;
  }
  if (archive) {
    try {
      await archive({ action: 'complete', id, status: 'sent' });
    } catch {
      report();
    }
  }
}
