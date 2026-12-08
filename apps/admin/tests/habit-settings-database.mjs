import './invitations-database.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const url = process.env.ADMIN_TEST_DATABASE_URL;
const admin = '11111111-1111-4111-8111-111111111111';
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
function sql(query, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected a settings validation failure');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const literal = (value) => `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`;
const asUser = (query, id = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub='${id}'; ${query}`;
const json = (query) => JSON.parse(sql(query));
const settings = {
  start_date: '2027-01-15',
  specific_dates: [],
  unit_type: 'simple',
  goal_value: null,
  timer_mode: null,
  time_unit: null,
  unit: null,
};
function publish(id, frequency, days, input) {
  return `SELECT public.publish_habit('${id}','Configured habit','Configured goal and schedule.','build','${frequency}',ARRAY[${days.join(',')}]::integer[],${literal(input)});`;
}
sql(`INSERT INTO public.portal_admins(user_id) VALUES('${admin}');`);
const scenarios = [
  { frequency: 'daily', days: [1, 2, 3, 4, 5], input: settings },
  {
    frequency: 'monthly',
    days: [1, 15, 31],
    input: { ...settings, unit_type: 'duration', goal_value: 25, timer_mode: 'down' },
  },
  {
    frequency: 'specific',
    days: [],
    input: {
      ...settings,
      specific_dates: ['2027-01-16', '2027-02-01'],
      unit_type: 'duration',
      goal_value: 10,
      timer_mode: 'up',
    },
  },
  ...['hr', 'min', 'sec'].map((time_unit) => ({
    frequency: 'daily',
    days: [0, 6],
    input: { ...settings, unit_type: 'time', goal_value: 2, time_unit },
  })),
  {
    frequency: 'monthly',
    days: [2, 28],
    input: { ...settings, unit_type: 'count', goal_value: 20, unit: 'pages' },
  },
];
for (const scenario of scenarios) {
  const id = randomUUID();
  const published = json(asUser(publish(id, scenario.frequency, scenario.days, scenario.input)));
  assert.equal(published.frequency, scenario.frequency);
  assert.deepEqual(published.repeat_days, scenario.days);
  assert.deepEqual(
    json(asUser(publish(id, scenario.frequency, scenario.days, scenario.input))),
    published,
  );
  sql(
    asUser(
      publish(id, scenario.frequency, scenario.days, {
        ...scenario.input,
        start_date: '2027-01-16',
      }),
    ),
    true,
  );
  sql(
    asUser(publish(randomUUID(), scenario.frequency, scenario.days, scenario.input), alice),
    true,
  );
  for (const user of [alice, bob]) {
    const invitation = sql(
      `SELECT id FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${user}';`,
    );
    const accepted = json(
      asUser(
        `SELECT public.respond_habit_invitation('${invitation}','accepted','2026-12-08');`,
        user,
      ),
    );
    const habit = json(
      asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${accepted.habit_id}';`, user),
    );
    for (const [field, value] of Object.entries(scenario.input))
      assert.deepEqual(habit[field], value, `${scenario.input.unit_type}: ${field}`);
    assert.equal(habit.frequency, scenario.frequency);
    assert.deepEqual(habit.repeat_days, scenario.days);
    assert.equal(habit.user_id, user);
    assert.deepEqual(habit.history, {});
    sql(
      asUser(
        `UPDATE public.habits SET history='{"2027-01-15":{"completed":true,"count":"20"}}' WHERE id='${accepted.habit_id}';`,
        user,
      ),
    );
  }
}
const invalid = [
  ['monthly', [0], settings],
  ['monthly', [32], settings],
  ['monthly', [], settings],
  ['daily', [1,1], settings],
  ['specific', [], settings],
  ['specific', [1], { ...settings, specific_dates: ['2027-01-16'] }],
  ['specific', [], { ...settings, specific_dates: ['2027-01-14'] }],
  ['specific', [], { ...settings, specific_dates: [null] }],
  ['specific', [], { ...settings, specific_dates: ['2027-01-16','2027-01-16'] }],
  ['daily', [1], { ...settings, specific_dates: ['2027-01-16'] }],
  ['daily', [1], { ...settings, start_date: '2027-02-30' }],
  ['daily', [1], { ...settings, unit_type: 'unknown' }],
  ['daily', [1], { ...settings, unit_type: 'count', goal_value: null, unit: 'pages' }],
  ['daily', [1], { ...settings, unit_type: 'count', goal_value: 0, unit: 'pages' }],
  ['daily', [1], { ...settings, unit_type: 'count', goal_value: 0.5, unit: 'pages' }],
  ['daily', [1], { ...settings, unit_type: 'count', goal_value: 20, unit: ' ' }],
  ['daily', [1], { ...settings, unit_type: 'duration', goal_value: 20, timer_mode: null }],
  ['daily', [1], { ...settings, unit_type: 'time', goal_value: 20, time_unit: 'days' }],
  ['daily', [1], { ...settings, user_id: bob }],
];
const before = sql('SELECT count(*) FROM public.habit_announcements;');
for (const [frequency, days, input] of invalid)
  sql(asUser(publish(randomUUID(), frequency, days, input)), true);
assert.equal(sql('SELECT count(*) FROM public.habit_announcements;'), before);
console.log(
  'PASS: all measurement modes, countdown/up, hours/minutes/seconds, monthly/specific/weekday schedules, fixed start dates, independent copies, retry conflicts and database validation.',
);
