# Admin portal

Independent Next.js application at `apps/admin`, package `@habit-tracker/admin`,
local port **3003**. It manages the Auth accounts in the configured Habit Tracker
Supabase project. It imports no other app's source or environment files.

Features: aggregate overview; paginated account search and status filters; account
creation, editing, deletion and block/unblock; portfolio contact message history
and full message details; durable audit entries for portal account mutations.
Administrator accounts are protected from changes through this UI and its backend.

## View a user's data

Open **Accounts → View data** to inspect that account's saved cloud data. The page
groups 37 datasets into Habits, Goals, Mood, Workouts, Budget, Wellbeing, Media,
and Settings. Each list has exact record counts and 20-row pagination. Select
**View details** for the full record, including nested history and preferences.
The selected dataset and page are kept in the URL.

This view is read-only. It uses the signed-in admin's browser client and three
admin-checked RPCs, without granting general cross-user table access. Every
request checks live membership and scopes the query to the selected user, including
focus-session child records. Cache keys include both the administrator and selected
account. Missing accounts and records are shown as unavailable; schema or request
failures do not become empty successes.

The server uses a private allowlist of tables and explicit columns. Auth secrets
and push subscriptions are excluded. Media items display metadata without their
stored file URLs or contents. Records that exist only on a user's device are not available here.
Legacy datasets absent from an installation are explicitly marked unavailable.
Deploy the `admin_user_data` migration after `admin_portal` to enable this view.

Security advisors flag these authenticated `SECURITY DEFINER` entrypoints because
they deliberately read across account ownership boundaries. Their live admin
checks, private allowlist, explicit fields and user-scoped predicates are verified
by the SQL acceptance tests. Anonymous execution and direct access to the private
helpers are revoked. The migration adds no general table permissions.

## Publish habit invitations

Open **Regular Habits** (`/habits/regular`) or **One-Time Tasks**
(`/habits/one-time`) to review separate paginated tables. Each section has its own
creation dialog: **Create Habit** or **Create Task**. **View details** opens the
full description and settings, plus Accepted, Rejected and Pending invitation
counts and a total. Counts load only while the details popup is open, refresh
every 30 seconds while visible, and have a manual Refresh/Try again action.
A draft shows zero invitations sent. Loading/errors never become fake zero counts;
a failed refresh keeps the previous counts with an error message.
`/habits` redirects to Regular Habits.
Creation saves an unpublished **Draft** with its status switch off. Drafts have an
**Edit** action that shares the creation form, including goals, schedule and end
condition. Saving a draft sends no notifications. Cancel checks unsaved changes;
a failed save keeps the entered values for retry. Background refreshes preserve
an open form's input.

Turn on the status switch and confirm **Publish and notify users** when ready.
The status becomes **Published**, the switch stays on and disabled, and **Edit**
disappears. Publication is permanent; published settings cannot be changed or
switched off. Existing publications are backfilled as Published without sending
new invitations. Revision checks reject stale edits/publications, and concurrent
publication retries send invitations only once. Older clients using `publish_habit`
now save drafts, so they cannot bypass this step.

One-time tasks use a single task date and simple done/undone completion, with no
repeat schedule or measurement goal. Accepted tasks are stored with `type='task'`
and appear in the user's existing One-Time Tasks screen. Existing publications
remain regular habits. Both list queries and cache keys include the type.

Create a regular habit with a name, description, build/quit
direction, and the same schedule/measurement options as personal habits:

- Start date; Daily with Every Day, Weekdays, Weekends or custom weekdays; Monthly
  with selected days 1–31; or Specific Dates.
- Yes / No with remarks; Duration with a target in minutes and Count Down / Up;
  Time with a target in hours, minutes or seconds; or Count with a target and unit.
- Optional **End Habit Condition**: **By Date** or **By Days**. The date is
  inclusive, and the start date counts as day 1 (365 days from 2026-12-08 ends
  on 2027-12-07). Turning the end-condition toggle off saves an unbounded habit. One-time tasks
  keep their single task date and do not use an additional end condition.

Publishing atomically creates
an in-app invitation for every existing Auth account, including the administrator.
Blocked accounts retain their invitation and can access it after unblocking.
Accounts created after publication do not receive older invitations. Accounts created
between draft creation and publication are included.

