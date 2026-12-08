import test from 'node:test';
import assert from 'node:assert/strict';
import { createAnnouncementService } from '../src/features/habit-announcements/services/api.ts';
import {
  draftValues,
  announcementSchema,
} from '../src/features/habit-announcements/types/index.ts';
import { announcementKeys } from '../src/features/habit-announcements/services/query-keys.ts';

const id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const values = {
  type: 'habit',
  name: ' Read ',
  description: ' Read a page. ',
  habitKind: 'build',
  frequency: 'daily',
  repeatDays: [0, 1, 2, 3, 4, 5, 6],
  startDate: '2027-01-15',
  specificDates: [],
  unitType: 'simple',
  goalValue: 1,
  timerMode: 'down',
  timeUnit: 'min',
  unit: 'Count',
  endHabitEnabled: false,
  endHabitMode: 'date',
  endHabitDate: '',
  endHabitDays: 365,
};
const savedDraft = {
  type: 'habit',
  id,
  name: 'Read',
  description: 'Read a page.',
  habit_kind: 'build',
  frequency: 'daily',
  repeat_days: values.repeatDays,
  start_date: values.startDate,
  specific_dates: [],
  unit_type: 'simple',
  goal_value: null,
  timer_mode: null,
  time_unit: null,
  unit: null,
  created_at: '2026-12-08T00:00:00Z',
  end_habit_date: null,
  end_habit_days: null,
  status: 'draft',
  published_at: null,
  revision: 1,
};

