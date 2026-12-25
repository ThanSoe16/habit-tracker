import assert from 'node:assert/strict';
import test from 'node:test';
import {
  reviewWeek,
  habitReview,
  moodReview,
  workoutDays,
  spendingReview,
} from '../src/features/review/summary.ts';

test('review weeks start Monday and compare equal local calendar intervals across New Year', () => {
  const week = reviewWeek('2026-01-01', false);
  assert.equal(week.from, '2025-12-29');
  assert.equal(week.to, '2026-01-01');
  assert.equal(week.compareFrom, '2025-12-22');
  assert.equal(week.compareTo, '2025-12-25');
  const last = reviewWeek('2026-01-01', true);
  assert.equal(last.days.length, 7);
  assert.equal(last.to, '2025-12-28');
  assert.deepEqual(reviewWeek('2026-01-05', false).days, ['2026-01-05']);
  assert.equal(reviewWeek('2026-03-08', false).days.length, 7);
});

test('completion counts only scheduled occurrences, excluding tasks and future dates', () => {
  const habit = {
    id: 'a',
    name: 'Water',
    repeatDays: [1, 2, 3],
    history: { '2026-01-05': true, '2026-01-06': { completed: true }, '2026-01-08': true },
  };
  const rows = [
    habit,
    { ...habit, id: 'b', name: 'Walk', startDate: '2026-01-07', history: {} },
    { ...habit, id: 'task', type: 'task' },
  ];
  const result = habitReview(rows, reviewWeek('2026-01-08', false).days);
  assert.equal(result.done, 2);
  assert.equal(result.due, 4);
  assert.equal(result.rows[0].name, 'Water');
  assert.equal(result.rows.length, 2);
  assert.equal(habitReview([], []).due, 0);
});

test('mood comparison includes only checked-in days with finished workouts or explicit rest', () => {
  const days = reviewWeek('2026-01-09', false).days;
  const logs = [
    { date_key: days[0], completed: true, hasExercises: true },
    { date_key: days[1], completed: true, cycle: true, hasExercises: false },
    { date_key: days[2], completed: false, hasExercises: true },
    { date_key: days[3], completed: true, hasExercises: true },
  ];
  const moods = {
    [days[0]]: { label: 'Happy' },
    [days[1]]: { label: 'Good' },
    [days[2]]: { label: 'OK' },
    [days[4]]: { label: 'Calm' },
  };
  const mood = moodReview(days, moods, logs);
  assert.equal(mood.entries.length, 4);
  assert.deepEqual(
    mood.workouts.map((row) => row.label),
    ['Happy'],
  );
  assert.deepEqual(
    mood.rests.map((row) => row.label),
    ['Good'],
  );
  assert.equal(workoutDays(logs).workouts.length, 2);
  assert.equal(moodReview(days, moods).rests.length, 0);
});

test('spending compares like weekdays by currency, ranks categories and includes prior-only currencies', () => {
  const week = reviewWeek('2026-01-06', false);
  const entry = (date, amount, category = 'Food', currency = 'THB') => ({
    date,
    amount,
    category,
    currency,
  });
  const rows = spendingReview(
    [
      entry(week.from, 10.1),
      entry(week.to, 15.2),
      entry(week.to, 20, 'Travel'),
      entry(week.compareFrom, 45.1),
      entry(week.compareTo, 300, 'Taxi', 'MMK'),
      entry('2025-12-31', 500),
    ],
    week,
  );
  assert.equal(rows.length, 2);
  assert.equal(rows[0].change, 0.2);
  assert.equal(rows[0].categories[0][0], 'Food');
  assert.equal(rows[1].change, -300);
  assert.equal(rows[1].total, 0);
  assert.deepEqual(spendingReview([], week), []);
});

test('week totals use the same count and duration completions as the Home calendar', () => {
  const day = '2026-01-05';
  const habit = { name: 'Read', repeatDays: [1], goalValue: 2 };
  const rows = [
    { ...habit, id: 'count', unitType: 'count', history: { [day]: { count: '2' } } },
    {
      ...habit,
      id: 'timer',
      unitType: 'duration',
      timeUnit: 'min',
      history: { [day]: { timeTaken: '00:02:00' } },
    },
    { ...habit, id: 'partial', unitType: 'count', history: { [day]: { count: '1' } } },
  ];
  const { done, due } = habitReview(rows, [day]);
  assert.equal(done, 2);
  assert.equal(due, 3);
});
