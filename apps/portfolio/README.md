# Habit Tracker promotional website

A responsive product landing page with five detailed feature/photo sections, a local
interactive preview, a user guide at `/guide`, FAQs, and links to the live Habit Tracker app.

From the repository root:

```sh
pnpm dev:portfolio
pnpm build:portfolio
pnpm --filter @habit-tracker/portfolio lint
pnpm --filter @habit-tracker/portfolio typecheck
```

The site supports **English** (`/en`, `/en/guide`) and **Myanmar** (`/my`, `/my/guide`).
The header language selector keeps the current page, query parameters, and section
anchor, and remembers the choice for one year using the `portfolio-locale` cookie.
Existing `/` and `/guide` bookmarks redirect to that choice, defaulting to English.
The Habit Tracker app and its screenshots retain their original language.

Translations live in `src/lib/i18n/messages/en.json` and `my.json`. Message keys and
`{placeholder}` names must match between languages. UI labels, module descriptions,
guide instructions, demo content, contact feedback, and SEO metadata use these files.
Locale routes render on the server with the matching HTML language and canonical /
alternate-language links. Contact topic values remain stable for SMTP and archiving.
Run `pnpm --filter @habit-tracker/portfolio test:localization` to check message
coverage, link handling, translated content, contact validation, and metadata.

The development site is served on port 3002. The app link and product description
live in `src/lib/site-config.ts`. The preview uses sample data held in React state;
it does not connect to Habit Tracker's accounts or database.

The Contact us section includes a message form and a direct email link to
`info@itwaysmm.com`, configured in `src/lib/site-config.ts`. Contact links are available
in the header and both page footers. The form sends through Nodemailer on the
portfolio's Node.js `/api/contact` route; it does not access Habit Tracker or Supabase.

Copy `.env.example` to `apps/portfolio/.env.local` and set `SMTP_HOST`, `SMTP_PORT`,
`SMTP_USER`, `SMTP_PASS`, and `SMTP_FROM` using your email provider's SMTP settings.
Use port 465 for implicit TLS or 587 for required STARTTLS. `SMTP_FROM` must be an
email address your provider permits you to send from; some providers require an
app password. Keep these server-only variables out of `NEXT_PUBLIC_*`. Configure
the same values in the **portfolio** Vercel project, then redeploy. Restart the local
dev server after configuring SMTP. No real credentials are included in this repo.

Submissions validate name, email, topic, and message on both client and server. The
recipient is fixed, the visitor's email is used as reply-to, and the email body is
plain text. The form waits for SMTP acceptance, clears only on success, and retains
input on errors. SMTP acceptance does not guarantee inbox delivery. Missing SMTP
configuration returns an unavailable error; it never pretends a message was sent.

The endpoint checks same-origin JSON requests, limits payload size, uses a honeypot,
and caps attempts per running server instance (5 per address / 50 total per 10 minutes).
These counters reset on restarts and are not shared between serverless instances;
use the hosting firewall for a shared production rate limit. Credentials are not
logged. Sending is not retried automatically. Messages use SMTP-only delivery by
default; optional admin contact archiving is described below.

To archive new inquiries for the admin portal, configure the server-only
`CONTACT_ARCHIVE_URL` and `CONTACT_ARCHIVE_SECRET` variables after deploying the
archive backend. See [admin setup](../admin/README.md#portfolio-contact-history).
Archiving stores contact details, message bodies, and SMTP status in the intended
backend. No Habit Tracker environment files or Supabase credentials are copied
into this app. Historical email is not imported. If initial archiving fails, mail
is not sent; a failed status update after SMTP acceptance leaves an entry for
review without asking the visitor to send another email.

Run `pnpm --filter @habit-tracker/portfolio test:contact` for validation, request,
rate-limit, SMTP configuration, and mocked delivery tests. These tests send no email.
Live SMTP delivery still requires configured credentials and a deliberate test message.

The Today screenshot at `public/screenshots/habits-today.webp` was captured from
`https://habit-tracker-itways.vercel.app/habits/today` on December 6, 2026, at a
440 × 956 CSS-pixel viewport. It is an unaltered UI capture resized and compressed
to WebP (880 × 1912 pixels). The screenshot opens at full size when selected.
The feature copy was checked against the app's routes and components, including
habits, goals, mood, workouts, budgets, focus, media, and appearance settings.

The other feature photos were captured from the existing live account on December 6,
2026, with read-only navigation. No records were created, edited, completed, or deleted
for the portfolio. The empty Mood calendar is the actual calendar from that account.

| Public photo             | Live source             | Preparation                                                                                                                      |
| ------------------------ | ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `workout-plan.webp`      | `/managements/plan`     | Resized to 880 × 1912 and compressed to WebP.                                                                                    |
| `mood-calendar.webp`     | `/mood/today`           | Resized to 880 × 1912 and compressed to WebP.                                                                                    |
| `budget-navigation.webp` | Existing Budget sidebar | Captured the sidebar node only, then cropped away its footer; contains no balances or transaction details.                       |
| `goals-overview.webp`    | `/goals`                | Cropped to the existing goal card; target and saved amounts replaced with opaque privacy labels before creating the public WebP. |

Unredacted financial captures are not included in this app. Each feature photo opens
at full size. Add or replace photos only after inspecting the actual pixels for private
financial, account, or personal details.

The five main modules match Habit Tracker's bottom navigation: Habits (Home),
Workout, Mood Stat, Budget, and Goals. Their features, anchors, and app destinations
are defined in `src/lib/product-modules.ts`, with translated copy in the message files.
That file also connects the feature descriptions and photo metadata to translations. Step-by-step module
instructions are in `src/lib/user-guide.ts`. The guide includes getting started, all five
modules, saving/sync guidance, and Budget backup precautions. Its page has a contents
navigation and links directly to the corresponding live module. Header and footer
links make the guide accessible from the promotional page.

Product artwork in `public/brand/` comes from Habit Tracker's existing public
assets: `habit-tracker-icon.png`, `cover-image.png`, and the five module poster
icons under `icons/`. These are independently owned, optimized copies for this
app. The original artwork is unchanged. The icon is used in the site branding
and browser icon; the cover appears in the hero and social sharing metadata.

Deploy this workspace as a separate Vercel project with Root Directory
`apps/portfolio`, Framework Next.js, and Build Command `pnpm build`. Set
`NEXT_PUBLIC_SITE_URL` to your promotional site's public origin when using a custom
domain for social sharing. The default Vercel project domain is detected automatically.
