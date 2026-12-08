import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

// Explicitly disposable, local-only. Uses the real migration chain and SQL roles.
const url = process.env.ADMIN_TEST_DATABASE_URL;
assert.ok(url, 'Set ADMIN_TEST_DATABASE_URL to an empty disposable local database.');
const parsed = new URL(url);
assert.ok(
  ['localhost', '127.0.0.1'].includes(parsed.hostname) &&
    parsed.pathname.startsWith('/habit_account_'),
);
function sql(source, denied = false) {
  const result = spawnSync('psql', [url, '-XqAt', '-v', 'ON_ERROR_STOP=1'], {
    input: source,
    encoding: 'utf8',
  });
  if (denied) assert.notEqual(result.status, 0, 'Expected a database denial');
  else assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
}
const admin = '11111111-1111-4111-8111-111111111111';
const user = '22222222-2222-4222-8222-222222222222';
const asUser = (query, id = admin) =>
  `SET ROLE authenticated; SET request.jwt.claim.sub = '${id}'; ${query}`;
const asService = (query) => `SET ROLE service_role; ${query}`;
const json = (query) => JSON.parse(sql(query) || 'null');
const migrations = new URL('../../habit-tracker/supabase/migrations/', import.meta.url);
assert.equal(sql("SELECT count(*) FROM pg_tables WHERE schemaname = 'public';"), '0');
sql(
  readFileSync(
    new URL('../../habit-tracker/supabase/tests/bootstrap.sql', import.meta.url),
    'utf8',
  ) +
    `
  ALTER TABLE auth.users ADD COLUMN banned_until timestamptz, ADD COLUMN created_at timestamptz DEFAULT now(),
    ADD COLUMN last_sign_in_at timestamptz, ADD COLUMN email_confirmed_at timestamptz;
  INSERT INTO auth.users (id,email) VALUES ('${admin}', 'admin@example.test');
  SET app.legacy_owner_id = '${admin}';
` +
    readdirSync(migrations)
      // Later suites stage these additions after exercising the legacy flow.
      .filter(
        (name) =>
          !name.endsWith('_habit_announcement_status.sql') &&
          !name.endsWith('_habit_invitation_response_counts.sql'),
      )
      .sort()
      .map((name) => readFileSync(new URL(name, migrations), 'utf8'))
      .join('\n'),
);
sql(`INSERT INTO auth.users (id,email,raw_user_meta_data) VALUES ('${user}','user@example.test','{"name":"Test User"}');
  INSERT INTO public.portal_admins (user_id) VALUES ('${admin}');`);

assert.equal(sql(asUser('SELECT public.is_portal_admin();')), 't');
assert.equal(sql(asUser('SELECT public.is_portal_admin();', user)), 'f');
assert.equal(sql(asUser('SELECT public.is_portal_admin();', '')), 'f');
for (const fn of [
  'portal_overview()',
  'portal_accounts()',
  'portal_audit()',
  'portal_messages()',
  `portal_message('${user}')`,
]) {
  sql(asUser(`SELECT public.${fn};`, user), true);
  sql(`SET ROLE anon; SELECT public.${fn};`, true);
}
for (const table of ['portal_admins', 'portal_audit_logs', 'portal_contact_messages']) {
  sql(asUser(`SELECT * FROM public.${table};`), true);
  sql(asUser(`DELETE FROM public.${table};`), true);
}
sql(asUser(`INSERT INTO public.portal_admins(user_id) VALUES ('${user}');`, user), true);
sql(asUser(`SELECT public.portal_prepare_action('${admin}','block','${user}');`), true);
sql(asService(`SELECT public.portal_prepare_action('${user}','block','${admin}');`), true);
sql(asService(`SELECT public.portal_prepare_action('${admin}','block','${admin}');`), true);
sql(
  asService(
    `SELECT public.portal_prepare_action('${admin}','delete','33333333-3333-4333-8333-333333333333');`,
  ),
  true,
);

assert.equal(json(asUser('SELECT public.portal_overview();')).accounts, 2);
const accounts = json(asUser("SELECT public.portal_accounts('test user');"));
assert.equal(accounts.total, 1);
assert.equal(accounts.items[0].id, user);
assert.equal(accounts.items[0].name, 'Test User');
assert.equal('raw_user_meta_data' in accounts.items[0], false);
assert.equal(json(asUser("SELECT public.portal_accounts('', 'all', 2);")).items.length, 0);
sql(asUser("SELECT public.portal_accounts('', 'all', 0);"), true);
sql(asUser("SELECT public.portal_accounts('', 'all', NULL);"), true);
sql(asUser("SELECT public.portal_accounts('', 'invalid');"), true);

const log = sql(asService(`SELECT public.portal_prepare_action('${admin}', 'update', '${user}');`));
assert.equal(json(asUser('SELECT public.portal_audit();')).items[0].status, 'pending');
sql(asService(`SELECT public.portal_finish_action('${log}', 'succeeded', '${user}');`));
sql(asService(`SELECT public.portal_finish_action('${log}', 'failed', '${user}');`), true);
assert.equal(json(asUser("SELECT public.portal_audit('update', 'succeeded');")).total, 1);

