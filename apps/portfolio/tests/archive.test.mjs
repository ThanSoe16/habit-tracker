import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createContactArchive,
  deliverWithArchive,
} from '../src/features/contact/services/archive.ts';

const values = {
  name: 'Test Sender',
  email: 'sender@example.test',
  topic: 'Product support',
  message: 'Synthetic message content.',
  website: '',
};
test('archiving is optional; partial configuration fails closed', () => {
  assert.equal(createContactArchive({}), null);
  assert.throws(() => createContactArchive({ CONTACT_ARCHIVE_URL: 'https://example.test' }));
  assert.throws(() =>
    createContactArchive({
      CONTACT_ARCHIVE_URL: 'http://example.test',
      CONTACT_ARCHIVE_SECRET: 'x'.repeat(40),
    }),
  );
});
test('archive failure prevents delivery, preserving a safe retry', async () => {
  let deliveries = 0;
  await assert.rejects(
    deliverWithArchive(
      values,
      async () => {
        deliveries++;
      },
      async () => {
        throw new Error('offline');
      },
    ),
  );
  assert.equal(deliveries, 0);
});
test('SMTP failures retain the inquiry and record failure', async () => {
  const events = [];
  await assert.rejects(
    deliverWithArchive(
      values,
      async () => {
        throw new Error('smtp');
      },
      async (event) => {
        events.push(event);
      },
    ),
  );
  assert.equal(events[0].message, values.message);
  assert.equal(events[1].status, 'failed');
  assert.equal(events[0].id, events[1].id);
});
test('SMTP acceptance remains a success when archive completion fails', async () => {
  let deliveries = 0;
  let reports = 0;
  await deliverWithArchive(
    values,
    async () => {
      deliveries++;
    },
    async (event) => {
      if (event.action === 'complete') throw new Error('offline');
    },
    () => {
      reports++;
    },
  );
  assert.equal(deliveries, 1);
  assert.equal(reports, 1);
});
test('the server-only archive request carries its secret and treats HTTP failure as failure', async () => {
  let request;
  const archive = createContactArchive(
    { CONTACT_ARCHIVE_URL: 'https://example.test', CONTACT_ARCHIVE_SECRET: 'x'.repeat(40) },
    async (_url, options) => {
      request = options;
      return new Response(null, { status: 503 });
    },
  );
  await assert.rejects(archive({ action: 'complete', id: crypto.randomUUID(), status: 'sent' }));
  assert.equal(request.headers['x-contact-archive-secret'], 'x'.repeat(40));
  assert.equal(request.cache, 'no-store');
});
