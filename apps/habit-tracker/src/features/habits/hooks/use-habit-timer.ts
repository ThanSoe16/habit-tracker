'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { z } from 'zod';
import { indexedDbStorage } from '@/lib/native/indexed-db-storage';
import { createQueuedStorage } from '@/lib/native/queued-storage';
import {
  timerSessionSchema,
  timerSeconds,
  timerReachedGoal,
  pauseTimer,
  claimTimerCompletion,
  type TimerSession,
} from '../utils/timer-session';
import { createTimerSound } from '../utils/timer-sound';

/** The interval only renders the clock. Durable timestamps own elapsed time. */
export function useHabitTimer(
  initialSeconds: number,
  goalSeconds: number,
  isCountDown: boolean,
  sessionKey: string,
) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  const soundRef = useRef<ReturnType<typeof createTimerSound> | null>(null);
  const [runtime] = useState(() => {
    const initial: TimerSession = {
      seconds: initialSeconds,
      goalSeconds,
      down: isCountDown,
      anchorMs: null,
      notified: isCountDown ? initialSeconds === 0 : initialSeconds >= goalSeconds,
    };
    const queue = createQueuedStorage(
      async () => indexedDbStorage,
      () => {},
    );
    const store = create<{ session: TimerSession }>()(
      persist(() => ({ session: initial }), {
        name: `habit-timer:${sessionKey}`,
        version: 1,
        skipHydration: true,
        storage: createJSONStorage(() => queue.storage),
        partialize: ({ session }) => ({ session }),
        merge: (value, current) => {
          if (value === undefined) return current;
          const saved = z.object({ session: timerSessionSchema }).parse(value);
          return saved.session.goalSeconds === goalSeconds && saved.session.down === isCountDown
            ? saved
            : current;
        },
        migrate: () => {
          throw new Error('Unsupported saved timer version.');
        },
      }),
    );
    return { store, queue, key: sessionKey };
  });
  const session = runtime.store((state) => state.session);
  const seconds = timerSeconds(session, now);
  const isRunning = session.anchorMs !== null && !(session.down && seconds === 0);
  const active = useRef(true);

  useEffect(() => {
    active.current = true;
    void Promise.resolve(runtime.store.persist.rehydrate()).then(() => {
      if (!active.current) return;
      if (!runtime.store.persist.hasHydrated())
        setError('Could not open your saved timer. Close and reopen to retry.');
      else {
        setNow(Date.now());
        setReady(true);
      }
    });
    const refresh = () => setNow(Date.now());
    const interval = setInterval(refresh, 500);
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      active.current = false;
      clearInterval(interval);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
      soundRef.current?.dispose();
      soundRef.current = null;
    };
  }, [runtime]);

  const save = useCallback(
    async (next: TimerSession) => {
      runtime.store.setState({ session: next });
      try {
        await runtime.queue.flush();
        if (active.current) setError(null);
        return true;
      } catch {
        if (active.current) setError('Timer is not saved on this device. Retry before closing.');
        return false;
      }
    },
    [runtime],
  );

  useEffect(() => {
    if (!ready) return;
    const result = claimTimerCompletion(runtime.store.getState().session, now);
    if (result.session !== runtime.store.getState().session) {
      // Persist the completion latch before making sound, including after reopening.
      void save(result.session).then((saved) => {
        if (
          saved &&
          result.notify &&
          active.current &&
          runtime.store.getState().session === result.session
        )
          soundRef.current?.play();
      });
    }
  }, [now, ready, runtime, save]);

  useEffect(() => {
    if (!isRunning || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | undefined;
    let disposed = false;
    void navigator.wakeLock
      .request('screen')
      .then((value) => {
        if (disposed) void value.release();
        else lock = value;
      })
      .catch(() => {});
    return () => {
      disposed = true;
      void lock?.release().catch(() => {});
    };
  }, [isRunning]);

  const mutate = (change: (value: TimerSession, time: number) => TimerSession) => {
    if (!ready || runtime.key !== sessionKey) return;
    const time = Date.now();
    setNow(time);
    void save(change(runtime.store.getState().session, time));
  };
  return {
    seconds,
    isRunning,
    ready,
    error,
    toggleRunning: () => {
      soundRef.current ??= createTimerSound();
      soundRef.current.prepare();
      mutate((value, time) =>
        value.anchorMs !== null
          ? pauseTimer(value, time)
          : value.down && timerReachedGoal(value, time)
            ? value
            : { ...value, anchorMs: time },
      );
    },
    reset: () =>
      mutate((value) => ({
        ...value,
        seconds: value.down ? value.goalSeconds : 0,
        anchorMs: null,
        notified: false,
      })),
    pause: async () => {
      if (!ready) return false;
      const time = Date.now();
      setNow(time);
      return save(pauseTimer(runtime.store.getState().session, time));
    },
    adjustMinute: (minutes: number) =>
      mutate((value, time) => {
        const seconds = Math.max(
          0,
          Math.min(
            value.down ? value.goalSeconds : Infinity,
            timerSeconds(value, time) + minutes * 60,
          ),
        );
        const next = { ...value, seconds, anchorMs: value.anchorMs === null ? null : time };
        return timerReachedGoal(next, time) ? next : { ...next, notified: false };
      }),
    retry: async () => {
      try {
        await runtime.queue.retry();
        if (active.current) setError(null);
      } catch {
        if (active.current) setError('Timer is still not saved. Keep the app open and retry.');
      }
    },
  };
}
