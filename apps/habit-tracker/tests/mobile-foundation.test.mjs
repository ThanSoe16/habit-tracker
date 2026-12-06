import test from 'node:test';
import assert from 'node:assert/strict';
import {
  timerSeconds,
  pauseTimer,
  claimTimerCompletion,
} from '../src/features/habits/utils/timer-session.ts';
import {
  planDeviceReminders,
  createReminderReconciler,
} from '../src/features/habits/services/device-reminders.ts';
import { createMobileHabitRuntime } from '../src/features/habits/store/mobile-habit-store.ts';
import { applyMobilePatch } from '../src/features/habits/services/mobile-patches.ts';
import { changeMobileHistory } from '../src/features/habits/services/mobile-history.ts';
import { createProfileCache } from '../src/lib/native/profile-cache.ts';
import { useUserStore } from '../src/store/use-user-store.ts';

const alice = '00000000-0000-4000-8000-000000000001';
const bob = '00000000-0000-4000-8000-000000000002';
const habit = {
  id: 'habit',
  name: 'Walk',
  color: 'blue',
  frequency: 'daily',
  repeatDays: [0, 1, 2, 3, 4, 5, 6],
  reminderTime: '09:00',
  createdAt: '2026-01-01T00:00:00Z',
  history: {},
  streak: 0,
};
const date = '2026-11-28';
const deferred = () => {
  let resolve;
  const promise = new Promise((done) => {
    resolve = done;
  });
  return { promise, resolve };
};
function memory() {
  const records = new Map();
  return {
    records,
    getItem: async (key) => records.get(key) ?? null,
    setItem: async (key, value) => {
      records.set(key, value);
    },
    removeItem: async (key) => {
      records.delete(key);
    },
  };
}
async function loaded(storage = memory()) {
  const runtime = createMobileHabitRuntime(storage);
  await runtime.selectAccount(alice);
  await runtime.sync(
    async () => [structuredClone(habit)],
    async () => {
      throw new Error('Unexpected write');
    },
  );
  return { runtime, storage };
}

test('timers recover wall-clock progress, pause and resume without counting paused time', () => {
  let session = { seconds: 20, goalSeconds: 300, down: false, anchorMs: 1000, notified: false };
  assert.equal(timerSeconds(session, 7_201_000), 7220);
  session = pauseTimer(session, 61_000);
  assert.equal(timerSeconds(session, 1_000_000), 80);
  session = { ...session, anchorMs: 1_000_000 };
  assert.equal(timerSeconds(session, 1_060_000), 140);
  assert.equal(timerSeconds(session, 0), 80); // Backward clock changes never subtract progress.
});

test('countdown clamps after closure and completion is claimed once across persistence', () => {
  const session = { seconds: 300, goalSeconds: 300, down: true, anchorMs: 1000, notified: false };
  const first = claimTimerCompletion(session, 500_000);
  assert.equal(first.notify, true);
  assert.equal(first.session.seconds, 0);
  assert.equal(first.session.anchorMs, null);
  assert.equal(
    claimTimerCompletion(JSON.parse(JSON.stringify(first.session)), 900_000).notify,
    false,
  );
  const up = claimTimerCompletion({ ...session, down: false, seconds: 0 }, 500_000);
  assert.equal(up.notify, true);
  assert.equal(timerSeconds(up.session, 600_000), 599);
  assert.equal(claimTimerCompletion(up.session, 600_000).notify, false);
});

test('reminders honor recurrence, end dates, local completion, stable IDs and iOS capacity', () => {
  const now = new Date('2026-11-28T08:00:00');
  const input = {
    userId: alice,
    habits: [{ ...habit, endHabitDate: date, history: { [date]: true } }],
    enabled: true,
  };
  assert.equal(planDeviceReminders(input, now).notifications.length, 0);
  input.habits = [{ ...habit, frequency: 'specific', specificDates: [date] }];
  const plan = planDeviceReminders(input, now);
  assert.equal(plan.notifications.length, 1);
  assert.equal(plan.notifications[0].schedule.at.getHours(), 9);
  assert.deepEqual(planDeviceReminders(input, now), plan);
  assert.equal(planDeviceReminders({ ...input, enabled: false }, now).total, 0);
  assert.equal(planDeviceReminders({ ...input, userId: null }, now).total, 0);
  const many = planDeviceReminders(
    { ...input, habits: Array.from({ length: 10 }, (_, i) => ({ ...habit, id: String(i) })) },
    now,
  );
  assert.equal(many.notifications.length, 60);
  assert.equal(new Set(many.notifications.map((n) => n.id)).size, 60);
  assert.ok(many.total > 60);
});

