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