const message = '44444444-4444-4444-8444-444444444444';
sql(
  asService(
    `SELECT public.portal_archive_contact('${message}','Test Sender','sender@example.test','Product support','A synthetic contact message.');`,
  ),
);
sql(
  asUser(
    `SELECT public.portal_archive_contact('${message}','Test Sender','sender@example.test','Product support','A synthetic contact message.');`,
  ),
  true,
);
assert.equal(json(asUser('SELECT public.portal_messages();')).items[0].status, 'pending');
assert.equal('message' in json(asUser('SELECT public.portal_messages();')).items[0], false);
assert.equal(
  json(asUser(`SELECT public.portal_message('${message}');`)).message,
  'A synthetic contact message.',
);
sql(asService(`SELECT public.portal_complete_contact('${message}', 'sent');`));
sql(asService(`SELECT public.portal_complete_contact('${message}', 'failed');`), true);
assert.equal(
  json(asUser("SELECT public.portal_messages('sender@example.test', 'sent');")).total,
  1,
);
assert.equal(json(asUser(`SELECT public.portal_message('${admin}');`)), null);
sql(
  asService(`SELECT public.portal_archive_contact('${admin}','X','a@b.test','Invalid','short');`),
  true,
);
assert.equal(json(asUser('SELECT public.portal_overview();')).sent, 1);

// Read-only user-data APIs: ordinary clients cannot promote themselves or read
// another account; admin RPCs bind every dataset and child record to the target.
for (const fn of [
  `portal_user_summary('${user}')`,
  `portal_user_records('${user}','mood_entries')`,
  `portal_user_record('${user}','mood_entries','{"date_key":"2026-12-06"}')`,
]) {
  sql(asUser(`SELECT public.${fn};`, user), true);
  sql(`SET ROLE anon; SELECT public.${fn};`, true);
}
sql(asUser('SELECT * FROM portal_private.user_data_sources();'), true);
const summary = json(asUser(`SELECT public.portal_user_summary('${user}');`));
assert.equal(summary.account.id, user);
assert.equal(summary.datasets.length, 37);
assert.equal(summary.datasets.find((item) => item.key === 'user_profiles').count, 1);
assert.equal(
  summary.datasets.some((item) => item.key === 'push_subscriptions'),
  false,
);
assert.equal(summary.datasets.find((item) => item.key === 'workout_exercises').available, false);
sql(`INSERT INTO public.mood_entries(user_id,date_key,mood,label,emoji,note)
  SELECT '${user}', 'entry-'||lpad(n::text,2,'0'),'happy','User fixture','X','Synthetic private note' FROM generate_series(1,25)n;
  INSERT INTO public.mood_entries(user_id,date_key,mood,label,emoji,note)
  VALUES ('${admin}','entry-25','sad','Other owner','X','Other private note');
  INSERT INTO public.current_budget(user_id,currency,balance) VALUES ('${user}','THB',42),('${admin}','THB',99)
    ON CONFLICT(user_id,currency) DO UPDATE SET balance=excluded.balance;
  INSERT INTO public.media_items(user_id,type,title,data_url,thumbnail_url,mime_type)
  VALUES ('${user}','photo','Fixture media','DO_NOT_EXPOSE','DO_NOT_EXPOSE','image/png');`);
const page1 = json(asUser(`SELECT public.portal_user_records('${user}','mood_entries');`));
const page2 = json(asUser(`SELECT public.portal_user_records('${user}','mood_entries',2);`));
assert.equal(page1.total, 25);
assert.equal(page1.items.length, 20);
assert.equal(page2.items.length, 5);
assert.equal(new Set([...page1.items, ...page2.items].map((item) => item.key.date_key)).size, 25);
assert.equal(
  page1.items.every((item) => item.values.label === 'User fixture'),
  true,
);
assert.equal('note' in page1.items[0].values, false);
assert.equal(
  json(
    asUser(`SELECT public.portal_user_record('${user}','mood_entries','{"date_key":"entry-25"}');`),
  ).note,
  'Synthetic private note',
);
assert.equal(
  json(asUser(`SELECT public.portal_user_record('${user}','current_budget','{"currency":"THB"}');`))
    .balance,
  42,
);
assert.equal(
  json(
    asUser(`SELECT public.portal_user_record('${user}','mood_entries','{"date_key":"missing"}');`),
  ),
  null,
);
sql(asUser(`SELECT public.portal_user_records('${user}','push_subscriptions');`), true);
sql(asUser(`SELECT public.portal_user_records('${user}','auth.users');`), true);
sql(asUser(`SELECT public.portal_user_records('${user}','mood_entries',0);`), true);
sql(
  asUser(`SELECT public.portal_user_record('${user}','mood_entries','{"user_id":"${admin}"}');`),
  true,
);
const mediaPage = json(asUser(`SELECT public.portal_user_records('${user}','media_items');`));
const mediaKey = JSON.stringify(mediaPage.items[0].key);
const mediaDetail = json(
  asUser(`SELECT public.portal_user_record('${user}','media_items','${mediaKey}');`),
);
assert.equal('data_url' in mediaDetail, false);
assert.equal('thumbnail_url' in mediaDetail, false);
sql(`INSERT INTO public.digital_wellbeing_focus_sessions(id,user_id,started_at,planned_duration_seconds,status)
  VALUES ('55555555-5555-4555-8555-555555555555','${user}',now(),60,'ACTIVE'),
  ('66666666-6666-4666-8666-666666666666','${admin}',now(),60,'ACTIVE');
  INSERT INTO public.digital_wellbeing_focus_session_apps(focus_session_id,app_identifier,app_name)
  VALUES ('55555555-5555-4555-8555-555555555555','fixture','User app'),
  ('66666666-6666-4666-8666-666666666666','fixture','Other app');`);
