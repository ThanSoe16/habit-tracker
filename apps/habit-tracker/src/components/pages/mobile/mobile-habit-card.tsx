'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Flex } from '@radix-ui/themes';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from '@/components/ui/form';
import type { Habit } from '@/features/habits/types';
import { mobileHabits } from '@/features/habits/store/mobile-habit-store';
import { createHabitCompletion } from '@/features/habits/utils/completion';
import { normalize24HourTime } from '@/utils/time-utils';
import { MobileTimer } from './mobile-timer';

const reminderSchema = z.object({
  time: z.string().regex(/^$|^([01]\d|2[0-3]):[0-5]\d$/, 'Choose a valid time.'),
});

export function MobileHabitCard({
  habit,
  date,
  userId,
  today,
}: {
  habit: Habit;
  date: string;
  userId: string;
  today: boolean;
}) {
  const [timerOpen, setTimerOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const entry = habit.history[date];
  const completed = entry === true || (typeof entry === 'object' && entry.completed);
  const timed = habit.unitType === 'time' || habit.unitType === 'duration';
  const form = useForm<z.infer<typeof reminderSchema>>({
    resolver: zodResolver(reminderSchema),
    defaultValues: { time: habit.reminderTime ? normalize24HourTime(habit.reminderTime) : '' },
  });
  const dirty = form.formState.isDirty;
  useEffect(() => {
    if (!dirty)
      form.reset({ time: habit.reminderTime ? normalize24HourTime(habit.reminderTime) : '' });
  }, [habit.reminderTime, dirty, form]);
  async function toggle() {
    setPending(true);
    setError(null);
    try {
      await mobileHabits.change({
        habitId: habit.id,
        date,
        entry: completed ? null : createHabitCompletion(habit, date, ''),
      });
    } catch {
      setError('Could not save on this device. Keep the app open and retry.');
    } finally {
      setPending(false);
    }
  }
  async function setReminder({ time }: z.infer<typeof reminderSchema>) {
    form.clearErrors('root');
    try {
      await mobileHabits.change({ habitId: habit.id, reminderTime: time });
      form.reset({ time });
    } catch {
      form.setError('root', { message: 'Could not save reminder. Your input has been kept.' });
    }
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          {habit.emoji} {habit.name}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Flex direction="column" gap="4">
          {today && (
            <Flex gap="2" wrap="wrap">
              <Button
                type="button"
                variant={completed ? 'secondary' : 'default'}
                disabled={pending}
                onClick={() => void toggle()}
              >
                {pending
                  ? 'Saving…'
                  : completed
                    ? 'Undo completion'
                    : habit.habitKind === 'quit'
                      ? 'Mark avoided today'
                      : 'Complete today'}
              </Button>
              {timed && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setTimerOpen((open) => !open)}
                  aria-expanded={timerOpen}
                >
                  {timerOpen ? 'Hide timer' : 'Open timer'}
                </Button>
              )}
            </Flex>
          )}
          {error && <p role="alert">{error}</p>}
          {timerOpen && (
            <MobileTimer
              key={`${userId}:${habit.id}:${date}:${habit.goalValue}:${habit.timerMode}:${habit.timeUnit}`}
              habit={habit}
              userId={userId}
              date={date}
            />
          )}
          <Form {...form}>
            <form onSubmit={form.handleSubmit(setReminder)}>
              <fieldset disabled={form.formState.isSubmitting}>
                <Flex direction="column" gap="2">
                  <FormField
                    control={form.control}
                    name="time"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Reminder for {habit.name}</FormLabel>
                        <FormControl>
                          <Input type="time" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <p className="text-xs text-muted-foreground">
                    Local device time. Clear the time to turn off this habit’s reminder.
                  </p>
                  {form.formState.errors.root && (
                    <p role="alert">{form.formState.errors.root.message}</p>
                  )}
                  <Button type="submit" variant="outline" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting ? 'Saving…' : 'Save reminder'}
                  </Button>
                </Flex>
              </fieldset>
            </form>
          </Form>
        </Flex>
      </CardContent>
    </Card>
  );
}
