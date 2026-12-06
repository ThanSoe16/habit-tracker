This pnpm workspace contains Habit Tracker, its independent promotional website,
and a separate admin portal.
All applications live under `apps/`, with reusable packages under `packages/`.

## Workspace layout

```text
./
├── apps/
│   ├── habit-tracker/  Habit Tracker (package name: habit-tracker)
│   │   ├── src/, public/
│   │   ├── native/     Mobile and desktop web builds
│   │   ├── android/, ios/, src-tauri/
│   │   ├── supabase/, tests/, e2e/, scripts/, docs/
│   │   └── package.json, .env.local, app configuration
│   ├── portfolio/     Independent Next.js app (@habit-tracker/portfolio)
│   └── admin/         Admin portal (@habit-tracker/admin, port 3003)
├── packages/          Shared packages, including generated database types
├── package.json       Workspace command shortcuts
├── pnpm-workspace.yaml
└── pnpm-lock.yaml     One lockfile for the whole workspace
```

Each app declares its own dependencies and owns its environment files. The
portfolio uses no Habit Tracker credentials or application data. It promotes the
product with feature highlights and an interactive preview using sample data.

Project coding rules start in [AGENTS.md](AGENTS.md). The supplied reference examples
are in [docs/agent-examples](docs/agent-examples/README.md); see the
[adoption review](docs/rules-adoption.md) for integration gaps and verification.

See [account ownership and rollout](apps/habit-tracker/docs/account-ownership.md) before deploying the
account-based version or inviting other people.

## Getting Started

Use pnpm 10.7.1 (declared in `package.json`) and install from the repository root:

