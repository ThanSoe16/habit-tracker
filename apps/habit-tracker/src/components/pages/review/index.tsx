'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { format, parseISO } from 'date-fns';
import { ChevronDown, ArrowUpRight } from 'lucide-react';
import { Flex } from '@radix-ui/themes';
import { HomeHeader } from '@/components/pages/(habit)/habits/_components/home-header';
import { HomeFilterButton } from '@/components/pages/(habit)/habits/_components/home-filter-button';
import { cn } from '@/utils/cn';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { useHabitSummary } from '@/features/habits/services/list-queries';
import { useMoodRange } from '@/features/mood/services/queries';
import { formatCurrency } from '@/features/budget/store/model';
import { getLocalDateString } from '@/utils/date-utils';
import { useReviewData } from '@/features/review/queries';
import {
  habitReview,
  reviewWeek,
  workoutDays,
  moodReview,
  spendingReview,
} from '@/features/review/summary';

type Week = ReturnType<typeof reviewWeek>;

export function WeeklyReview() {
  const [last, setLast] = useState(false);
  const [today, setToday] = useState<string>();
  useEffect(() => {
    const refresh = () => setToday(getLocalDateString());
    refresh();
    const timer = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  return (
    <div className="w-full max-w-lg mx-auto p-4 pb-32 flex flex-col min-h-screen space-y-3">
      <div className="shrink-0 space-y-1">
        <HomeHeader formattedDate="Weekly Review" />
      </div>
      {today ? (
        <ReviewPeriod today={today} last={last} onChange={setLast} />
      ) : (
        <Skeleton aria-label="Loading review dates" className="h-8 w-full rounded-full" />
      )}
    </div>
  );
}

function ReviewPeriod({
  today,
  last,
  onChange,
}: {
  today: string;
  last: boolean;
  onChange: (last: boolean) => void;
}) {
  const week = reviewWeek(today, last);
  return (
    <section className="flex-1 space-y-3" aria-label="Weekly summaries">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2" role="group" aria-label="Review period">
          <HomeFilterButton label="This week" selected={!last} onClick={() => onChange(false)} />
          <HomeFilterButton label="Last week" selected={last} onClick={() => onChange(true)} />
        </div>
        <p role="status" className="text-xs font-semibold text-muted-foreground">
          {week.label}
        </p>
      </div>
      <ReviewCards key={week.from} week={week} />
    </section>
  );
}

function ReviewCards({ week }: { week: Week }) {
  const habits = useHabitSummary(week.days);
  const moods = useMoodRange(week.from, week.to);
  const { sessions, expenses, cycle } = useReviewData(week);
  const habitsStats = habitReview(habits.habits, week.days);
  const { workouts, rests } = workoutDays(sessions.data ?? []);
  const mood = moodReview(week.days, moods.history, sessions.data);
  const spending = spendingReview(expenses.data ?? [], week);

  return (
    <>
      <ReviewCard
        title="Habits"
        emoji="✅"
        tone="bg-emerald-500/10"
        href="/generals/reports"
        status={habits}
      >
        {habitsStats.due ? (
          <>
            <Metric>
              {habitsStats.done} of {habitsStats.due} completed
            </Metric>
            <Progress
              aria-label="Scheduled habits completed"
              value={(100 * habitsStats.done) / habitsStats.due}
              className="h-2"
            />
            {habitsStats.rows[0].done > 0 && (
              <p>
                Most completed · {habitsStats.rows[0].name} ({habitsStats.rows[0].done})
              </p>
            )}
            {habitsStats.missed && (
              <p>
                Incomplete · {habitsStats.missed.name} (
                {habitsStats.missed.due - habitsStats.missed.done})
              </p>
            )}
          </>
        ) : (
          <p>No habits scheduled for these days.</p>
        )}
        <Details label="Habit breakdown">
          {habitsStats.rows.map((row) => (
            <Row key={row.id} label={row.name}>
              {row.done}/{row.due}
            </Row>
          ))}
        </Details>
      </ReviewCard>
      <ReviewCard
        title="Workout"
        emoji="🏋️"
        tone="bg-sky-500/10"
        href="/workout/history"
        status={sessions}
      >
        <Metric>
          {workouts.length} {workouts.length === 1 ? 'workout' : 'workouts'} · {rests.length} rest{' '}
          {rests.length === 1 ? 'day' : 'days'}
        </Metric>
        <p>Completed sessions and logged rest days</p>
        {cycle.isError ? (
          <Button variant="outline" size="sm" onClick={() => void cycle.refetch()}>
            Retry cycle progress
          </Button>
        ) : (
          cycle.data && (
            <p className="font-bold text-primary">
              Current cycle · Day {cycle.data.day} of {cycle.data.total} · {cycle.data.title}
            </p>
          )
        )}
        <Details label="Daily log">
          {week.days.map((day) => {
            const log = sessions.data?.find((item) => item.date_key === day);
            return (
              <Row key={day} label={format(parseISO(day), 'EEE d')}>
                {!log ? 'No log' : log.title + (log.completed ? '' : ' · Unfinished')}
              </Row>
            );
          })}
        </Details>
      </ReviewCard>
      <ReviewCard
        title="Mood"
        emoji="😊"
        tone="bg-amber-500/10"
        href="/mood/history"
        status={moods}
      >
        {mood.entries.length ? (
          <>
            <Metric>
              {mood.entries.length} {mood.entries.length === 1 ? 'check-in' : 'check-ins'}
            </Metric>
            <div className="flex flex-wrap gap-2 text-xl">
              {mood.entries.map((entry) => (
                <span key={entry.date} role="img" aria-label={entry.label}>
                  {entry.emoji}
                </span>
              ))}
            </div>
            {sessions.isError ? (
              <p>Retry Workout to compare moods.</p>
            ) : (
              sessions.data && (
                <>
                  <Row label="Workout days">
                    {mood.workouts.map((entry) => entry.emoji).join(' ') || '—'}
                  </Row>
                  <Row label="Logged rest days">
                    {mood.rests.map((entry) => entry.emoji).join(' ') || '—'}
                  </Row>
                </>
              )
            )}
          </>
        ) : (
          <p>No mood check-ins for these days.</p>
        )}
        <Details label="Daily moods">
          {mood.entries.map((entry) => (
            <Row key={entry.date} label={format(parseISO(entry.date), 'EEE d')}>
              {entry.emoji} {entry.label}
            </Row>
          ))}
        </Details>
      </ReviewCard>
      <ReviewCard
        title="Budget"
        emoji="💰"
        tone="bg-violet-500/10"
        href="/budget/expenses"
        status={expenses}
      >
        {spending.length === 0 && <p>No expenses this week or on the same days the week before.</p>}
        {spending.map(({ currency, total, change, categories }) => (
          <Flex key={currency} direction="column" gap="1">
            <Metric>
              {formatCurrency(total, currency)}
              {currency !== 'MMK' && ' ' + currency}
            </Metric>
            {categories.length > 0 && (
              <Row label={`Top category · ${categories[0][0]}`}>
                {formatCurrency(categories[0][1], currency)}
              </Row>
            )}
            <p>
              {change === 0
                ? 'Same spending as'
                : formatCurrency(Math.abs(change), currency) +
                  (change > 0 ? ' more than' : ' less than')}{' '}
              {format(parseISO(week.compareFrom), 'MMM d')}
              {week.compareFrom !== week.compareTo &&
                ' – ' + format(parseISO(week.compareTo), 'MMM d')}
            </p>
          </Flex>
        ))}
        <Details label="Spending by category">
          {spending.flatMap((row) =>
            row.categories.map(([name, amount]) => (
              <Row key={row.currency + name} label={name}>
                {formatCurrency(amount, row.currency)}
                {row.currency !== 'MMK' && ' ' + row.currency}
              </Row>
            )),
          )}
        </Details>
      </ReviewCard>
    </>
  );
}

function Metric({ children }: { children: ReactNode }) {
  return (
    <p className="text-base font-black tracking-tight text-foreground tabular-nums">{children}</p>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Flex justify="between" gap="2">
      <span className="min-w-0 break-words">{label}</span>
      <span className="text-right font-medium text-foreground">{children}</span>
    </Flex>
  );
}

function Details({ label, children }: { label: string; children: ReactNode[] }) {
  if (!children.length) return null;
  return (
    <details className="group border-t border-black/5 pt-2 dark:border-white/10">
      <summary className="flex cursor-pointer items-center justify-between font-bold text-foreground">
        {label}
        <ChevronDown aria-hidden className="size-4 group-open:rotate-180" />
      </summary>
      <Flex direction="column" gap="2" className="pt-3">
        {children}
      </Flex>
    </details>
  );
}

function ReviewCard({
  title,
  emoji,
  tone,
  href,
  status,
  children,
}: {
  title: string;
  emoji: string;
  tone: string;
  href: string;
  children: ReactNode;
  status: { isError: boolean; isPending: boolean; isLoaded?: boolean; refetch: () => unknown };
}) {
  return (
    <section className="bg-white/90 dark:bg-zinc-900 rounded-2xl p-2.5 shadow-xs border border-gray-100 dark:border-zinc-800 space-y-2.5">
      <h2 className="text-sm font-black text-gray-900 dark:text-white">
        <Link href={href} className="flex items-center gap-2 px-1 py-0.5">
          <span aria-hidden className="text-base">
            {emoji}
          </span>
          {title}
          <span className="ml-auto flex size-7 items-center justify-center rounded-full bg-gray-100 text-gray-600 dark:bg-zinc-800 dark:text-gray-300">
            <ArrowUpRight className="size-4" aria-hidden />
          </span>
        </Link>
      </h2>
      <Flex
        direction="column"
        gap="2"
        className={cn(
          'rounded-2xl border border-black/5 p-3.5 text-xs font-medium text-muted-foreground shadow-xs',
          tone,
        )}
      >
        {status.isError ? (
          <div role="alert">
            Couldn’t load {title.toLowerCase()}.{' '}
            <Button size="sm" variant="outline" onClick={() => void status.refetch()}>
              Retry
            </Button>
          </div>
        ) : (status.isLoaded ?? !status.isPending) ? (
          children
        ) : (
          <Skeleton aria-label={`Loading ${title}`} className="h-20 w-full" />
        )}
      </Flex>
    </section>
  );
}