function fixture({ result = { data: null, error: null }, identity = id } = {}) {
  const calls = [];
  return {
    calls,
    service: createAnnouncementService(
      {
        auth: {
          getSession: async () => ({ data: { session: { user: { id: identity } } }, error: null }),
        },
        rpc: async (...args) => {
          calls.push(args);
          return result;
        },
      },
      id,
    ),
  };
}
test('draft creation validates details and schedules before making a database request', async () => {
  const { service, calls } = fixture();
  for (const invalid of [
    { ...values, name: ' ' },
    { ...values, description: ' ' },
    { ...values, frequency: 'weekly', repeatDays: [] },
    { ...values, frequency: 'daily', repeatDays: [] },
    { ...values, frequency: 'weekly', repeatDays: [8] },
    { ...values, frequency: 'monthly', repeatDays: [0] },
    { ...values, frequency: 'specific', repeatDays: [], specificDates: [] },
    { ...values, frequency: 'specific', repeatDays: [], specificDates: ['2027-01-14'] },
    { ...values, unitType: 'count', unit: '' },
    { ...values, unitType: 'duration', goalValue: 0 },
    { ...values, startDate: 'not-a-date' },
  ])
    await assert.rejects(service.saveDraft(id, invalid));
  assert.deepEqual(calls, []);
});
test('an account change prevents draft saving using the previous admin scope', async () => {
  const { service, calls } = fixture({ identity: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' });
  await assert.rejects(service.saveDraft(id, values));
  assert.deepEqual(calls, []);
});
test('draft creation uses a stable caller ID, explicit trimmed fields and a confirmed response', async () => {
  const saved = savedDraft;
  const { service, calls } = fixture({ result: { data: saved, error: null } });
  assert.deepEqual(await service.saveDraft(id, values), saved);
  assert.deepEqual(calls[0], [
    'save_habit_draft',
    {
      p_id: id,
      p_expected_revision: undefined,
      p_name: 'Read',
      p_description: 'Read a page.',
      p_habit_kind: 'build',
      p_frequency: 'daily',
      p_repeat_days: values.repeatDays,
      p_settings: {
        type: 'habit',
        end_habit_date: null,
        end_habit_days: null,
        start_date: values.startDate,
        specific_dates: [],
        unit_type: 'simple',
        goal_value: null,
        timer_mode: null,
        time_unit: null,
        unit: null,
      },
    },
  ]);
  await assert.rejects(
    fixture({ result: { data: null, error: {} } }).service.saveDraft(id, values),
  );
  await assert.rejects(fixture().service.saveDraft(id, values));
});

test('all measurement modes and schedule details are explicitly mapped for draft creation', async () => {
  for (const [unitType, expected] of [
    ['duration', { goal_value: 25, timer_mode: 'up', time_unit: null, unit: null }],
    ['time', { goal_value: 25, timer_mode: null, time_unit: 'sec', unit: null }],
    ['count', { goal_value: 25, timer_mode: null, time_unit: null, unit: 'pages' }],
  ]) {
    const { service, calls } = fixture();
    // A malformed response still lets us inspect the validated request payload.
    await assert.rejects(
      service.saveDraft(id, {
        ...values,
        frequency: 'monthly',
        repeatDays: [1, 15, 31],
        unitType,
        goalValue: 25,
        timerMode: 'up',
        timeUnit: 'sec',
        unit: ' pages ',
      }),
    );
    assert.deepEqual(calls[0][1].p_settings, {
      type: 'habit',
      end_habit_date: null,
      end_habit_days: null,
      start_date: values.startDate,
      specific_dates: [],
      unit_type: unitType,
      ...expected,
    });
    assert.deepEqual(calls[0][1].p_repeat_days, [1, 15, 31]);
  }
});

test('one-time task drafts use a single fixed date and reject recurring or measured task input', async () => {
  const task = {
    ...values,
    type: 'task',
    frequency: 'specific',
    repeatDays: [],
    specificDates: [],
  };
  const { service, calls } = fixture();
  await assert.rejects(service.saveDraft(id, task)); // Stub response is intentionally incomplete.
  assert.equal(calls[0][1].p_settings.type, 'task');
  assert.deepEqual(calls[0][1].p_settings.specific_dates, [values.startDate]);
  const denied = fixture();
  for (const invalid of [
    { ...task, frequency: 'daily' },
    { ...task, unitType: 'count' },
    { ...task, habitKind: 'quit' },
  ])
    await assert.rejects(denied.service.saveDraft(id, invalid));
  assert.deepEqual(denied.calls, []);
});

test('regular and task lists filter before pagination and use separate cache keys', async () => {
  for (const type of ['habit', 'task']) {
    const calls = [];
    const builder = {
      then: (resolve) => Promise.resolve({ data: [], error: null, count: 0 }).then(resolve),
    };
    for (const method of ['select', 'eq', 'order', 'range', 'abortSignal'])
      builder[method] = (...args) => {
        calls.push([method, ...args]);
        return builder;
      };
    const service = createAnnouncementService(
      {
        auth: { getSession: async () => ({ data: { session: { user: { id } } }, error: null }) },
        from: () => builder,
      },
      id,
    );
    await service.list(2, type, new AbortController().signal);
    assert.deepEqual(
      calls.find(([method]) => method === 'eq'),
      ['eq', 'type', type],
    );
    assert.deepEqual(
      calls.find(([method]) => method === 'range'),
      ['range', 20, 39],
    );
    assert.notDeepEqual(
      announcementKeys.list(id, 2, 'habit'),
      announcementKeys.list(id, 2, 'task'),
    );
  }
});

test('end conditions validate before saving a draft and send only the active mode', async () => {
  for (const invalid of [
    { ...values, endHabitEnabled: true, endHabitDate: '2027-01-14' },
    { ...values, endHabitEnabled: true, endHabitDate: '' },
    { ...values, endHabitEnabled: true, endHabitMode: 'days', endHabitDays: 0 },
    { ...values, endHabitEnabled: true, endHabitMode: 'days', endHabitDays: 1.5 },
    { ...values, type: 'task', frequency: 'specific', repeatDays: [], endHabitEnabled: true },
    {
      ...values,
      frequency: 'specific',
      repeatDays: [],
      specificDates: ['2027-02-01'],
      endHabitEnabled: true,
      endHabitDate: '2027-01-31',
    },
  ]) {
    const { service, calls } = fixture();
    await assert.rejects(service.saveDraft(id, invalid));
    assert.deepEqual(calls, []);
  }
  for (const [input, date, days] of [
    [
      { ...values, endHabitEnabled: true, endHabitMode: 'date', endHabitDate: '2027-12-31' },
      '2027-12-31',
      null,
    ],
    [{ ...values, endHabitEnabled: true, endHabitMode: 'days', endHabitDays: 365 }, null, 365],
    [
      {
        ...values,
        endHabitEnabled: false,
        endHabitMode: 'days',
        endHabitDate: '2027-12-31',
        endHabitDays: 14,
      },
      null,
      null,
    ],
  ]) {
    const { service, calls } = fixture();
    await assert.rejects(service.saveDraft(id, input)); // Inspect the request despite the stub's incomplete response.
    assert.equal(calls[0][1].p_settings.end_habit_date, date);
    assert.equal(calls[0][1].p_settings.end_habit_days, days);
  }
});

test('draft editing supplies the captured revision and keeps all saved settings', async () => {
  const row = {
    ...savedDraft,
    unit_type: 'duration',
    goal_value: 25,
    timer_mode: 'up',
    end_habit_days: 30,
  };
  const editable = draftValues(row);
  assert.equal(announcementSchema.safeParse(editable).success, true);
  assert.equal(editable.endHabitMode, 'days');
  assert.equal(editable.endHabitDays, 30);
  assert.equal(editable.timerMode, 'up');
  const { service, calls } = fixture({ result: { data: { ...row, revision: 2 }, error: null } });
  const saved = await service.saveDraft(id, editable, 1);
  assert.equal(saved.revision, 2);
  assert.equal(calls[0][0], 'save_habit_draft');
  assert.equal(calls[0][1].p_expected_revision, 1);
  assert.equal(calls[0][1].p_settings.end_habit_days, 30);
  const task = draftValues({
    ...savedDraft,
    type: 'task',
    frequency: 'specific',
    repeat_days: [],
    specific_dates: [values.startDate],
  });
  assert.deepEqual(task.specificDates, []);
  assert.equal(announcementSchema.safeParse(task).success, true);
});

test('manual publication uses only ID and revision, and confirms the published result', async () => {
  const published = {
    ...savedDraft,
    status: 'published',
    published_at: '2026-12-08T07:00:00Z',
    revision: 2,
    recipients: 5,
  };
  const { service, calls } = fixture({ result: { data: published, error: null } });
  assert.deepEqual(await service.publish(id, 1), published);
  assert.deepEqual(calls, [['publish_habit_draft', { p_id: id, p_expected_revision: 1 }]]);
  await service.publish(id, 1);
  assert.deepEqual(calls[1], calls[0]);
  for (const data of [
    null,
    savedDraft,
    { ...published, published_at: null },
    { ...published, recipients: -1 },
  ])
    await assert.rejects(fixture({ result: { data, error: null } }).service.publish(id, 1));
});

test('invalid publication and edit revisions cannot reach the database', async () => {
  const { service, calls } = fixture();
  for (const revision of [undefined, 0, -1, 1.5, 2147483647])
    await assert.rejects(service.publish(id, revision));
  await assert.rejects(service.publish('invalid', 1));
  await assert.rejects(service.saveDraft(id, values, 0));
  assert.deepEqual(calls, []);
  const stale = fixture({ identity: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' });
  await assert.rejects(stale.service.publish(id, 1));
  assert.deepEqual(stale.calls, []);
});

test('locked drafts and revision conflicts are actionable errors, not successful writes', async () => {
  for (const code of ['40001', '55000']) {
    const { service } = fixture({
      result: { data: null, error: { code, message: 'private backend detail' } },
    });
    await assert.rejects(service.saveDraft(id, values, 1), /Refresh the table/);
  }
  await assert.rejects(
    fixture({ result: { data: null, error: { code: '40001' } } }).service.publish(id, 1),
    /review it before publishing/,
  );
  await assert.rejects(
    fixture({
      result: { data: null, error: { code: 'XX000', message: 'private backend detail' } },
    }).service.publish(id, 1),
    /Retry to safely confirm/,
  );
  await assert.rejects(
    fixture({
      result: {
        data: { ...savedDraft, status: 'published', published_at: '2026-12-08' },
        error: null,
      },
    }).service.saveDraft(id, values),
  );
});

function responseFixture(result, identities = [id]) {
  const calls = [];
  let sessionRead = 0;
  const service = createAnnouncementService(
    {
      auth: {
        getSession: async () => ({
          data: {
            session: { user: { id: identities[Math.min(sessionRead++, identities.length - 1)] } },
          },
          error: null,
        }),
      },
      rpc: (name, args) => ({
        abortSignal: async (signal) => {
          calls.push([name, args, signal]);
          return result;
        },
      }),
    },
    id,
  );
  return { service, calls };
}
const responseCounts = {
  announcement_id: id,
  total: 1234,
  accepted: 100,
  rejected: 34,
  pending: 1100,
};
test('response counts use one scoped, abortable aggregate with complete totals', async () => {
  const { service, calls } = responseFixture({ data: responseCounts, error: null });
  const signal = new AbortController().signal;
  assert.deepEqual(await service.responseCounts(id, signal), responseCounts);
  assert.deepEqual(calls, [['habit_invitation_response_counts', { p_id: id }, signal]]);
  const zero = { announcement_id: id, total: 0, accepted: 0, rejected: 0, pending: 0 };
  assert.deepEqual(
    await responseFixture({ data: zero, error: null }).service.responseCounts(id, signal),
    zero,
  );
});
test('failed, incomplete or mismatched response counts never become zeros', async () => {
  for (const result of [
    { data: null, error: {} },
    { data: null, error: null },
    { data: { ...responseCounts, pending: -1 }, error: null },
    { data: { ...responseCounts, accepted: 0 }, error: null },
    { data: { ...responseCounts, total: 1.5 }, error: null },
    { data: { announcement_id: id, total: 0 }, error: null },
    {
      data: { ...responseCounts, announcement_id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' },
      error: null,
    },
  ])
    await assert.rejects(
      responseFixture(result).service.responseCounts(id, new AbortController().signal),
    );
});
test('response counts validate identity and IDs and isolate caches from list mutations', async () => {
  const signal = new AbortController().signal;
  const invalid = responseFixture({ data: responseCounts, error: null });
  await assert.rejects(invalid.service.responseCounts('invalid', signal));
  assert.deepEqual(invalid.calls, []);
  const other = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const changed = responseFixture({ data: responseCounts, error: null }, [other]);
  await assert.rejects(changed.service.responseCounts(id, signal));
  assert.deepEqual(changed.calls, []);
  const late = responseFixture({ data: responseCounts, error: null }, [id, other]);
  await assert.rejects(late.service.responseCounts(id, signal));
  assert.notDeepEqual(
    announcementKeys.responseCounts(id, id),
    announcementKeys.responseCounts(other, id),
  );
  assert.notDeepEqual(
    announcementKeys.responseCounts(id, id),
    announcementKeys.responseCounts(id, other),
  );
  const listPrefix = announcementKeys.lists(id);
  assert.deepEqual(announcementKeys.list(id, 1, 'habit').slice(0, listPrefix.length), listPrefix);
  assert.notDeepEqual(
    announcementKeys.responseCounts(id, id).slice(0, listPrefix.length),
    listPrefix,
  );
});