test('reconciliation updates and cancels managed notifications without duplicating unchanged ones', async () => {
  let pending = [];
  let display = 'granted';
  let schedules = 0;
  let input = { userId: alice, habits: [habit], enabled: true };
  const api = {
    checkPermissions: async () => ({ display }),
    getPending: async () => ({ notifications: pending }),
    cancel: async ({ notifications }) => {
      pending = pending.filter((item) => !notifications.some((n) => n.id === item.id));
    },
    schedule: async ({ notifications }) => {
      schedules++;
      pending.push(...notifications);
    },
  };
  const reconcile = createReminderReconciler(api);
  await reconcile(() => input);
  assert.ok(pending.length);
  await reconcile(() => input);
  assert.equal(schedules, 1);
  input = { ...input, habits: [{ ...habit, name: 'Updated' }] };
  await reconcile(() => input);
  assert.equal(schedules, 2);
  assert.ok(pending.every((n) => n.body.includes('Updated')));
  pending.push({ id: -1, extra: { owner: 'another-feature' } });
  display = 'denied';
  await reconcile(() => input);
  assert.deepEqual(
    pending.map((n) => n.id),
    [-1],
  );
});

test('offline changes persist across reopening and cannot migrate between accounts', async () => {
  const { runtime, storage } = await loaded();
  await runtime.change({ habitId: habit.id, date, entry: { completed: true } });
  const reopened = createMobileHabitRuntime(storage);
  await reopened.selectAccount(alice);
  assert.equal(reopened.store.getState().pending.length, 1);
  assert.equal(reopened.store.getState().habits[0].history[date].completed, true);
  await reopened.selectAccount(bob);
  assert.deepEqual(reopened.store.getState().habits, []);
  assert.deepEqual(reopened.store.getState().pending, []);
  await reopened.selectAccount(null);
  await assert.rejects(reopened.change({ habitId: habit.id, date, entry: true }), /signed-in/);
  await reopened.selectAccount(alice);
  assert.equal(reopened.store.getState().pending.length, 1);
});

test('failed sync retains intent, retry merges other cloud dates and metadata', async () => {
  const { runtime } = await loaded();
  await runtime.change({ habitId: habit.id, date, entry: true });
  await runtime.sync(
    async () => [],
    async () => {
      throw new Error('Offline');
    },
  );
  assert.equal(runtime.store.getState().pending.length, 1);
  assert.equal(runtime.store.getState().syncError, 'Offline');
  let cloud = { ...habit, name: 'Cloud name', history: { '2026-11-27': true, [date]: false } };
  await runtime.sync(
    async () => [cloud],
    async (_userId, patch) => {
      cloud = applyMobilePatch(cloud, patch);
      return cloud;
    },
  );
  assert.equal(runtime.store.getState().pending.length, 0);
  assert.equal(runtime.store.getState().habits[0].name, 'Cloud name');
  assert.deepEqual(runtime.store.getState().habits[0].history, {
    '2026-11-27': true,
    [date]: true,
  });
});

test('older acknowledgment preserves a newer offline edit and replay is idempotent', async () => {
  const { runtime } = await loaded();
  await runtime.change({ habitId: habit.id, date, entry: true });
  const gate = deferred();
  const started = deferred();
  let cloud = habit;
  const sync = runtime.sync(
    async () => [cloud],
    async (_userId, patch) => {
      started.resolve();
      await gate.promise;
      cloud = applyMobilePatch(cloud, patch);
      return cloud;
    },
  );
  await started.promise;
  await runtime.change({ habitId: habit.id, date, entry: null });
  gate.resolve();
  await sync;
  assert.equal(runtime.store.getState().pending.length, 1);
  assert.equal(runtime.store.getState().habits[0].history[date], undefined);
  await runtime.sync(
    async () => [cloud],
    async (_userId, patch) => {
      cloud = applyMobilePatch(cloud, patch);
      return cloud;
    },
  );
  assert.equal(runtime.store.getState().pending.length, 0);
  assert.equal(cloud.history[date], undefined);
});

