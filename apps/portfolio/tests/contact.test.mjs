import assert from 'node:assert/strict';
import { test } from 'node:test';
import nodemailer from 'nodemailer';
import { contactSchema } from '../src/features/contact/types/index.ts';
import { createContactHandler } from '../src/features/contact/services/request-handler.ts';
import { createContactRateLimit } from '../src/features/contact/services/rate-limit.ts';
import {
  ContactUnavailableError,
  getSmtpConfiguration,
  deliverContactMessage,
} from '../src/features/contact/services/smtp.ts';
import { sendContactMessage } from '../src/features/contact/services/api.ts';

const values = {
  name: 'Example Visitor',
  email: 'visitor@example.com',
  topic: 'General question',
  message: 'A synthetic message for local tests only.',
  website: '',
};
const env = {
  SMTP_PORT: '465',
  SMTP_HOST: 'smtp.example.com',
  SMTP_USER: 'test-user',
  SMTP_PASS: 'test-only',
  SMTP_FROM: 'sender@example.com',
};
const request = (body = values, headers = {}) =>
  new Request('https://portfolio.example/api/contact', {
    method: 'POST',
    headers: {
      origin: 'https://portfolio.example',
      'content-type': 'application/json',
      ...headers,
    },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('schema rejects invalid addresses, blank messages, spam, and recipient overrides', () => {
  for (const invalid of [
    { ...values, email: 'bad-address' },
    { ...values, name: ' ' },
    { ...values, message: ' ' },
    { ...values, message: 'x'.repeat(3001) },
    { ...values, website: 'spam' },
    { ...values, to: 'attacker@example.com' },
  ])
    assert.equal(contactSchema.safeParse(invalid).success, false);
  assert.equal(contactSchema.parse({ ...values, name: '  Example Visitor  ' }).name, values.name);
});

test('handler blocks invalid, foreign-origin, non-JSON, and oversized requests before delivery', async () => {
  let deliveries = 0;
  const handler = createContactHandler({
    deliver: async () => {
      deliveries++;
    },
    allowRequest: () => true,
  });
  for (const [input, status] of [
    [request({ ...values, email: 'bad' }), 400],
    [request('{'), 400],
    [request(values, { origin: 'https://other.example' }), 403],
    [request(values, { 'content-type': 'text/plain' }), 415],
    [request('x'.repeat(17000)), 413],
  ])
    assert.equal((await handler(input)).status, status);
  assert.equal(deliveries, 0);
});

test('handler waits for confirmed SMTP acceptance before returning success', async () => {
  let resolve;
  let received;
  const pending = new Promise((done) => {
    resolve = done;
  });
  const handler = createContactHandler({
    deliver: async (message) => {
      received = message;
      await pending;
    },
    allowRequest: () => true,
  });
  let completed = false;
  const response = handler(request()).then((result) => {
    completed = true;
    return result;
  });
  await new Promise((done) => setImmediate(done));
  assert.equal(completed, false);
  resolve();
  assert.deepEqual(await (await response).json(), { sent: true });
  assert.deepEqual(received, values);
});

test('handler reports missing configuration and delivery failures without exposing SMTP details', async () => {
  for (const [error, status] of [
    [new ContactUnavailableError('missing key'), 503],
    [new Error('secret SMTP diagnostic'), 502],
  ]) {
    const handler = createContactHandler({
      deliver: async () => {
        throw error;
      },
      allowRequest: () => true,
    });
    const response = await handler(request());
    assert.equal(response.status, status);
    assert.equal((await response.text()).includes(error.message), false);
  }
  const limited = createContactHandler({
    deliver: async () => assert.fail(),
    allowRequest: () => false,
  });
  assert.equal((await limited(request())).status, 429);
});

test('instance limit bounds attempts and expires without storing message content', () => {
  let now = 0;
  const allow = createContactRateLimit(() => now);
  for (let i = 0; i < 5; i++) assert.equal(allow('one'), true);
  assert.equal(allow('one'), false);
  assert.equal(allow('two'), true);
  now = 600001;
  assert.equal(allow('one'), true);
});

test('SMTP configuration requires credentials and encryption on supported ports', () => {
  assert.throws(() => getSmtpConfiguration({}), ContactUnavailableError);
  assert.throws(() => getSmtpConfiguration({ ...env, SMTP_PORT: '25' }), ContactUnavailableError);
  assert.equal(getSmtpConfiguration(env).transport.secure, true);
  const startTls = getSmtpConfiguration({ ...env, SMTP_PORT: '587' }).transport;
  assert.equal(startTls.secure, false);
  assert.equal(startTls.requireTLS, true);
  assert.equal(startTls.disableFileAccess, true);
  assert.equal(startTls.disableUrlAccess, true);
});

test('Nodemailer fixes recipient and sender, sets reply-to, and rejects unaccepted delivery', async () => {
  const originalCreate = nodemailer.createTransport;
  const originalEnv = Object.fromEntries(Object.keys(env).map((key) => [key, process.env[key]]));
  let mail;
  let accepted = ['info@itwaysmm.com'];
  Object.assign(process.env, env);
  nodemailer.createTransport = () => ({
    sendMail: async (message) => {
      mail = message;
      return { accepted };
    },
  });
  try {
    await deliverContactMessage(values);
    assert.equal(mail.to, 'info@itwaysmm.com');
    assert.equal(mail.from.address, env.SMTP_FROM);
    assert.equal(mail.replyTo.address, values.email);
    assert.equal(mail.html, undefined);
    assert.ok(mail.text.includes(values.message));
    accepted = [];
    await assert.rejects(() => deliverContactMessage(values), /did not accept/);
  } finally {
    nodemailer.createTransport = originalCreate;
    for (const [key, value] of Object.entries(originalEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('browser service validates before requests and never treats errors or ambiguous responses as success', async () => {
  const originalFetch = globalThis.fetch;
  let calls = 0;
  let response = Response.json({ error: 'Message unavailable.' }, { status: 503 });
  globalThis.fetch = async () => {
    calls++;
    return response;
  };
  try {
    await assert.rejects(() => sendContactMessage({ ...values, email: 'bad' }));
    assert.equal(calls, 0);
    await assert.rejects(() => sendContactMessage(values), /Message unavailable/);
    response = Response.json({ sent: false });
    await assert.rejects(() => sendContactMessage(values), /couldn’t confirm/);
    response = Response.json({ sent: true });
    await sendContactMessage(values);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
