import test from 'node:test';
import assert from 'node:assert/strict';
import { accountService } from '../src/lib/supabase/account-client.ts';
import { saveMobilePatch } from '../src/features/habits/services/mobile-sync.ts';

const userId = '00000000-0000-4000-8000-000000000001';
const original = {
  id: 'habit',
  name: 'Walk',
  color: 'blue',
  frequency: 'daily',
  repeat_days: [0, 1, 2, 3, 4, 5, 6],
  created_at: '2026-01-01T00:00:00Z',
  history: { '2026-11-27': true },
  streak: 1,
  reminder_time: '09:00',
};
const patch = { token: 'local-intent', habitId: 'habit', date: '2026-11-28', entry: true };

function fakeAccount(t, options = {}) {
  const previous = accountService.getClient;
  let row = structuredClone(original);
  const updates = [];
  let conflicts = options.conflicts ?? 0;
  let reads = 0;
  accountService.getClient = async () => ({
    userId: options.userId ?? userId,
    supabase: {
      from(table) {
        assert.equal(table, 'habits');
        const filters = new Map();
        let payload;
        return {
          select(columns) {
            assert.ok(!columns.includes('*'));
            return this;
          },
          eq(column, value) {
            filters.set(column, value);
            return this;
          },
          is(column, value) {
            filters.set(column, value);
            return this;
          },
          update(value) {
            payload = value;
            return this;
          },
          async maybeSingle() {
            reads++;
            return { data: options.deleted ? null : structuredClone(row), error: null };
          },
          then(resolve) {
            assert.equal(filters.get('user_id'), userId);
            assert.equal(filters.get('id'), 'habit');
            updates.push(payload);
            if (conflicts-- > 0) {
              row = {
                ...row,
                name: 'Renamed in cloud',
                history: { ...row.history, '2026-11-26': true },
              };
              resolve({ data: [], error: null });
            } else if (options.error) resolve({ data: null, error: { message: 'database error' } });
            else {
              if (payload.history)
                assert.deepEqual(JSON.parse(filters.get('history')), row.history);
              if ('reminder_time' in payload)
                assert.equal(filters.get('reminder_time'), row.reminder_time);
              row = { ...row, ...payload };
              resolve({ data: [structuredClone(row)], error: null });
            }
          },
        };
      },
    },
  });
  t.after(() => {
    accountService.getClient = previous;
  });
  return { updates, row: () => row, reads: () => reads };
}

test('sync retries a JSON history conflict and updates only history and streak', async (t) => {
  const fake = fakeAccount(t, { conflicts: 1 });
  const result = await saveMobilePatch(userId, patch);
  assert.equal(fake.reads(), 2);
  assert.deepEqual(Object.keys(fake.updates[0]).sort(), ['history', 'streak']);
  assert.equal(result.name, 'Renamed in cloud');
  assert.deepEqual(result.history, { '2026-11-26': true, '2026-11-27': true, '2026-11-28': true });
});

test('reminder edits conditionally update one field and preserve history', async (t) => {
  const fake = fakeAccount(t);
  await saveMobilePatch(userId, { token: 'reminder', habitId: 'habit', reminderTime: '' });
  assert.deepEqual(fake.updates, [{ reminder_time: null }]);
  assert.deepEqual(fake.row().history, original.history);
});

test('missing cloud records never get recreated by offline sync', async (t) => {
  const fake = fakeAccount(t, { deleted: true });
  await assert.rejects(saveMobilePatch(userId, patch), /deleted or is unavailable/);
  assert.deepEqual(fake.updates, []);
});

test('sync refuses a different authenticated account before any read or write', async (t) => {
  const fake = fakeAccount(t, { userId: 'another-account' });
  await assert.rejects(saveMobilePatch(userId, patch), /session changed/);
  assert.equal(fake.reads(), 0);
  assert.deepEqual(fake.updates, []);
});

test('repeated conflicts and backend failures reject rather than acknowledge the queue', async (t) => {
  const fake = fakeAccount(t, { conflicts: 3 });
  await assert.rejects(saveMobilePatch(userId, patch), /changing on another device/);
  assert.equal(fake.reads(), 3);
});