test('a late sync response after account switch cannot populate another account', async () => {
  const { runtime } = await loaded();
  await runtime.change({ habitId: habit.id, date, entry: true });
  const gate = deferred();
  const started = deferred();
  const sync = runtime.sync(
    async () => [habit],
    async (_userId, patch) => {
      started.resolve();
      await gate.promise;
      return applyMobilePatch(habit, patch);
    },
  );
  await started.promise;
  await runtime.selectAccount(bob);
  gate.resolve();
  await sync;
  assert.equal(runtime.store.getState().userId, bob);
  assert.deepEqual(runtime.store.getState().habits, []);
  await runtime.selectAccount(alice);
  assert.equal(runtime.store.getState().pending.length, 1);
});

test('corrupt hydration retains stored bytes and prevents writes', async () => {
  const storage = memory();
  storage.records.set(`mobile-habits:${alice}`, 'invalid');
  const runtime = createMobileHabitRuntime(storage);
  await runtime.selectAccount(alice);
  assert.equal(runtime.store.getState().hydrationError, true);
  assert.equal(runtime.store.getState().ready, false);
  await assert.rejects(runtime.change({ habitId: habit.id, date, entry: true }));
  assert.equal(storage.records.get(`mobile-habits:${alice}`), 'invalid');
});

test('failed device writes surface failure and can be retried without losing the queue', async () => {
  const storage = memory();
  const { runtime } = await loaded(storage);
  const setItem = storage.setItem;
  storage.setItem = async () => {
    throw new Error('Disk full');
  };
  await assert.rejects(runtime.change({ habitId: habit.id, date, entry: true }), /Disk full/);
  assert.equal(runtime.store.getState().storageError, true);
  assert.equal(runtime.store.getState().pending.length, 1);
  storage.setItem = setItem;
  await runtime.retryStorage();
  assert.equal(runtime.store.getState().storageError, false);
  const reopened = createMobileHabitRuntime(storage);
  await reopened.selectAccount(alice);
  assert.equal(reopened.store.getState().pending.length, 1);
});

test('discarding a blocked habit keeps other queued changes and survives reopening', async () => {
  const { runtime, storage } = await loaded();
  const other = { ...habit, id: 'other-habit' };
  await runtime.sync(
    async () => [habit, other],
    async () => {
      throw new Error('Unexpected write');
    },
  );
  await runtime.change({ habitId: habit.id, date, entry: true });
  await runtime.change({ habitId: other.id, date, entry: true });
  await runtime.sync(
    async () => [],
    async () => {
      throw new Error('Deleted habit');
    },
  );
  await runtime.discardPending(habit.id);
  assert.equal(runtime.store.getState().pending.length, 1);
  assert.equal(runtime.store.getState().pending[0].habitId, other.id);
  const saved = applyMobilePatch(other, runtime.store.getState().pending[0]);
  await runtime.sync(
    async () => [saved],
    async () => saved,
  );
  assert.equal(runtime.store.getState().pending.length, 0);
  assert.deepEqual(
    runtime.store.getState().habits.map((item) => item.id),
    [other.id],
  );
  const reopened = createMobileHabitRuntime(storage);
  await reopened.selectAccount(alice);
  assert.deepEqual(reopened.store.getState().pending, []);
});

test('an old hydration failure cannot block a newly selected account', async () => {
  const storage = memory();
  const gate = deferred();
  const started = deferred();
  const read = storage.getItem;
  storage.getItem = async (key) => {
    if (key === `mobile-habits:${alice}`) {
      started.resolve();
      await gate.promise;
      throw new Error('Old account data failed');
    }
    return read(key);
  };
  const runtime = createMobileHabitRuntime(storage);
  const first = runtime.selectAccount(alice);
  await started.promise;
  await runtime.selectAccount(bob);
  gate.resolve();
  await first;
  assert.equal(runtime.store.getState().userId, bob);
  assert.equal(runtime.store.getState().ready, true);
  assert.equal(runtime.store.getState().hydrationError, false);
});

test('reminder reconciliation cannot schedule an account that changed during a native read', async () => {
  const gate = deferred();
  let input = { userId: alice, habits: [habit], enabled: true };
  let scheduled = false;
  const reconcile = createReminderReconciler({
    checkPermissions: async () => ({ display: 'granted' }),
    getPending: async () => {
      await gate.promise;
      return { notifications: [] };
    },
    cancel: async () => {},
    schedule: async () => {
      scheduled = true;
    },
  });
  const result = reconcile(() => input);
  await Promise.resolve();
  await Promise.resolve();
  input = { userId: null, habits: [], enabled: false };
  gate.resolve();
  await result;
  assert.equal(scheduled, false);
});

