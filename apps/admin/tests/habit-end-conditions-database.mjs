import './habit-types-database.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const url = process.env.ADMIN_TEST_DATABASE_URL;
const admin = '11111111-1111-4111-8111-111111111111';
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const asUser = (query, user = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub='${user}'; ${query}`;
function sql(query, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected end-condition rejection');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const json = (query) => JSON.parse(sql(query));
const base = { type: 'habit', start_date: '2027-01-15', specific_dates: [], unit_type: 'simple' };
function publish(id, input, frequency = 'daily', days = [0, 1, 2, 3, 4, 5, 6]) {
  const payload = JSON.stringify(input).replaceAll("'", "''");
  return `SELECT public.publish_habit('${id}','Bounded habit','A habit with an end condition.','build','${frequency}',ARRAY[${days.join(',')}]::integer[],'${payload}'::jsonb);`;
}
assert.equal(
  sql(
    'SELECT count(*) FROM public.habit_announcements WHERE end_habit_date IS NOT NULL OR end_habit_days IS NOT NULL;',
  ),
  '0',
);
for (const condition of [
  { end_habit_date: '2027-01-17', end_habit_days: null },
  { end_habit_date: null, end_habit_days: 1 },
  { end_habit_date: null, end_habit_days: 3 },
  { end_habit_date: null, end_habit_days: 365 },
  { end_habit_date: null, end_habit_days: null },
]) {
  const id = randomUUID(),
    input = { ...base, ...condition };
  const published = json(asUser(publish(id, input)));
  assert.deepEqual(json(asUser(publish(id, input))), published);
  assert.equal(published.end_habit_date, condition.end_habit_date);
  assert.equal(published.end_habit_days, condition.end_habit_days);
  sql(asUser(publish(id, { ...input, end_habit_date: '2027-01-18', end_habit_days: null })), true);
  sql(asUser(publish(randomUUID(), input), alice), true);
  const invitation = sql(
    `SELECT id FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${alice}';`,
  );
  const accepted = json(
    asUser(
      `SELECT public.respond_habit_invitation('${invitation}','accepted','2026-12-08');`,
      alice,
    ),
  );
  const repeat = json(
    asUser(
      `SELECT public.respond_habit_invitation('${invitation}','accepted','2026-12-09');`,
      alice,
    ),
  );
  assert.equal(accepted.habit_id, repeat.habit_id);
  const habit = json(
    asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${accepted.habit_id}';`, alice),
  );
  assert.equal(habit.end_habit_date, condition.end_habit_date);
  assert.equal(habit.end_habit_days, condition.end_habit_days);
  assert.equal(habit.start_date, base.start_date);
  assert.equal(habit.type, 'habit');
}
const before = sql('SELECT count(*) FROM public.habit_announcements;');
for (const input of [
  { ...base, end_habit_date: '2027-01-14' },
  { ...base, end_habit_date: '2027-01-16', end_habit_days: 2 },
  { ...base, end_habit_days: 0 },
  { ...base, end_habit_days: -1 },
  { ...base, end_habit_days: 1.5 },
  { ...base, end_habit_days: 2147483648 },
  { ...base, start_date: null, end_habit_days: 3 },
  { ...base, start_date: '9999-12-31', end_habit_days: 2 },
])
  sql(asUser(publish(randomUUID(), input)), true);
sql(
  asUser(
    publish(
      randomUUID(),
      { ...base, specific_dates: ['2027-01-18'], end_habit_days: 3 },
      'specific',
      [],
    ),
  ),
  true,
);
sql(
  asUser(
    publish(
      randomUUID(),
      { ...base, type: 'task', specific_dates: [base.start_date], end_habit_date: base.start_date },
      'specific',
      [],
    ),
  ),
  true,
);
assert.equal(sql('SELECT count(*) FROM public.habit_announcements;'), before);
console.log(
  'PASS: existing publications remain unbounded; date/days/no-end modes, owned acceptance, retry conflicts, task exclusion, inclusive-bound validation and specific-date bounds.',
);