Users open the notification bell at the top right of any module header, review details,
and accept or reject. Below 768px, the bell opens a right-side drawer over the
current module. The drawer scrolls independently, closes with its close button,
Escape or the backdrop, and uses local pagination without changing module URL
filters. Wider screens keep the `/notifications` page. Both use the same inbox
and invitation actions. The mobile drawer was checked in isolated Chrome with
synthetic invitations at 320px, 390px and 767px, plus the desktop link at 1024px.
Checks passed for right-side placement, scrolling/acceptance, no horizontal
overflow, preserved URL filters, pagination reset, Escape/close dismissal, focus
return and empty/error states. Typecheck, affected lint, notification tests, the
web production build and mobile export passed. These UI checks used mocked data;
live Supabase/browser and physical-device interaction checks remain separate. Its badge shows the unread count and hides when there are
no unread invitations; counts above 99 display as `99+`.
Acceptance creates a separate personal habit with the published start date,
schedule, unit and target, empty history, and no reminder enabled. Legacy
invitations without a configured start date use the user's local acceptance date.
Users can edit and complete their copy
through the normal habit screens. Rejection stores the response without adding a
habit. Responses are final. Repeated publication requests use the same draft ID and revision;
concurrent acceptance creates one habit. Deleting an accepted habit does not reset
the invitation or recreate the deleted copy.

Deploy `apps/habit-tracker/supabase/migrations/20261208125238_habit_invitations.sql`,
then `20261208131322_habit_invitation_settings.sql` and
`20261208134823_habit_invitation_types.sql`, then
`20261208142520_habit_invitation_end_condition.sql` and
`20261208144015_habit_announcement_status.sql`, then
`20261208145714_habit_invitation_response_counts.sql`, after the admin migrations
and before releasing either app. The settings migration preserves existing
invitations and normalizes legacy daily schedules to all seven weekdays.
Both apps must point
to the same intended Supabase project through their own environment configuration.
This feature delivers in-app notifications, refreshed every 30 seconds while the
app is visible and on focus; it does not send email or background push messages.
Unread counts clear when a user opens the invitation details or responds.

The new tables allow authenticated reads under recipient/admin policies, with no
client table write grants. Authenticated invoker RPCs delegate to private functions
that check live account status, admin membership or recipient ownership. Acceptance
locks the recipient row and saves the habit and response in the same transaction.
The private schema's existing inspection helpers remain unavailable to clients.
The response-count RPC checks live admin membership and aggregates all invitation
rows for one announcement in one database snapshot, without API page limits or
additional recipient-table permissions. Counts represent current invitation rows;
deleting a recipient account also removes their invitation through the existing
foreign key. Reading a notification does not change its Pending response status.

Run client tests with `pnpm --filter @habit-tracker/admin test` and
`pnpm test:notifications`. Policy and concurrency tests use an **empty local-only**
database named `habit_account_*` and the existing migration/bootstrap harness:

```sh
ADMIN_TEST_DATABASE_URL=postgresql://localhost/habit_account_notifications pnpm --filter @habit-tracker/admin test:notifications:database
```

Use Node 24 or another version supporting `node:module.registerHooks` for client
tests. The SQL harness verifies authorization using real PostgreSQL roles; live
Supabase Auth and browser/device interactions require separate preview checks.

Local verification (2026-12-08): notification/admin client tests and existing
account-isolation/mobile-sync regressions passed, as did the PostgreSQL
14 policy/concurrency harness, app typechecks, affected lint checks, both web
production builds, and the mobile static export. Supabase advisors could not
connect to the non-TLS local harness; direct grant/RLS inspection and the SQL
allow/deny assertions passed. All six habit/task invitation migrations were subsequently
applied to the linked Habit Tracker Supabase project on 2026-12-08. Live migration
history, settings columns, RLS policies and RPC/table grants were verified, hosted
database types were regenerated, and both apps passed typechecks. Hosted advisors
were run; existing project warnings remain outside this change. Live browser/device
flow verification has not been performed. The extended SQL suite also checks all measurement
modes, countdown/up timers, fixed start dates, monthly and specific-date schedules,
independent recipient copies, request conflicts and invalid settings.

