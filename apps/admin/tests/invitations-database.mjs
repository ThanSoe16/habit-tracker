// Runs the real migration chain and existing admin policy tests first.
import './database.mjs';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';

const url = process.env.ADMIN_TEST_DATABASE_URL;
const admin = '11111111-1111-4111-8111-111111111111';
const alice = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const bob = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const announcement = 'cccccccc-cccc-4ccc-8ccc-cccccccccccc';
const second = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
const asUser = (query, id = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub='${id}'; ${query}`;
function sql(query, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: query,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected database denial');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const json = (query) => JSON.parse(sql(query));
const publish = (id = announcement) =>
  `SELECT public.publish_habit('${id}','Read daily','Read one page each day.','build','daily','{}');`;
const respond = (id, decision = 'accepted') =>
  `SELECT public.respond_habit_invitation('${id}','${decision}','2026-12-08');`;
sql(
  `INSERT INTO auth.users(id,email) VALUES ('${alice}','alice@example.test'),('${bob}','bob@example.test');`,
);
for (const role of ['anon', 'authenticated']) {
  sql(`SET ROLE ${role}; ${publish()}`, true);
}
sql(asUser(publish(), alice), true);
sql(asUser(`SELECT portal_private.user_data_sources();`), true);
sql(
  asUser(`SELECT public.publish_habit('${announcement}','','Description','build','daily','{}');`),
  true,
);
sql(
  asUser(
    `SELECT public.publish_habit('${announcement}','Name','Description','build','weekly','{}');`,
  ),
  true,
);
sql(
  asUser(
    `SELECT public.publish_habit('${announcement}','Name','Description','build','weekly','{8}');`,
  ),
  true,
);
sql(
  asUser(
    `SELECT public.publish_habit('${announcement}','Name','Description','build','daily',NULL);`,
  ),
  true,
);
assert.equal(sql('SELECT count(*) FROM public.habit_announcements;'), '0');
const published = json(asUser(publish()));
assert.equal(published.recipients, Number(sql('SELECT count(*) FROM auth.users;')));
assert.deepEqual(json(asUser(publish())), published);
assert.equal(sql('SELECT count(*) FROM public.habit_announcements;'), '1');
assert.equal(sql('SELECT count(*) FROM public.habit_invitations;'), String(published.recipients));
sql(
  asUser(
    `SELECT public.publish_habit('${announcement}','Changed','Description','build','daily','{}');`,
  ),
  true,
);
const a = json(asUser('SELECT to_jsonb(i) FROM public.habit_invitations i;', alice));
const b = json(asUser('SELECT to_jsonb(i) FROM public.habit_invitations i;', bob));
assert.notEqual(a.id, b.id);
assert.equal(a.read_at, null);
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.habit_invitations WHERE id='${b.id}';`, alice)),
  '0',
);
assert.equal(sql(asUser('SELECT count(*) FROM public.habit_announcements;', alice)), '1');
sql(
  asUser(`UPDATE public.habit_invitations SET user_id='${bob}' WHERE id='${a.id}';`, alice),
  true,
);
sql(
  asUser(
    `UPDATE public.habit_invitations SET status='accepted',habit_id='fake',responded_at=now();`,
    alice,
  ),
  true,
);
sql(asUser(`DELETE FROM public.habit_invitations;`, alice), true);
sql(
  asUser(
    `INSERT INTO public.habit_invitations(announcement_id,user_id) VALUES('${announcement}','${alice}');`,
    alice,
  ),
  true,
);
sql(asUser(`UPDATE public.habit_announcements SET name='Changed';`), true);
sql(asUser(`SELECT public.read_habit_invitation('${b.id}');`, alice), true);
sql(asUser(respond(b.id), alice), true);
sql(`SET ROLE anon; ${respond(a.id)}`, true);
const read = json(asUser(`SELECT public.read_habit_invitation('${a.id}');`, alice));
assert.ok(read.read_at);
assert.equal(read.status, 'pending');
assert.equal(
  json(asUser(`SELECT public.read_habit_invitation('${a.id}');`, alice)).read_at,
  read.read_at,
);
assert.equal(
  sql(asUser('SELECT count(*) FROM public.habit_invitations WHERE read_at IS NULL;', alice)),
  '0',
);
assert.equal(
  sql(asUser('SELECT count(*) FROM public.habit_invitations WHERE read_at IS NULL;', bob)),
  '1',
);