const children = json(
  asUser(`SELECT public.portal_user_records('${user}','digital_wellbeing_focus_session_apps');`),
);
assert.equal(children.total, 1);
assert.equal(children.items[0].values.app_name, 'User app');
assert.equal(
  json(
    asUser(
      `SELECT public.portal_user_record('${user}','digital_wellbeing_focus_session_apps','${JSON.stringify(children.items[0].key)}');`,
    ),
  ).app_name,
  'User app',
);

// The same JWT identity stops working immediately after a database ban.
sql(`INSERT INTO storage.objects(bucket_id,name,owner_id)
  VALUES ('media_store','${user}/synthetic.txt','${user}');`);
assert.equal(sql(asUser('SELECT count(*) FROM storage.objects;', user)), '1');
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.user_profiles WHERE user_id = '${user}';`, user)),
  '1',
);
assert.equal(
  sql(asUser(`SELECT count(*) FROM public.user_profiles WHERE user_id = '${user}';`)),
  '0',
);
sql(`UPDATE auth.users SET banned_until = now() + interval '100 years' WHERE id = '${user}';`);
assert.equal(sql(asUser('SELECT public.account_is_active();', user)), 'f');
assert.equal(
  json(asUser(`SELECT public.portal_user_records('${user}','mood_entries');`)).total,
  25,
);
assert.equal(sql(asUser('SELECT count(*) FROM public.user_profiles;', user)), '0');
assert.equal(sql(asUser('SELECT count(*) FROM storage.objects;', user)), '0');
assert.equal(
  sql(asUser("UPDATE public.user_profiles SET name = 'Denied' RETURNING name;", user)),
  '',
);
sql(
  asUser(
    "INSERT INTO public.user_profiles (id,name,avatar_emoji,joined_at) VALUES ('new','Denied','X','now');",
    user,
  ),
  true,
);
assert.equal(sql(`SELECT name FROM public.user_profiles WHERE user_id = '${user}';`), 'Test User');
assert.equal(json(asUser("SELECT public.portal_accounts('', 'blocked');")).total, 1);
sql(
  `UPDATE auth.users SET banned_until = NULL, raw_user_meta_data = '{"name":"Updated User"}' WHERE id = '${user}';`,
);
assert.equal(sql(asUser('SELECT public.account_is_active();', user)), 't');
assert.equal(sql(asUser('SELECT name FROM public.user_profiles;', user)), 'Updated User');

// Revocation is live, independent of JWT metadata and cached membership.
sql(`UPDATE auth.users SET raw_user_meta_data = '{"role":"admin"}' WHERE id = '${user}';`);
assert.equal(sql(asUser('SELECT public.is_portal_admin();', user)), 'f');
sql(`UPDATE auth.users SET banned_until = now() + interval '1 hour' WHERE id = '${admin}';`);
sql(asUser('SELECT public.portal_overview();'), true);
sql(asUser(`SELECT public.portal_user_summary('${user}');`), true);
sql(asUser(`SELECT public.portal_user_records('${user}','mood_entries');`), true);
sql(asService(`SELECT public.portal_prepare_action('${admin}','update','${user}');`), true);
sql(`UPDATE auth.users SET banned_until = NULL WHERE id = '${admin}';`);
sql(`DELETE FROM public.portal_admins WHERE user_id = '${admin}';`);
sql(asUser('SELECT public.portal_overview();'), true);
sql(
  `INSERT INTO public.portal_admins(user_id) VALUES ('${admin}'); DELETE FROM auth.users WHERE id = '${user}';`,
);
assert.equal(sql(asUser('SELECT public.account_is_active();', user)), 'f');
assert.equal(json(asUser('SELECT public.portal_audit();')).items[0].target_id, user);
assert.equal(json(asUser(`SELECT public.portal_user_summary('${user}');`)), null);
assert.equal(json(asUser(`SELECT public.portal_user_records('${user}','mood_entries');`)), null);
console.log(
  'PASS: admin allow/deny rules, protected accounts, scoped lists, immutable audit completion, message access, live bans, profile sync, deleted identities and revocation.',
);