```bash
pnpm install --frozen-lockfile
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Habit Tracker pages live in `apps/habit-tracker/src/app/`. Existing commands such as `pnpm build`,
`pnpm dev:mobile`, and `pnpm dev:native` still target Habit Tracker.

Run the portfolio separately, or alongside Habit Tracker in another terminal:

```bash
pnpm dev:portfolio       # http://localhost:3002
pnpm build:portfolio
pnpm start:portfolio    # Serve the production build on port 3002
```

Portfolio pages live in `apps/portfolio/src/app/`. The live app link is configured in
`apps/portfolio/src/lib/site-config.ts`. On Vercel, `NEXT_PUBLIC_SITE_URL` can set the
promotional site’s canonical origin for social sharing; Vercel domains are detected
automatically. The demo only changes sample data in the page and resets on refresh.

Its independent checks are:

```bash
pnpm --filter @habit-tracker/portfolio lint
pnpm --filter @habit-tracker/portfolio typecheck
```

TypeScript and ESLint configurations belong to each app. `pnpm lint` and
`pnpm typecheck` at the root target Habit Tracker. Use `pnpm lint:all` and
`pnpm typecheck:all` to check every workspace package with those scripts, or
`pnpm --filter habit-tracker <script>` to target Habit Tracker explicitly.

## Adding another app

Create `apps/support` or `apps/admin` with its own `package.json`, scripts,
framework configuration, and environment files. Workspace patterns already cover
`apps/*` and `packages/*`. Give each project a unique package name and local port,
then run `pnpm install` at the repository root and commit the updated root lockfile.
Do not create app-specific lockfiles or import code directly from another
app's source. Extract a shared package only when it is needed by multiple apps; see
[shared package conventions](packages/README.md).

The admin portal is implemented in `apps/admin`. Run `pnpm dev:admin` for
http://localhost:3003 or `pnpm build:admin` for a production build. See its
[setup and backend rollout guide](apps/admin/README.md) for public environment
configuration, administrator membership, account CRUD/blocking, audit logs, and
portfolio contact-message archiving. Deploy it as a separate Vercel project rooted
at `apps/admin`. Backend migrations and Edge Functions are prepared locally;
configure and deploy them before using real accounts. A support app is not implemented.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Login tests with Momentic

Start the app with `pnpm dev`, then run `pnpm test:login`. This checks the login
page, empty-field validation, short-password validation, and retained form input.
It does not require a user account or submit valid credentials to Supabase.

For successful sign-in coverage, configure an existing dedicated test account in
the gitignored `apps/habit-tracker/.env.local` file alongside the app's Supabase settings:

```dotenv
E2E_LOGIN_EMAIL=your-test-account@example.com
E2E_LOGIN_PASSWORD=your-test-account-password
```

Run `pnpm test:login:success` to sign in, verify `/habits/today`, and check that the
session survives a reload. This test establishes a real session; use a test account
in your intended Supabase environment. It does not create an account.

Both tests default to `http://localhost:3000/login`. If that port is occupied:

```bash
pnpm dev --hostname 127.0.0.1 --port 3001
# In another terminal:
pnpm test:login --url-override http://127.0.0.1:3001/login
pnpm test:login:success --url-override http://127.0.0.1:3001/login
```

Use `pnpm test:e2e:lint` to validate the YAML and `pnpm test:e2e:ui` to open the
Momentic editor. The existing `apps/habit-tracker/web/add-to-cart.test.yaml` uses Momentic's demo
environment and is excluded from the login commands. Generated reports and
session artifacts are gitignored.

## All-page browser tests

The [coverage map](apps/habit-tracker/docs/e2e-coverage.md) lists cases for all 65 page routes,
including redirects, missing habits, filters, reports, settings dialogs, and
form validation. Temporary habit and goal workflows also cover create, detail,
edit, persistence, deletion cancellation, and deletion.

With the app running and the test-account credentials configured, run:

```bash
pnpm test:e2e --url-override http://127.0.0.1:3001/login
# Run one feature:
pnpm test:e2e --feature budget --url-override http://127.0.0.1:3001/login
# Run without signing in:
pnpm test:e2e:public --url-override http://127.0.0.1:3001/login
```

Omit the URL override when the app runs on the default port 3000. Supported
features are `access`, `account`, `budget`, `goals`, `habits`, `media`, `mood`,
`wellbeing`, `workout`, and `fixtures`. The runner signs in once and then runs
independent cases with one browser worker. Use `--parallel 2` when the machine has
enough spare capacity.
Supabase must be reachable for authentication and page-data assertions.

The `fixtures` cases create uniquely named temporary habits and goals. The runner
verifies cleanup using the ordinary account session and only this run's exact
record names, including when a browser case fails. Financial transactions,
existing records, device capture, and bulk reset controls are not submitted.

The saved browser session in `apps/habit-tracker/e2e/.auth/` is private and gitignored. For individual
page debugging, run `pnpm test:e2e:auth` with the same URL override first, then
select a case in the Momentic editor or run a specific file with the CLI:

```bash
pnpm --filter habit-tracker exec momentic run e2e/pages/budget/budget-income.test.yaml --url-override http://127.0.0.1:3001/login
```

`pnpm test:e2e:pages` reruns all non-fixture page cases using the saved session.
Run fixture cases through `pnpm test:e2e --feature fixtures` so fallback cleanup
is available. If a process is forcibly killed, inspect `apps/habit-tracker/e2e/.auth/last-run.json`
for the fixture run ID; remove `apps/habit-tracker/e2e/.auth/run.lock` only after confirming that no
suite is running.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

Keep the existing Habit Tracker Vercel project, domain, and environment variables,
and change its **Root Directory to `apps/habit-tracker`**. Its build command remains
`pnpm build`, running inside that app. Check that any custom Install Command uses
pnpm and the committed root lockfile.

To deploy the portfolio, import the same Git repository as a **new Vercel project**:

| Setting               | Habit Tracker (existing)      | Portfolio (new)                       |
| --------------------- | ----------------------------- | ------------------------------------- |
| Root Directory        | `apps/habit-tracker`          | `apps/portfolio`                      |
| Framework             | Next.js                       | Next.js                               |
| Build Command         | `pnpm build`                  | `pnpm build` (runs inside portfolio)  |
| Output Directory      | Next.js default               | Next.js default                       |
| Environment variables | Existing Habit Tracker values | None required                         |
| Domain                | Existing domain               | Assign a separate domain or subdomain |

Use a branch preview to verify `/login`, an existing application route, and PWA
assets before merging. Verify the portfolio in its own project preview. A push to
a production branch can trigger Vercel auto-deployment; local changes alone do not
update the live site. Update the Habit Tracker Root Directory in Vercel before deploying this migration.
This repository change does not update hosted project settings automatically. Shared-package source access, if added later, may require enabling
Vercel's option to include source files outside the app's Root Directory.

See [Vercel's monorepo documentation](https://vercel.com/docs/monorepos) for managing
multiple projects connected to one repository.
