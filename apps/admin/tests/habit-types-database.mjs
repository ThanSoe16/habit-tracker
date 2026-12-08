import './habit-settings-database.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';

const url = process.env.ADMIN_TEST_DATABASE_URL;
const admin = '11111111-1111-4111-8111-111111111111';
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const asUser = (query, user = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub='${user}'; ${query}`;
function sql(query, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected task settings to be rejected');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const json = (query) => JSON.parse(sql(query));
const settings = {
  type: 'task',
  start_date: '2027-01-15',
  specific_dates: ['2027-01-15'],
  unit_type: 'simple',
};
function publish(id, input = settings, frequency = 'specific', days = [], kind = 'build') {
  const payload = JSON.stringify(input).replaceAll("'", "''");
  return `SELECT public.publish_habit('${id}','One-time fixture','Complete this task once.','${kind}','${frequency}',ARRAY[${days.join(',')}]::integer[],'${payload}'::jsonb);`;
}
assert.equal(
  sql("SELECT count(*) FROM public.habit_announcements WHERE type IS DISTINCT FROM 'habit';"),
  '0',
);
const id = randomUUID();
const published = json(asUser(publish(id)));
assert.equal(published.type, 'task');
assert.deepEqual(json(asUser(publish(id))), published);
assert.equal(
  sql(asUser("SELECT count(*) FROM public.habit_announcements WHERE type='task';")),
  '1',
);
assert.ok(
  Number(sql(asUser("SELECT count(*) FROM public.habit_announcements WHERE type='habit';"))) > 1,
);
sql(asUser(publish(randomUUID()), alice), true);
sql(asUser(publish(id, { ...settings, type: 'habit' })), true);
for (const user of [alice, bob]) {
  const invitation = sql(
    `SELECT id FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${user}';`,
  );
  const saved = json(
    asUser(
      `SELECT public.respond_habit_invitation('${invitation}','accepted','2026-12-08');`,
      user,
    ),
  );
  const repeat = json(
    asUser(
      `SELECT public.respond_habit_invitation('${invitation}','accepted','2026-12-09');`,
      user,
    ),
  );
  assert.equal(saved.habit_id, repeat.habit_id);
  const task = json(
    asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${saved.habit_id}';`, user),
  );
  assert.equal(task.type, 'task');
  assert.equal(task.start_date, settings.start_date);
  assert.equal(task.frequency, 'specific');
  assert.deepEqual(task.specific_dates, [settings.start_date]);
  assert.deepEqual(task.repeat_days, []);
  assert.equal(task.unit_type, 'simple');
  assert.equal(task.user_id, user);
  assert.equal(
    sql(
      asUser(
        `SELECT count(*) FROM public.habits WHERE type='task' AND id='${saved.habit_id}';`,
        user,
      ),
    ),
    '1',
  );
  assert.equal(
    sql(
      asUser(
        `SELECT count(*) FROM public.habits WHERE type='habit' AND id='${saved.habit_id}';`,
        user,
      ),
    ),
    '0',
  );
  sql(
    asUser(
      `UPDATE public.habits SET history='{"2027-01-15":{"completed":true,"notes":"Done once"}}' WHERE id='${saved.habit_id}';`,
      user,
    ),
  );
}
for (const [input, frequency, days, kind] of [
  [{ ...settings, type: 'unknown' }, 'specific', [], 'build'],
  [{ ...settings, start_date: null }, 'specific', [], 'build'],
  [{ ...settings, specific_dates: ['2027-01-16'] }, 'specific', [], 'build'],
  [{ ...settings, specific_dates: ['2027-01-15', '2027-01-16'] }, 'specific', [], 'build'],
  [{ ...settings, unit_type: 'count', goal_value: 5, unit: 'pages' }, 'specific', [], 'build'],
  [{ ...settings, specific_dates: [] }, 'daily', [1], 'build'],
  [settings, 'specific', [], 'quit'],
])
  sql(asUser(publish(randomUUID(), input, frequency, days, kind)), true);
assert.equal(sql("SELECT count(*) FROM public.habit_announcements WHERE type='task';"), '1');
console.log(
  'PASS: separate regular/task lists, task fan-out, fixed single dates, owned task acceptance/actions, idempotency and task-only validation.',
);
