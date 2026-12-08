import './habit-status-database.mjs';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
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
  if (denied) assert.notEqual(result.status, 0, 'Expected aggregate access denial');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const json = (query) => JSON.parse(sql(query));
sql(
  readFileSync(
    new URL(
      '../../habit-tracker/supabase/migrations/20261208145714_habit_invitation_response_counts.sql',
      import.meta.url,
    ),
    'utf8',
  ),
);
const counts = (id) => `SELECT public.habit_invitation_response_counts('${id}');`;
const save = (id, task = false) =>
  `SELECT public.save_habit_draft('${id}','Count responses','Aggregate responses without exposing users.','build','${task ? 'specific' : 'daily'}','${task ? '{}' : '{0,1,2,3,4,5,6}'}','${JSON.stringify({ type: task ? 'task' : 'habit', start_date: '2027-01-15', specific_dates: task ? ['2027-01-15'] : [], unit_type: 'simple' })}');`;
const publish = (id) => `SELECT public.publish_habit_draft('${id}',1);`;
function expected(id) {
  return json(
    `SELECT jsonb_build_object('announcement_id','${id}','total',count(*),'accepted',count(*) FILTER(WHERE status='accepted'),'rejected',count(*) FILTER(WHERE status='rejected'),'pending',count(*) FILTER(WHERE status='pending')) FROM public.habit_invitations WHERE announcement_id='${id}';`,
  );
}
const id = randomUUID(),
  taskId = randomUUID();
json(asUser(save(id)));
assert.deepEqual(json(asUser(counts(id))), {
  announcement_id: id,
  total: 0,
  accepted: 0,
  rejected: 0,
  pending: 0,
});
for (const query of [
  counts(id),
  `SELECT portal_private.habit_invitation_response_counts('${id}');`,
]) {
  sql(`SET ROLE anon; ${query}`, true);
  sql(asUser(query, alice), true);
  sql(asUser(query, ''), true);
}
sql(asUser(counts(randomUUID())), true);
sql(asUser('SELECT public.habit_invitation_response_counts(NULL);'), true);
// Counts must not be truncated at the Data API's typical 1000-row limit.
sql(
  `INSERT INTO auth.users(id,email) SELECT gen_random_uuid(),'response-'||n||'@example.test' FROM generate_series(1,1005) n;`,
);
const published = json(asUser(publish(id)));
assert.ok(published.recipients > 1000);
const initial = json(asUser(counts(id)));
assert.equal(initial.total, published.recipients);
assert.equal(initial.pending, published.recipients);
assert.equal(initial.accepted, 0);
assert.equal(initial.rejected, 0);
const invitation = (user) =>
  sql(
    `SELECT id FROM public.habit_invitations WHERE announcement_id='${id}' AND user_id='${user}';`,
  );
const aliceInvitation = invitation(alice),
  bobInvitation = invitation(bob);
json(asUser(`SELECT public.read_habit_invitation('${aliceInvitation}');`, alice));
assert.deepEqual(json(asUser(counts(id))), initial); // Read does not mean accepted.
json(
  asUser(
    `SELECT public.respond_habit_invitation('${aliceInvitation}','accepted','2027-01-15');`,
    alice,
  ),
);
json(
  asUser(
    `SELECT public.respond_habit_invitation('${bobInvitation}','rejected','2027-01-15');`,
    bob,
  ),
);
const answered = json(asUser(counts(id)));
assert.deepEqual(answered, {
  announcement_id: id,
  total: initial.total,
  accepted: 1,
  rejected: 1,
  pending: initial.total - 2,
});
assert.deepEqual(answered, expected(id));
json(
  asUser(
    `SELECT public.respond_habit_invitation('${aliceInvitation}','accepted','2027-01-15');`,
    alice,
  ),
);
assert.deepEqual(json(asUser(counts(id))), answered);
// Admin aggregate access grants no cross-recipient row access.
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.habit_invitations WHERE announcement_id='${id}';`)),
  '1',
);
sql(asUser(counts(id), alice), true); // Even a recipient cannot read the aggregate.
json(asUser(save(taskId, true)));
json(asUser(publish(taskId)));
assert.deepEqual(json(asUser(counts(taskId))), expected(taskId));
assert.equal(json(asUser(counts(taskId))).accepted, 0); // No mixing announcements.
const lateUser = randomUUID();
sql(
  `INSERT INTO auth.users(id,email) VALUES('${lateUser}','after-count-publication@example.test');`,
);
assert.deepEqual(json(asUser(counts(id))), answered); // Only actual invitations count.
sql(`UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id='${admin}';`);
sql(asUser(counts(id)), true);
sql(
  `UPDATE auth.users SET banned_until=NULL WHERE id='${admin}'; DELETE FROM public.portal_admins WHERE user_id='${admin}';`,
);
sql(asUser(counts(id)), true);
sql(`INSERT INTO public.portal_admins(user_id) VALUES('${admin}');`);
assert.deepEqual(json(asUser(counts(id))), answered);
console.log(
  'PASS: admin-only response aggregates; zero-count drafts; >1000 recipients; live accepted/rejected/pending counts; read/retry semantics; announcement/task separation; no raw-row access; missing/anonymous/recipient/blocked/revoked denial.',
);