// Two simultaneous acceptances must return one saved habit, even after the first
// transaction holds the invitation lock while the second request arrives.
function concurrent(query) {
  return new Promise((resolve, reject) => {
    const child = spawn('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1']);
    let output = '',
      error = '';
    child.stdout.on('data', (chunk) => {
      output += chunk;
    });
    child.stderr.on('data', (chunk) => {
      error += chunk;
    });
    child.on('error', reject);
    child.on('close', (code) =>
      code === 0 ? resolve(JSON.parse(output.trim())) : reject(new Error(error)),
    );
    child.stdin.end(query);
  });
}
const [accepted, duplicate] = await Promise.all([
  concurrent(asUser(respond(a.id), alice)),
  concurrent(asUser(respond(a.id), alice)),
]);
assert.equal(accepted.habit_id, duplicate.habit_id);
assert.equal(accepted.status, 'accepted');
assert.equal(sql(asUser('SELECT count(*) FROM public.habits;', alice)), '1');
const owned = json(
  asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${accepted.habit_id}';`, alice),
);
assert.equal(owned.name, 'Read daily');
assert.equal(owned.start_date, '2026-12-08');
assert.match(owned.created_at, /^\d{4}-\d{2}-\d{2}T.+Z$/);
assert.equal(owned.user_id, alice);
assert.deepEqual(owned.history, {});
assert.deepEqual(owned.repeat_days, [0, 1, 2, 3, 4, 5, 6]);
sql(
  asUser(
    `UPDATE public.habits SET history='{"2026-12-08":{"completed":true}}', name='My reading' WHERE id='${accepted.habit_id}';`,
    alice,
  ),
);
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.habits WHERE id='${accepted.habit_id}';`, bob)),
  '0',
);
assert.equal(
  sql(`SELECT name FROM public.habit_announcements WHERE id='${announcement}';`),
  'Read daily',
);
sql(asUser(respond(a.id, 'rejected'), alice), true);
assert.equal(json(asUser(respond(b.id, 'rejected'), bob)).status, 'rejected');
assert.equal(sql(asUser('SELECT count(*) FROM public.habits;', bob)), '0');
assert.equal(json(asUser(respond(b.id, 'rejected'), bob)).status, 'rejected');
sql(asUser(respond(b.id), bob), true);

sql(
  asUser(
    `SELECT public.publish_habit('${second}','Quit late snacks','Avoid snacks after dinner.','quit','weekly','{1,3}');`,
  ),
);
const bobWeekly = sql(
  `SELECT id FROM public.habit_invitations WHERE announcement_id='${second}' AND user_id='${bob}';`,
);
const weeklyAccepted = json(asUser(respond(bobWeekly), bob));
const weeklyHabit = json(
  asUser(`SELECT to_jsonb(h) FROM public.habits h WHERE id='${weeklyAccepted.habit_id}';`, bob),
);
assert.equal(weeklyHabit.habit_kind, 'quit');
assert.equal(weeklyHabit.frequency, 'weekly');
assert.deepEqual(weeklyHabit.repeat_days, [1, 3]);
const next = sql(
  `SELECT id FROM public.habit_invitations WHERE announcement_id='${second}' AND user_id='${alice}';`,
);
sql(asUser(`SELECT public.respond_habit_invitation('${next}',NULL,'2026-12-08');`, alice), true);
sql(`UPDATE auth.users SET banned_until=now()+interval '1 hour' WHERE id='${alice}';`);
assert.equal(sql(asUser('SELECT count(*) FROM public.habit_invitations;', alice)), '0');
sql(asUser(respond(next), alice), true);
sql(asUser(`SELECT public.read_habit_invitation('${next}');`, alice), true);
sql(
  `UPDATE auth.users SET banned_until=NULL WHERE id='${alice}'; DELETE FROM public.portal_admins WHERE user_id='${admin}';`,
);
sql(asUser(publish('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee')), true);
sql(
  `INSERT INTO auth.users(id,email) VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','late@example.test');`,
);
assert.equal(
  sql(
    asUser(
      'SELECT count(*) FROM public.habit_announcements;',
      'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
    ),
  ),
  '0',
);
sql(asUser(`DELETE FROM public.habits WHERE id='${accepted.habit_id}';`, alice));
assert.equal(json(asUser(respond(a.id), alice)).habit_id, accepted.habit_id);
assert.equal(sql(asUser('SELECT count(*) FROM public.habits;', alice)), '0');
console.log(
  'PASS: publication fan-out, retry safety, recipient isolation, read counts, concurrent acceptance, owned habit actions, rejection, validation, live bans, revocation and late signups.',
);
