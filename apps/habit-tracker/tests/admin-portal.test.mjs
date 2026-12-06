import assert from 'node:assert/strict';
import test from 'node:test';
import { createAdminHandler } from '../supabase/functions/admin-users/handler.ts';
import { createArchiveHandler } from '../supabase/functions/contact-archive/handler.ts';

const id = '11111111-1111-4111-8111-111111111111';
const target = '22222222-2222-4222-8222-222222222222';
function fixture({
  authError = false,
  denied = false,
  writeError = false,
  auditError = false,
} = {}) {
  const calls = [];
  const save = async (name, args) => {
    calls.push({ name, args });
    return {
      data: { user: writeError ? null : { id: target } },
      error: writeError ? { status: 422 } : null,
    };
  };
  return {
    calls,
    client: {
      auth: {
        getUser: async () => ({
          data: { user: authError ? null : { id } },
          error: authError ? {} : null,
        }),
        admin: {
          createUser: (args) => save('create', args),
          updateUserById: (userId, args) => save('update', { userId, ...args }),
          deleteUser: (userId) => save('delete', userId),
        },
      },
      rpc: async (name, args) => {
        calls.push({ name, args });
        return {
          data: name === 'portal_prepare_action' ? id : null,
          error:
            (denied && name === 'portal_prepare_action') ||
            (auditError && name === 'portal_finish_action')
              ? {}
              : null,
        };
      },
    },
  };
}
function request(body, headers = { authorization: 'Bearer synthetic-token' }) {
  return new Request('https://example.test/functions/v1/admin-users', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}
test('unauthenticated callers and denied membership cannot reach Auth Admin writes', async () => {
  for (const options of [{ authError: true }, { denied: true }]) {
    const { client, calls } = fixture(options);
    const response = await createAdminHandler(client)(request({ action: 'block', id: target }));
    assert.ok([401, 403].includes(response.status));
    assert.equal(
      calls.some((call) => call.name === 'update'),
      false,
    );
  }
});
test('blocking and unblocking use the Auth API and record the validated actor', async () => {
  for (const [action, duration] of [
    ['block', '876000h'],
    ['unblock', 'none'],
  ]) {
    const { client, calls } = fixture();
    assert.equal((await createAdminHandler(client)(request({ action, id: target }))).status, 200);
    assert.equal(calls[0].args.p_actor, id);
    assert.equal(calls[1].args.ban_duration, duration);
    assert.equal(calls[2].args.p_status, 'succeeded');
  }
});
test('create, edit and delete map only allowed account fields', async () => {
  for (const body of [
    { action: 'create', name: 'Ada', email: 'ada@example.test', password: 'long-password-123' },
    { action: 'update', id: target, name: 'Ada', email: 'ada@example.test' },
    { action: 'delete', id: target },
  ]) {
    const { client, calls } = fixture();
    const response = await createAdminHandler(client)(request(body));
    assert.deepEqual(await response.json(), {
      id: target,
      email: null,
      name: '',
      auditPending: false,
    });
    assert.equal(calls.length, 3);
    assert.equal('password' in calls[0].args, false);
    assert.equal('password' in calls[2].args, false);
  }
});
test('invalid IDs, overposting and short passwords fail before prepare or write', async () => {
  for (const body of [
    { action: 'delete', id: 'bad' },
    { action: 'block', id: target, is_admin: true },
    { action: 'create', name: 'Ada', email: 'ada@example.test', password: 'short' },
  ]) {
    const { client, calls } = fixture();
    assert.equal((await createAdminHandler(client)(request(body))).status, 400);
    assert.equal(calls.length, 0);
  }
});
test('write failure records failed outcome; failed audit completion does not repeat a committed change', async () => {
  const failed = fixture({ writeError: true });
  assert.equal(
    (await createAdminHandler(failed.client)(request({ action: 'delete', id: target }))).status,
    400,
  );
  assert.equal(failed.calls.at(-1).args.p_status, 'failed');
  const committed = fixture({ auditError: true });
  const response = await createAdminHandler(committed.client)(
    request({ action: 'block', id: target }),
  );
  assert.equal(response.status, 200);
  assert.equal((await response.json()).auditPending, true);
  assert.equal(committed.calls.filter((call) => call.name === 'update').length, 1);
});
test('contact ingestion requires a configured secret and rejects invalid data before SQL', async () => {
  const { client, calls } = fixture();
  const secret = 'a'.repeat(40);
  const handler = createArchiveHandler(client, secret);
  assert.equal(
    (await handler(request({ action: 'complete', id: target, status: 'sent' }))).status,
    403,
  );
  assert.equal(
    (
      await handler(
        request(
          { action: 'complete', id: 'bad', status: 'sent' },
          { 'x-contact-archive-secret': secret },
        ),
      )
    ).status,
    400,
  );
  assert.equal(calls.length, 0);
  assert.equal(
    (
      await handler(
        request(
          { action: 'complete', id: target, status: 'sent' },
          { 'x-contact-archive-secret': secret },
        ),
      )
    ).status,
    200,
  );
  assert.equal(calls[0].name, 'portal_complete_contact');
});

test('an ambiguous Auth transport failure retains a pending audit entry for review', async () => {
  const { client, calls } = fixture();
  client.auth.admin.deleteUser = async () => { throw new Error('Synthetic timeout'); };
  const response = await createAdminHandler(client)(request({ action: 'delete', id: target }));
  assert.equal(response.status, 400);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'portal_prepare_action');
});
