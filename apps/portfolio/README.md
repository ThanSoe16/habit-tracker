# Habit Tracker promotional website

A responsive product landing page with a live-app screenshot, a local interactive
preview, five main module sections, FAQs, and links to the live Habit Tracker app.

From the repository root:

```sh
pnpm dev:portfolio
pnpm build:portfolio
pnpm --filter @habit-tracker/portfolio lint
pnpm --filter @habit-tracker/portfolio typecheck
```

The development site is served on port 3002. The app link and product description
live in `src/lib/site-config.ts`. The preview uses sample data held in React state;
it does not connect to Habit Tracker's accounts or database.

The Today screenshot at `public/screenshots/habits-today.webp` was captured from
`https://habit-tracker-itways.vercel.app/habits/today` on December 6, 2026, at a
440 × 956 CSS-pixel viewport. It is an unaltered UI capture resized and compressed
to WebP (880 × 1912 pixels). The screenshot opens at full size when selected.
The feature copy was checked against the app's routes and components, including
habits, goals, mood, workouts, budgets, focus, media, and appearance settings.

The five main modules match Habit Tracker's bottom navigation: Habits (Home),
Workout, Mood Stat, Budget, and Goals. Their features, anchors, and app destinations
are defined in `src/lib/product-modules.ts`.

Product artwork in `public/brand/` comes from Habit Tracker's existing public
assets: `habit-tracker-icon.png`, `cover-image.png`, and the five module poster
icons under `icons/`. These are independently owned, optimized copies for this
app. The original artwork is unchanged. The icon is used in the site branding
and browser icon; the cover appears in the hero and social sharing metadata.

Deploy this workspace as a separate Vercel project with Root Directory
`apps/portfolio`, Framework Next.js, and Build Command `pnpm build`. Set
`NEXT_PUBLIC_SITE_URL` to your promotional site's public origin when using a custom
domain for social sharing. The default Vercel project domain is detected automatically.
