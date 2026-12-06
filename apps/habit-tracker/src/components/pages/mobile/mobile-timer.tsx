'use client';

import { useState } from 'react';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { useHabitTimer } from '@/features/habits/hooks/use-habit-timer';
import type { Habit } from '@/features/habits/types';
import { getInitialTimerSeconds, getTimerProgress } from '@/features/habits/utils/timer-progress';
import { formatTimeTakenDisplay } from '@/utils/time-utils';
import { mobileHabits } from '@/features/habits/store/mobile-habit-store';

export function MobileTimer({
  habit,
  date,
  userId,
}: {
  habit: Habit;
  date: string;
  userId: string;
}) {
  const entry = habit.history[date];
  const goal =
    (habit.goalValue || 10) * (habit.timeUnit === 'hr' ? 3600 : habit.timeUnit === 'sec' ? 1 : 60);
  const down = habit.timerMode === 'down';
  const timer = useHabitTimer(
    getInitialTimerSeconds(typeof entry === 'object' ? entry.timeTaken : undefined, goal, down),
    goal,
    down,
    `${userId}:${habit.id}:${date}`,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setSaving(true);
    setError(null);
    try {
      if (!(await timer.pause()))
        throw new Error('Save the timer on this device before saving progress.');
      const progress = getTimerProgress(timer.seconds, goal, down);
      await mobileHabits.change({
        habitId: habit.id,
        date,
        entry: {
          ...(typeof entry === 'object' ? entry : {}),
          completed: progress.completed,
          timeTaken: progress.timeTaken,
        },
      });
    } catch {
      setError('Could not save progress on this device. Retry before closing.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <Flex direction="column" gap="3">
      <p role="timer" aria-label={`${habit.name} ${down ? 'remaining' : 'elapsed'}`}>
        {formatTimeTakenDisplay(timer.seconds)} {down ? 'remaining' : 'elapsed'}
      </p>
      {!timer.ready && <p role="status">Opening saved timer…</p>}
      <Flex gap="2" wrap="wrap">
        <Button
          type="button"
          disabled={!timer.ready || saving || (down && timer.seconds === 0)}
          onClick={timer.toggleRunning}
        >
          {timer.isRunning ? 'Pause' : 'Start / Resume'}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!timer.ready || saving}
          onClick={timer.reset}
        >
          Reset timer
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={!timer.ready || saving}
          onClick={() => void save()}
        >
          {saving ? 'Saving…' : 'Save progress'}
        </Button>
      </Flex>
      {(timer.error || error) && <p role="alert">{timer.error || error}</p>}
      {timer.error && timer.ready && (
        <Button type="button" variant="outline" onClick={() => void timer.retry()}>
          Retry timer save
        </Button>
      )}
      <p className="text-xs text-muted-foreground">
        Closing this panel keeps a running timer active. Pause to stop it.
      </p>
    </Flex>
  );
}