The type split is also covered by client tests for scoped list requests/cache keys
and single-date task payloads, plus SQL tests for task fan-out, retry safety,
recipient-owned acceptance, task completion and task-only constraints. Browser and
device interaction checks remain pending. End-condition coverage verifies inclusive
By Date / By Days boundaries, disabled conditions, invalid ranges, specific-date
limits, retry safety, and preserved settings on acceptance.

Status verification (2026-12-08): the disposable PostgreSQL 14 suite stages the
status migration after the legacy publication tests, then verifies private drafts,
shared admin edits, immutable published rows, account/membership denial, optimistic
revision conflicts, concurrent publication, edit/publish races, publish-time
recipient snapshots and unchanged acceptance settings. Client tests cover separate
save/publish payloads, form mapping, identity changes, malformed results and
retryable errors. All 20 admin client tests and 8 notification tests passed, along
with both app typechecks, admin lint and the admin production build. The status
migration was pushed to the linked Supabase project. Live defaults, grants, RLS,
publication consistency and the lock trigger were verified; hosted types were
regenerated and both apps passed typechecks. Hosted advisors reported no warnings
for the new feature objects. Browser/device interactions
have not been verified.

Response-count verification (2026-12-08): all 23 admin client tests passed. The
PostgreSQL 14 disposable suite verifies zero-count drafts, more than 1000
recipients, live acceptance/rejection transitions, idempotent responses, per-item
and task separation, and ordinary/anonymous/blocked/revoked admin denial. Client
checks cover exact totals, abort signals, identity changes, invalid/incomplete
results and separate cache keys for lists versus response aggregates. Both app
typechecks, admin lint and the admin production build passed. The response-count
migration was pushed to the linked Supabase project, and a read-only check
confirmed the live totals match invitation rows and permissions remain restricted.
Hosted types were regenerated, both app typechecks passed, and advisors reported
no warnings for the new response-count function. Browser interaction verification has not been performed.

## Run

Install from the workspace root with `pnpm install --frozen-lockfile`. Create
`apps/admin/.env.local` from `.env.example` and independently configure the intended
project's public Supabase URL and publishable key. Do not copy Habit Tracker's
environment file or put a service-role key in this application.

```sh
pnpm dev:admin
pnpm build:admin
pnpm start:admin
```

Open http://localhost:3003. Without configuration it shows setup instructions;
without a session it shows sign-in; non-administrators receive an access-denied
screen. It uses the normal Supabase browser password session, with no public signup.

## Backend rollout

The shared backend belongs to `apps/habit-tracker/supabase`. No hosted database,
function, membership or hosting configuration is changed by adding this app.

1. Review and apply `20261206143322_admin_portal.sql` through the existing database
   migration process, after the existing migration chain. Validate in a disposable
   environment first. It adds portal tables/RPCs and restrictive active-account
   policies on existing RLS-protected public tables and storage objects. Future
   account-data tables must include the same active-account boundary.
2. Create an administrator through your trusted Supabase Auth tooling, or select
   an existing verified account. Grant membership in a trusted SQL session:

   ```sql
   INSERT INTO public.portal_admins (user_id) VALUES ('<verified-auth-user-uuid>');
   ```

   To revoke membership, delete that exact membership row. Membership is checked
   live in every portal read and prepared write; user-editable metadata never grants
   access. The UI also rechecks membership on focus and every 30 seconds.

3. Deploy the Auth Admin function with JWT verification enabled:

   ```sh
   supabase functions deploy admin-users --workdir apps/habit-tracker --project-ref <project-ref>
   ```

   Keep the platform-provided `SUPABASE_SERVICE_ROLE_KEY` inside the Edge runtime.
   The function verifies the caller through `auth.getUser()` and checks database
   membership and protected targets before calling the Auth Admin API. No service
   credential is sent to the browser. Account creation verifies email immediately
   and sends no invitation. Only provision addresses you have independently verified.

## Portfolio contact history

The portfolio still delivers mail using its existing SMTP configuration. Enable
archiving explicitly; it does not require Supabase credentials in the portfolio.

