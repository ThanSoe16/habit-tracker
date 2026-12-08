// Exercise the legacy flow first, then prove the draft-status upgrade preserves it.
import './habit-end-conditions-database.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';

const url = process.env.ADMIN_TEST_DATABASE_URL;
const admin = '11111111-1111-4111-8111-111111111111';
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const secondAdmin = randomUUID();
const asUser = (query, user = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub='${user}'; ${query}`;
function sql(query, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected draft/publication denial');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const json = (query) => JSON.parse(sql(query));
const before = sql('SELECT count(*) FROM public.habit_invitations;');
sql(
  readFileSync(
    new URL(
      '../../habit-tracker/supabase/migrations/20261208144015_habit_announcement_status.sql',
      import.meta.url,
    ),
    'utf8',
  ),
);
assert.equal(sql('SELECT count(*) FROM public.habit_invitations;'), before);
assert.equal(
  sql(
    "SELECT count(*) FROM public.habit_announcements WHERE status<>'published' OR published_at<>created_at OR revision<>1;",
  ),
  '0',
);
sql(
  `INSERT INTO auth.users(id,email) VALUES('${secondAdmin}','status-admin@example.test'); INSERT INTO public.portal_admins(user_id) VALUES('${secondAdmin}');`,
);
const settings = {
  type: 'habit',
  start_date: '2027-01-15',
  specific_dates: [],
  unit_type: 'duration',
  goal_value: 25,
  timer_mode: 'up',
  end_habit_days: 30,
};
function save(id, input = settings, revision = null, name = 'Draft habit') {
  const payload = JSON.stringify(input).replaceAll("'", "''");
  return `SELECT public.save_habit_draft('${id}','${name}','Editable until published.','build','${input.type === 'task' ? 'specific' : 'daily'}','${input.type === 'task' ? '{}' : '{0,1,2,3,4,5,6}'}','${payload}',${revision ?? 'NULL'});`;
}
const publish = (id, revision = 1) => `SELECT public.publish_habit_draft('${id}',${revision});`;
const invitationCount = (id) =>
  sql(`SELECT count(*) FROM public.habit_invitations WHERE announcement_id='${id}';`);
const stored = (id) =>
  json(`SELECT to_jsonb(a) FROM public.habit_announcements a WHERE id='${id}';`);
const id = randomUUID();
for (const query of [save(id), publish(id)]) {
  sql(`SET ROLE anon; ${query}`, true);
  sql(asUser(query, alice), true);
  sql(`SET ROLE authenticated; SET request.jwt.claim.sub=''; ${query}`, true);
}
const draft = json(asUser(save(id)));
assert.equal(draft.status, 'draft');
assert.equal(draft.published_at, null);
assert.equal(draft.revision, 1);
assert.equal(invitationCount(id), '0');
assert.deepEqual(json(asUser(save(id))), draft);
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.habit_announcements WHERE id='${id}';`, alice)),
  '0',
);
sql(asUser(save(id, settings, null, 'Conflicting create')), true);
sql(asUser(save(id, settings), secondAdmin), true);
const edited = json(
  asUser(save(id, { ...settings, goal_value: 45 }, 1, 'Updated draft'), secondAdmin),
);
assert.equal(edited.name, 'Updated draft');
assert.equal(edited.goal_value, 45);
assert.equal(edited.revision, 2);
assert.equal(edited.created_by, admin);
assert.equal(edited.created_at, draft.created_at);
assert.equal(invitationCount(id), '0');
assert.deepEqual(
  json(asUser(save(id, { ...settings, goal_value: 45 }, 1, 'Updated draft'), secondAdmin)),
  edited,
);
sql(asUser(save(id, { ...settings, goal_value: 60 }, 1, 'Stale edit')), true);
sql(asUser(publish(id, 1)), true);
assert.deepEqual(stored(id), edited);
for (const query of [
  `UPDATE public.habit_announcements SET status='published',published_at=now() WHERE id='${id}';`,
  `UPDATE public.habit_announcements SET created_by='${alice}' WHERE id='${id}';`,
  `DELETE FROM public.habit_announcements WHERE id='${id}';`,
  `INSERT INTO public.habit_invitations(announcement_id,user_id) VALUES('${id}','${alice}');`,
])
  sql(asUser(query), true);
for (const input of [
  { ...settings, status: 'published' },
  { ...settings, published_at: '2027-01-01' },
  { ...settings, revision: 10 },
  { ...settings, goal_value: 0 },
  { ...settings, end_habit_days: 0 },
  { ...settings, repeat_days: [9] },
])
  sql(asUser(save(randomUUID(), input)), true);
sql(asUser(save(randomUUID(), settings, 1)), true);
assert.deepEqual(stored(id), edited);
const lateUser = randomUUID();
sql(`INSERT INTO auth.users(id,email) VALUES('${lateUser}','late-user@example.test');`);
function concurrent(query) {
  return new Promise((resolve, reject) => {
    const child = spawn('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1']);
    let output = '',
      error = '';
    child.stdout.on('data', (x) => (output += x));
    child.stderr.on('data', (x) => (error += x));
    child.on('error', reject);
    child.on('close', (code) => resolve({ code, output: output.trim(), error }));
    child.stdin.end(query);
  });
}
const results = await Promise.all([
  concurrent(asUser(publish(id, 2))),
  concurrent(asUser(publish(id, 2))),
]);
for (const result of results) assert.equal(result.code, 0, result.error);
const published = JSON.parse(results[0].output);
assert.deepEqual(JSON.parse(results[1].output), published);
assert.equal(published.status, 'published');
assert.equal(published.revision, 3);
assert.ok(published.published_at);
assert.equal(published.recipients, Number(sql('SELECT count(*) FROM auth.users;')));
assert.equal(invitationCount(id), String(published.recipients));
assert.equal(
  sql(
    `SELECT count(*) FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${lateUser}';`,
  ),
  '1',
);
assert.equal(
  sql(asUser(`SELECT name FROM public.habit_announcements WHERE id='${id}';`, alice)),
  'Updated draft',
);
for (const query of [
  save(id, { ...settings, goal_value: 60 }, 3),
  save(id),
  `UPDATE public.habit_announcements SET status='draft',published_at=NULL WHERE id='${id}';`,
  `UPDATE public.habit_announcements SET name='Changed' WHERE id='${id}';`,
])
  sql(asUser(query), true);
