import test from 'node:test';
import assert from 'node:assert/strict';
import { createNotificationService } from '../src/features/notifications/services/api.ts';
import { isHabitRequiredOnDate } from '../src/utils/date-utils.ts';
import { mapHabitRow } from '../src/features/habits/types/habit-row.ts';
import { createHabitCompletion } from '../src/features/habits/utils/completion.ts';
import {
  describeHabitMeasurement,
  describeHabitSchedule,
  describeHabitEndCondition,
  calculateEndDate,
  calculateDurationDays,
} from '@habit-tracker/habit-settings';

const userId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const id = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const invitation = {
  id,
  user_id: userId,
  announcement_id: id,
  status: 'pending',
  habit_id: null,
  read_at: null,
  responded_at: null,
  created_at: '2026-12-08T00:00:00Z',
};
function fixture(result) {
  const calls = [];
  const builder = {
    then: (resolve, reject) => Promise.resolve(result).then(resolve, reject),
  };
  for (const method of ['select', 'eq', 'is', 'order', 'range', 'abortSignal']) {
    builder[method] = (...args) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  return {
    calls,
    service: createNotificationService(
      {
        from: (table) => {
          calls.push(['from', table]);
          return builder;
        },
        rpc: async (...args) => {
          calls.push(['rpc', ...args]);
          return result;
        },
      },
      userId,
    ),
  };
}
test('notification pages are account scoped, bounded, ordered and abortable', async () => {
  const notification = {
    ...invitation,
    habit_announcements: {
      type: 'habit',
      name: 'Read',
      description: 'Read a page.',
      habit_kind: 'build',
      end_habit_date: null,
      end_habit_days: null,
      frequency: 'daily',
      repeat_days: [],
      start_date: '2027-01-15',
      specific_dates: [],
      unit_type: 'simple',
      goal_value: null,
      timer_mode: null,
      time_unit: null,
      unit: null,
    },
  };
  const { service, calls } = fixture({ data: [notification], error: null, count: 11 });
  const signal = new AbortController().signal;
  const page = await service.list(2, signal);
  assert.equal(page.rows[0].id, id);
  assert.equal(page.total, 11);
  assert.deepEqual(
    calls.find(([method]) => method === 'eq'),
    ['eq', 'user_id', userId],
  );
  assert.deepEqual(
    calls.filter(([method]) => method === 'order'),
    [
      ['order', 'created_at', { ascending: false }],
      ['order', 'id', { ascending: false }],
    ],
  );
  assert.deepEqual(
    calls.find(([method]) => method === 'range'),
    ['range', 10, 19],
  );
  assert.equal(calls.at(-1)[1], signal);
});
test('failed, truncated or malformed reads never appear as an empty success', async () => {
  for (const result of [
    { data: [], error: { code: '42501' }, count: 0 },
    { data: null, error: null, count: 0 },
    { data: [], error: null, count: null },
    { data: [], error: null, count: 1 },
    { data: [invitation], error: null, count: 1 },
  ])
    await assert.rejects(fixture(result).service.list(1, new AbortController().signal));
  await assert.rejects(
    fixture({ error: {}, count: null }).service.unread(new AbortController().signal),
  );
});
test('invalid pages, IDs, decisions and dates fail before any request', async () => {
  const { service, calls } = fixture({ data: invitation, error: null });
  await assert.rejects(service.list(0, new AbortController().signal));
  await assert.rejects(service.read('invalid'));
  await assert.rejects(service.respond(id, 'pending', '2026-12-08'));
  await assert.rejects(service.respond(id, 'accepted', 'bad-date'));
  assert.deepEqual(calls, []);
});
test('responses return confirmed records and failures remain retryable errors', async () => {
  const saved = {
    ...invitation,
    status: 'accepted',
    habit_id: 'saved-personal-habit',
    responded_at: '2026-12-08T00:00:00Z',
  };
  const { service, calls } = fixture({ data: saved, error: null });
  assert.deepEqual(await service.respond(id, 'accepted', '2026-12-08'), saved);
  assert.deepEqual(calls[0], [
    'rpc',
    'respond_habit_invitation',
    { p_id: id, p_decision: 'accepted', p_start_date: '2026-12-08' },
  ]);
  await assert.rejects(
    fixture({ data: null, error: {} }).service.respond(id, 'accepted', '2026-12-08'),
  );
  await assert.rejects(fixture({ data: null, error: null }).service.read(id));
});
test('daily accepted habits remain actionable on later days', () => {
  const habit = { frequency: 'daily', repeatDays: [0, 1, 2, 3, 4, 5, 6], startDate: '2026-12-08' };
  assert.equal(isHabitRequiredOnDate(habit, new Date('2026-12-09T12:00:00')), true);
  assert.equal(isHabitRequiredOnDate(habit, new Date('2026-12-07T12:00:00')), false);
});

test('accepted settings drive schedules and completion values in the existing habit flow', () => {
  const row = {
    type: 'habit',
    id,
    name: 'Configured',
    color: '#6366F1',
    frequency: 'specific',
    repeat_days: [],
    start_date: '2027-01-15',
    specific_dates: ['2027-01-16'],
    unit_type: 'time',
    goal_value: 30,
    time_unit: 'sec',
    timer_mode: null,
    unit: null,
  };
  const habit = mapHabitRow(row);
  assert.equal(isHabitRequiredOnDate(habit, new Date('2027-01-16T12:00:00')), true);
  assert.equal(isHabitRequiredOnDate(habit, new Date('2027-01-17T12:00:00')), false);
  assert.equal(createHabitCompletion(habit, '2027-01-16', '').timeTaken, '00:30');
  assert.equal(describeHabitMeasurement(row), 'Time · 30 seconds');
  assert.equal(describeHabitSchedule(row), 'Specific dates: 2027-01-16');
  const monthly = mapHabitRow({
    ...row,
    frequency: 'monthly',
    repeat_days: [1, 15, 31],
    specific_dates: [],
    unit_type: 'count',
    goal_value: 20,
    unit: 'pages',
  });
  assert.equal(isHabitRequiredOnDate(monthly, new Date('2027-02-15T12:00:00')), true);
  assert.equal(isHabitRequiredOnDate(monthly, new Date('2027-02-16T12:00:00')), false);
  assert.equal(createHabitCompletion(monthly, '2027-02-15', '').count, '20');
});

test('accepted one-time tasks are actionable only on their task date', () => {
  const row = {
    id,
    type: 'task',
    name: 'One-time',
    color: '#6366F1',
    frequency: 'specific',
    repeat_days: [],
    start_date: '2027-01-15',
    specific_dates: ['2027-01-15'],
    unit_type: 'simple',
    goal_value: null,
    timer_mode: null,
    time_unit: null,
    unit: null,
  };
  const task = mapHabitRow(row);
  assert.equal(task.type, 'task');
  assert.equal(isHabitRequiredOnDate(task, new Date('2027-01-14T12:00:00')), false);
  assert.equal(isHabitRequiredOnDate(task, new Date('2027-01-15T12:00:00')), true);
  assert.equal(isHabitRequiredOnDate(task, new Date('2027-01-16T12:00:00')), false);
  assert.deepEqual(createHabitCompletion(task, '2027-01-15', 'Finished'), {
    completed: true,
    notes: 'Finished',
  });
  assert.equal(describeHabitSchedule(row), 'One-time on 2027-01-15');
});

test('accepted end conditions use inclusive calendar days in the existing habit scheduler', () => {
  const base = {
    id,
    name: 'Bounded habit',
    color: '#6366F1',
    type: 'habit',
    frequency: 'daily',
    repeat_days: [0, 1, 2, 3, 4, 5, 6],
    start_date: '2027-01-15',
    specific_dates: [],
    unit_type: 'simple',
    goal_value: null,
    timer_mode: null,
    time_unit: null,
    unit: null,
  };
  for (const end of [
    { end_habit_date: '2027-01-17', end_habit_days: null },
    { end_habit_date: null, end_habit_days: 3 },
  ]) {
    const habit = mapHabitRow({ ...base, ...end });
    assert.equal(isHabitRequiredOnDate(habit, new Date('2027-01-17T12:00:00')), true);
    assert.equal(isHabitRequiredOnDate(habit, new Date('2027-01-18T12:00:00')), false);
    assert.match(describeHabitEndCondition({ ...base, ...end }), /2027-01-17/);
  }
  assert.equal(calculateEndDate('2026-12-08', 365), '2027-12-07');
  assert.equal(calculateEndDate('2028-02-28', 3), '2028-03-01');
  assert.equal(calculateEndDate('2027-01-15', 1), '2027-01-15');
  assert.equal(calculateDurationDays('2028-02-28', '2028-03-01'), 3);
  assert.equal(calculateEndDate('2027-01-15', 0), '');
  assert.equal(calculateEndDate('9999-12-31', 2), '');
});