1. Generate a random secret of at least 32 characters. Store it as
   `CONTACT_ARCHIVE_SECRET` in the Edge runtime and in the portfolio's server-only
   environment. For CLI secret setup, use a gitignored env file:

   ```sh
   supabase secrets set --env-file <private-env-file> --workdir apps/habit-tracker --project-ref <project-ref>
   supabase functions deploy contact-archive --workdir apps/habit-tracker --project-ref <project-ref> --no-verify-jwt
   ```

   This function uses its own server-to-server secret in place of a user JWT.
   Never disable JWT verification for `admin-users`.

2. In the **portfolio** environment, set:

   ```dotenv
   CONTACT_ARCHIVE_URL=https://<project-ref>.supabase.co/functions/v1/contact-archive
   CONTACT_ARCHIVE_SECRET=<same-private-secret>
   ```

3. Restart/redeploy the portfolio. New inquiries are archived before SMTP delivery.
   If initial archiving fails, no email is sent and the form retains its input.
   After SMTP acceptance, an archive status-update failure does not change the
   sender's successful result or trigger another send. That entry stays pending
   (shown as “Review required”) for operator investigation. A failed SMTP attempt
   records a failed status when possible. “SMTP accepted” is not inbox delivery.

Historical emails are not backfilled. Without both archive variables, the
portfolio continues its previous SMTP-only behavior. Partial configuration fails
closed. The portal stores contact names, email addresses and message bodies;
apply your organization's retention policy using trusted database tooling. Messages
are read-only in this portal. Audit entries exclude passwords and message bodies.

## Account changes and audit behavior

Each allowed account mutation first creates a pending audit entry. The Auth Admin
API then performs the change, followed by a recorded outcome. An interrupted
request or ambiguous Auth API response can leave a pending entry; check the actual account before retrying. A
successful Auth write with a failed audit completion is reported as saved with a
review notice. Mutations have no automatic retries.

Blocking prevents new Auth sign-ins and immediately denies account-data access
through the restrictive database policies, including requests using an existing
JWT. Unblocking restores access. This does not erase previously downloaded/offline
data or already-issued signed storage URLs. Trusted service-role workers bypass
RLS. Deleting a user permanently cascades account-owned database rows; Supabase
may reject deletion for a storage owner until files are handled through trusted
tooling. The portal never deletes storage files to work around that failure.

Audit entries cover mutations through this portal; they do not claim to capture
all application activity, SQL operator changes, or external Auth Admin actions.

## Checks

```sh
pnpm --filter @habit-tracker/admin typecheck
pnpm --filter @habit-tracker/admin lint
pnpm --filter @habit-tracker/admin test
pnpm --filter habit-tracker test:admin
pnpm --filter @habit-tracker/portfolio test:contact
pnpm build:admin
```

The SQL harness requires an **empty disposable local PostgreSQL database**, and
rejects non-local URLs or names without the `habit_account_` prefix:

```sh
ADMIN_TEST_DATABASE_URL=postgresql://<local-user>@127.0.0.1:<port>/habit_account_admin node apps/admin/tests/database.mjs
```

It applies the complete migration chain using synthetic Auth fixtures. It verifies
grants/RLS/RPC allow and deny behavior, live bans, protected admin targets, durable
audit completion, message privacy, profile synchronization, and membership revocation.
This policy harness does not replace live Supabase Auth/SMTP integration testing.

The Edge Functions use Deno. The Next.js checker excludes their Deno entrypoints;
handlers remain checked by TypeScript and by the Node tests. Check the entrypoints
with Deno using each function's `deno.json` configuration.

Database types in `packages/database-types/src/index.ts` are generated from the
migrated Supabase project with `supabase gen types --linked --schema public`, not handwritten.
Regenerate after schema changes using `supabase gen types --db-url <disposable-url>
--schema public`, targeting this package. On Docker Desktop, use the postgres-meta
image directly with `PG_META_DB_URL` pointing at `host.docker.internal` when the
CLI container cannot reach host loopback. Do not hand-edit the generated output.

## Hosting

Create a separate Vercel project for this repository with Root Directory
`apps/admin`, Next.js, and Build Command `pnpm build`. Set only this app's public
Supabase configuration and assign an admin subdomain. Enable inclusion of workspace
source outside the root directory for `packages/database-types`. The app emits
noindex metadata, no-store headers, and denies framing. Verify sign-in, non-admin
denial, and synthetic CRUD in a preview before enabling production access.
