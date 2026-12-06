'use client';

import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { z } from 'zod';
import { partitionStore } from '@/lib/supabase/partition-store';
import { indexedDbStorage } from '@/lib/native/indexed-db-storage';
import { createQueuedStorage } from '@/lib/native/queued-storage';
import { habitRecordSchema, type Habit } from '../types';
import {
  applyMobilePatch,
  mobilePatchSchema,
  overlayMobilePatches,
  syncMobilePatches,
  type MobilePatch,
} from '../services/mobile-patches';

const snapshotSchema = z.object({
  habits: z.array(habitRecordSchema),
  pending: z.array(mobilePatchSchema),
  remindersEnabled: z.boolean(),
});
type Snapshot = z.infer<typeof snapshotSchema>;
type State = Snapshot & {
  userId: string | null;
  ready: boolean;
  hydrationError: boolean;
  storageError: boolean;
  syncing: boolean;
  syncError: string | null;
};
const empty = (): State => ({
  habits: [],
  pending: [],
  remindersEnabled: true,
  userId: null,
  ready: false,
  hydrationError: false,
  storageError: false,
  syncing: false,
  syncError: null,
});

export function createMobileHabitRuntime(storage: StateStorage) {
  let generation = 0;
  let syncing: Promise<void> | undefined;
  const queue = createQueuedStorage(
    async () => storage,
    (_saving, failed) => {
      status({ storageError: failed });
    },
  );
  // Status changes must not themselves persist (including storage reporting callbacks).
  const store = create<State>()(
    persist(empty, {
      name: 'mobile-habits:signed-out',
      version: 1,
      skipHydration: true,
      storage: createJSONStorage(() => queue.storage),
      partialize: ({ habits, pending, remindersEnabled }) => ({
        habits,
        pending,
        remindersEnabled,
      }),
      merge: (value, current) => ({
        ...current,
        ...(value === undefined ? {} : snapshotSchema.parse(value)),
      }),
      migrate: () => {
        throw new Error('Unsupported device data version. Saved data has been kept.');
      },
      onRehydrateStorage: () => {
        const expected = generation;
        return (_state, error) => {
          if (expected === generation) status({ hydrationError: Boolean(error) });
        };
      },
    }),
  );
  function status(value: Partial<State>) {
    const { storage: saved } = store.persist.getOptions();
    store.persist.setOptions({
      storage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    });
    store.setState(value);
    store.persist.setOptions({ storage: saved });
  }
  // createQueuedStorage reports asynchronously, after store initialization.
  const originalSet = store.setState;
  function assertAccount(expected: number, userId: string) {
    if (expected !== generation || store.getState().userId !== userId)
      throw new Error('Your session changed.');
  }
  async function commit(patch: Partial<Snapshot>) {
    originalSet(patch);
    await queue.flush();
  }
  return {
    store,
    async selectAccount(userId: string | null) {
      const expected = ++generation;
      syncing = undefined;
      await partitionStore(store, `mobile-habits:${userId ?? 'signed-out'}`, Boolean(userId));
      if (generation !== expected) return;
      status({ userId, ready: Boolean(userId) && !store.getState().hydrationError });
    },
    async change(input: Omit<MobilePatch, 'token'>) {
      const state = store.getState();
      if (!state.userId || !state.ready || state.hydrationError)
        throw new Error('Open your signed-in account first.');
      const patch = mobilePatchSchema.parse({ ...input, token: crypto.randomUUID() });
      if (!state.habits.some((habit) => habit.id === patch.habitId))
        throw new Error('This habit is unavailable.');
      await commit({
        habits: state.habits.map((habit) => applyMobilePatch(habit, patch)),
        pending: [...state.pending, patch],
      });
    },
    async setRemindersEnabled(remindersEnabled: boolean) {
      const state = store.getState();
      if (!state.userId || !state.ready) throw new Error('Open your signed-in account first.');
      await commit({ remindersEnabled });
    },
    async retryStorage() {
      await queue.retry();
    },
    async acceptRemote(userId: string, habit: Habit | null, id: string) {
      const state = store.getState();
      if (state.userId !== userId || !state.ready) return;
      const rows = state.habits.filter((item) => item.id !== id);
      await commit({
        habits: overlayMobilePatches(habit ? [...rows, habit] : rows, state.pending),
      });
    },
    async discardPending(habitId: string) {
      const state = store.getState();
      if (!state.userId || !state.ready || state.syncing)
        throw new Error('Wait for sync to finish.');
      await commit({ pending: state.pending.filter((patch) => patch.habitId !== habitId) });
      status({ syncError: null });
    },
    sync(
      fetch: () => Promise<Habit[]>,
      save: (userId: string, patch: MobilePatch) => Promise<Habit>,
    ) {
      if (syncing) return syncing;
      const userId = store.getState().userId;
      if (!userId || !store.getState().ready) return Promise.resolve();
      const expected = generation;
      const assertCurrent = () => assertAccount(expected, userId);
      status({ syncing: true, syncError: null });
      const task = (async () => {
        try {
          await queue.flush();
          await syncMobilePatches(
            [...store.getState().pending],
            (patch) => save(userId, patch),
            async (patch, saved) => {
              const pending = store.getState().pending.filter((item) => item.token !== patch.token);
              await commit({
                pending,
                habits: store
                  .getState()
                  .habits.map((habit) =>
                    habit.id === saved.id ? overlayMobilePatches([saved], pending)[0] : habit,
                  ),
              });
            },
            assertCurrent,
          );
          const remote = await fetch();
          assertCurrent();
          const pending = store.getState().pending;
          const missing = store
            .getState()
            .habits.filter(
              (habit) =>
                !remote.some((item) => item.id === habit.id) &&
                pending.some((patch) => patch.habitId === habit.id),
            );
          await commit({ habits: overlayMobilePatches([...remote, ...missing], pending) });
        } catch (error) {
          if (expected === generation)
            status({
              syncError: error instanceof Error ? error.message : 'Sync failed. Please retry.',
            });
        } finally {
          if (expected === generation) {
            status({ syncing: false });
            syncing = undefined;
          }
        }
      })();
      syncing = task;
      return task;
    },
  };
}

export const mobileHabits = createMobileHabitRuntime(indexedDbStorage);
export const useMobileHabits = mobileHabits.store;