// Even accidental privileged updates cannot turn off or edit a published snapshot.
sql(
  `UPDATE public.habit_announcements SET status='draft',published_at=NULL WHERE id='${id}';`,
  true,
);
sql(`UPDATE public.habit_announcements SET name='Changed' WHERE id='${id}';`, true);
assert.equal(stored(id).name, 'Updated draft');
assert.equal(stored(id).status, 'published');
const invitation = sql(
  `SELECT id FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${alice}';`,
);
const accepted = json(
  asUser(`SELECT public.respond_habit_invitation('${invitation}','accepted','2027-01-15');`, alice),
);
const own = json(
  asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${accepted.habit_id}';`, alice),
);
assert.equal(own.name, 'Updated draft');
assert.equal(own.goal_value, 45);
assert.equal(own.end_habit_days, 30);
// Older API clients cannot bypass the new manual publication action.
const legacy = randomUUID();
const savedLegacy = json(
  asUser(
    `SELECT public.publish_habit('${legacy}','Legacy draft','No automatic notification.','build','daily','{}');`,
  ),
);
assert.equal(savedLegacy.status, 'draft');
assert.equal(savedLegacy.recipients, 0);
assert.equal(invitationCount(legacy), '0');
const taskId = randomUUID();
const task = {
  type: 'task',
  start_date: '2027-01-15',
  specific_dates: ['2027-01-15'],
  unit_type: 'simple',
};
json(asUser(save(taskId, task)));
const taskEdit = json(
  asUser(save(taskId, { ...task, start_date: '2027-01-16', specific_dates: ['2027-01-16'] }, 1)),
);
assert.equal(taskEdit.revision, 2);
assert.equal(invitationCount(taskId), '0');
json(asUser(publish(taskId, 2)));
sql(asUser(save(taskId, task, 3)), true);
// Either the edit wins and stale publication fails, or publication wins and the edit fails.
const raceId = randomUUID();
json(asUser(save(raceId)));
const race = await Promise.all([
  concurrent(asUser(save(raceId, { ...settings, goal_value: 70 }, 1, 'Race edit'))),
  concurrent(asUser(publish(raceId, 1))),
]);
assert.equal(race.filter((x) => x.code === 0).length, 1);
if (stored(raceId).status === 'published') {
  assert.equal(stored(raceId).goal_value, 25);
  assert.notEqual(invitationCount(raceId), '0');
} else {
  assert.equal(stored(raceId).goal_value, 70);
  assert.equal(invitationCount(raceId), '0');
}
// A fan-out failure rolls back the switch as well as every invitation.
const rollbackId = randomUUID();
const rollbackDraft = json(asUser(save(rollbackId)));
sql(`CREATE FUNCTION public.test_status_fanout_failure() RETURNS trigger LANGUAGE plpgsql AS $body$
  BEGIN IF NEW.announcement_id='${rollbackId}'::uuid THEN RAISE EXCEPTION 'synthetic fanout failure'; END IF; RETURN NEW; END $body$;
  CREATE TRIGGER test_status_fanout_failure BEFORE INSERT ON public.habit_invitations FOR EACH ROW EXECUTE FUNCTION public.test_status_fanout_failure();`);
sql(asUser(publish(rollbackId)), true);
assert.deepEqual(stored(rollbackId), rollbackDraft);
assert.equal(invitationCount(rollbackId), '0');
sql(
  'DROP TRIGGER test_status_fanout_failure ON public.habit_invitations; DROP FUNCTION public.test_status_fanout_failure();',
);
json(asUser(publish(rollbackId)));
// Account deletion still cleans the creator FK without changing the published snapshot.
const removedCreator = randomUUID(),
  retainedId = randomUUID();
sql(
  `INSERT INTO auth.users(id,email) VALUES('${removedCreator}','removed-creator@example.test'); INSERT INTO public.portal_admins(user_id) VALUES('${removedCreator}');`,
);
json(asUser(save(retainedId), removedCreator));
json(asUser(publish(retainedId), removedCreator));
sql(`DELETE FROM auth.users WHERE id='${removedCreator}';`);
assert.equal(stored(retainedId).created_by, null);
assert.equal(stored(retainedId).status, 'published');

const protectedId = randomUUID();
json(asUser(save(protectedId)));
sql(`DELETE FROM public.portal_admins WHERE user_id='${secondAdmin}';`);
for (const query of [save(protectedId, settings, 1, 'Denied'), publish(protectedId)])
  sql(asUser(query, secondAdmin), true);
sql(`UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id='${admin}';`);
for (const query of [save(protectedId, settings, 1, 'Denied'), publish(protectedId)])
  sql(asUser(query), true);
sql(`UPDATE auth.users SET banned_until=NULL WHERE id='${admin}';`);
assert.equal(stored(protectedId).name, 'Draft habit');
assert.equal(invitationCount(protectedId), '0');
console.log(
  'PASS: legacy backfill; private editable drafts; ordinary/anonymous/revoked/blocked denial; revision conflicts; publish-time fan-out; concurrent idempotent publication; immutable published snapshots; task status; edit/publish races; accepted settings.',
);
