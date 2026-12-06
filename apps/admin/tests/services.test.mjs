import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAdminService,
  AdminAccessError,
  AdminSetupError,
} from '../src/features/admin/services/api.ts';
import { adminKeys } from '../src/features/admin/services/query-keys.ts';

const id = '11111111-1111-4111-8111-111111111111';
const params = { search: '', status: 'all', page: 1 };
const signal = new AbortController().signal;
function fixture(response, sessionId = id) {
  const calls = [];
  const client = {
    auth: { getSession: async () => ({ data: { session: { user: { id: sessionId } } } }) },
    rpc(name, args) {
      calls.push({ name, args });
      const promise = Promise.resolve(response);
      promise.abortSignal = (value) => {
        calls.at(-1).signal = value;
        return promise;
      };
      return promise;
    },
    functions: {
      invoke: async () => {
        calls.push('write');
        return {
          data: { id, name: 'Ada', email: 'ada@example.test', auditPending: false },
          error: null,
        };
      },
    },
  };
  return { service: createAdminService(client, id), calls };
}
test('failed or malformed reads are rejected instead of becoming empty successes', async () => {
  for (const response of [
    { data: null, error: { code: '500' } },
    { data: null, error: null },
    { data: { items: [] }, error: null },
  ]) {
    const { service } = fixture(response);
    await assert.rejects(service.accounts(params, signal));
  }
});
test('a missing admin RPC reports incomplete backend setup', async () => {
  const { service } = fixture({ data: null, error: { code: 'PGRST202' } });
  await assert.rejects(service.access(signal), AdminSetupError);
});
test('read cancellation and bounded deterministic page parameters reach the RPC', async () => {
  const { service, calls } = fixture({ data: { items: [], total: 0 }, error: null });
  assert.deepEqual(await service.accounts({ ...params, search: '  Ada  ', page: 2 }, signal), {
    items: [],
    total: 0,
  });
  assert.deepEqual(calls[0].args, { p_search: 'Ada', p_status: 'all', p_page: 2 });
  assert.equal(calls[0].signal, signal);
  assert.throws(() => service.accounts({ ...params, page: 0 }, signal));
  assert.throws(() => service.accounts({ ...params, status: 'invalid' }, signal));
  assert.equal(calls.length, 1);
});
test('identity changes prevent late service reads and stale form writes', async () => {
  const { service, calls } = fixture({ data: true }, 'another-user');
  await assert.rejects(service.accounts(params, signal), AdminAccessError);
  await assert.rejects(service.command({ action: 'block', id }), AdminAccessError);
  assert.equal(calls.length, 0);
});
test('revoked membership and invalid input cannot issue a write', async () => {
  const { service, calls } = fixture({ data: false, error: null });
  await assert.rejects(service.command({ action: 'block', id }), AdminAccessError);
  await assert.rejects(
    service.command({ action: 'create', name: 'Ada', email: 'bad', password: 'short' }),
  );
  await assert.rejects(
    service.command({
      action: 'update',
      id,
      name: 'Ada',
      email: 'ada@example.test',
      is_admin: true,
    }),
  );
  assert.equal(calls.includes('write'), false);
});
test('cache keys separate identities, filters, pages and details', () => {
  assert.notDeepEqual(
    adminKeys.list(id, 'accounts', params),
    adminKeys.list('other', 'accounts', params),
  );
  assert.notDeepEqual(
    adminKeys.list(id, 'accounts', params),
    adminKeys.list(id, 'accounts', { ...params, page: 2 }),
  );
  assert.notDeepEqual(
    adminKeys.list(id, 'accounts', params),
    adminKeys.list(id, 'accounts', { ...params, status: 'blocked' }),
  );
  assert.notDeepEqual(adminKeys.message(id, 'one'), adminKeys.message(id, 'two'));
});

test('user data validates target, allowlisted dataset, page and record keys before a request', async () => {
  const { service, calls } = fixture({ data: null, error: null });
  for (const value of [
    { userId: 'invalid', dataset: 'habits', page: 1 },
    { userId: id, dataset: 'push_subscriptions', page: 1 },
    { userId: id, dataset: 'habits', page: 0 },
  ])
    assert.throws(() => service.userRecords(value, signal));
  assert.throws(() => service.userRecord({ userId: id, dataset: 'habits', key: {} }, signal));
  assert.throws(() =>
    service.userRecord({ userId: id, dataset: 'habits', key: { id: null } }, signal),
  );
  assert.equal(calls.length, 0);
  assert.equal(await service.userSummary(id, signal), null);
});

test('user-data reads forward scoped parameters and cancellation and reject incomplete pages', async () => {
  const response = {
    items: [
      { key: { date_key: '2026-12-06' }, values: { label: 'Happy', score: 0, enabled: false } },
    ],
    total: 1,
    fields: ['label', 'score', 'enabled'],
  };
  const { service, calls } = fixture({ data: response, error: null });
  assert.deepEqual(
    await service.userRecords({ userId: id, dataset: 'mood_entries', page: 2 }, signal),
    response,
  );
  assert.deepEqual(calls[0].args, { p_user_id: id, p_dataset: 'mood_entries', p_page: 2 });
  assert.equal(calls[0].signal, signal);
  const incomplete = fixture({ data: { items: [], fields: ['label'] }, error: null });
  await assert.rejects(
    incomplete.service.userRecords({ userId: id, dataset: 'mood_entries', page: 1 }, signal),
  );
});

test('user-data cache keys isolate administrator, target, dataset, page and record', () => {
  const params = { userId: id, dataset: 'habits', page: 1 };
  const base = adminKeys.userRecords('viewer', params);
  assert.notDeepEqual(base, adminKeys.userRecords('other', params));
  assert.notDeepEqual(base, adminKeys.userRecords('viewer', { ...params, userId: 'another' }));
  assert.notDeepEqual(base, adminKeys.userRecords('viewer', { ...params, dataset: 'goals' }));
  assert.notDeepEqual(base, adminKeys.userRecords('viewer', { ...params, page: 2 }));
  assert.notDeepEqual(
    adminKeys.userRecord('viewer', id, 'habits', { id: 'one' }),
    adminKeys.userRecord('viewer', id, 'habits', { id: 'two' }),
  );
});