test('shared habit controls resolve consecutive edits from the durable local row', async () => {
  const { runtime, storage } = await loaded();
  const increment = (previous) => ({
    ...(typeof previous === 'object' ? previous : {}),
    completed: false,
    count: String(Number(previous?.count ?? 0) + 1),
  });
  await changeMobileHistory(
    alice,
    habit.id,
    date,
    () => ({ completed: false, notes: 'Keep notes', count: '1' }),
    runtime,
  );
  await changeMobileHistory(alice, habit.id, date, increment, runtime);
  await changeMobileHistory(alice, habit.id, date, increment, runtime);
  const reopened = createMobileHabitRuntime(storage);
  await reopened.selectAccount(alice);
  assert.deepEqual(reopened.store.getState().habits[0].history[date], {
    completed: false,
    count: '3',
    notes: 'Keep notes',
  });
  assert.equal(reopened.store.getState().pending.length, 3);
  await runtime.selectAccount(bob);
  await assert.rejects(
    changeMobileHistory(alice, habit.id, date, () => true, runtime),
    /signed-in/,
  );
  assert.equal(runtime.store.getState().pending.length, 0);
});

test('confirmed habit edits update shared views without acknowledging newer queued progress', async () => {
  const { runtime, storage } = await loaded();
  await runtime.change({ habitId: habit.id, date, entry: { completed: true, notes: 'Offline' } });
  await runtime.acceptRemote(
    alice,
    { ...habit, name: 'Renamed online', history: { '2026-11-27': true } },
    habit.id,
  );
  assert.equal(runtime.store.getState().habits[0].name, 'Renamed online');
  assert.equal(runtime.store.getState().habits[0].history[date].notes, 'Offline');
  assert.equal(runtime.store.getState().habits[0].history['2026-11-27'], true);
  assert.equal(runtime.store.getState().pending.length, 1);
  const reopened = createMobileHabitRuntime(storage);
  await reopened.selectAccount(alice);
  assert.equal(reopened.store.getState().habits[0].name, 'Renamed online');
  await runtime.selectAccount(bob);
  await runtime.acceptRemote(alice, habit, habit.id);
  assert.deepEqual(runtime.store.getState().habits, []);
});

test('daily habit and mood settings share native capacity and schedule in local time', () => {
  const input = {
    userId: alice,
    habits: [habit],
    enabled: true,
    daily: { habitTime: '08:30', moodTime: '20:00' },
  };
  const plan = planDeviceReminders(input, new Date('2026-11-28T08:00:00'));
  assert.equal(plan.notifications.length, 60);
  assert.equal(plan.total, 90);
  assert.equal(plan.notifications[0].schedule.at.getHours(), 8);
  assert.equal(plan.notifications[0].schedule.at.getMinutes(), 30);
  assert.equal(plan.notifications[1].extra.habitId, habit.id);
  assert.equal(plan.notifications[2].title, 'How are you feeling?');
  assert.equal(new Set(plan.notifications.map((item) => item.id)).size, 60);
  assert.equal(planDeviceReminders({ ...input, enabled: false }, new Date()).total, 0);
  const changed = planDeviceReminders(
    { ...input, daily: { moodTime: '21:00' } },
    new Date('2026-11-28T08:00:00'),
  );
  assert.equal(changed.total, 60);
  assert.equal(changed.notifications[1].schedule.at.getHours(), 21);
});

test('offline appearance cache stays account scoped and never uploads a restored profile', async () => {
  const storage = memory();
  const cache = createProfileCache(storage);
  const aliceProfile = { ...useUserStore.getInitialState(), name: 'Alice', theme: 'dark' };
  await cache.save(alice, aliceProfile);
  assert.equal(await cache.read(bob), null);
  assert.equal((await cache.read(alice)).theme, 'dark');
  assert.equal((await cache.read(alice)).name, 'Alice');
  assert.equal('fetchFromSupabase' in (await cache.read(alice)), false);
  storage.records.set(`mobile-profile:${bob}`, '{broken');
  await assert.rejects(cache.read(bob));
  assert.equal((await cache.read(alice)).name, 'Alice');
});
