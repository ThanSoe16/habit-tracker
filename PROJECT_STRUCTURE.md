# Project Overview

## Tech Stack

- **Framework**: [Next.js 16](https://nextjs.org/) (App Router)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**:
  - [Tailwind CSS v4](https://tailwindcss.com/)
  - [Shadcn UI](https://ui.shadcn.com/)
  - [Lucide React](https://lucide.dev/) (Icons)
- **State Management**: [Zustand](https://zustand-demo.pmnd.rs/) (current feature synchronization)
- **Data Access**: Supabase JS; TanStack Query hooks/provider exist but are not yet wired into screens
- **Project Rules**: [AGENTS.md](AGENTS.md) and [adoption review](docs/rules-adoption.md)
- **Forms & Validation**:
  - [React Hook Form](https://react-hook-form.com/)
  - [Zod](https://zod.dev/)
- **PWA / Service Worker**: [Serwist](https://serwist.pages.dev/)
- **Utilities**:
  - `date-fns`: Date manipulation
  - `@dnd-kit`: Drag & Drop
  - `nuqs`: URL Query State

## Folder Structure

This is a pnpm workspace. Applications live in `apps/*`: Habit Tracker is in
`apps/habit-tracker`, and the independent portfolio is in `apps/portfolio`.
Reusable packages live in `packages/*`. Each app owns its dependencies,
environment, configuration and checks; all use the root `pnpm-lock.yaml`.
Root commands forward to Habit Tracker. See [workspace commands and deployment](README.md).

The source tree below is relative to `apps/habit-tracker/`. Its `native/`,
`android/`, `ios/`, `src-tauri/`, `supabase/`, tests and scripts are siblings of `src/`.

```
src/
├── app/                  # Next.js App Router (Pages, Layouts, API Routes)
│   ├── layout.tsx        # Root layout
│   ├── page.tsx          # Home/Splash page
│   └── sw.ts             # Service Worker entry point
│
├── components/           # React Components
│   ├── ui/               # Reusable UI components (Buttons, Inputs, etc.)
│   ├── layouts/          # Layout wrappers (e.g., MainLayout, AuthLayout)
│   ├── pages/            # Page-specific components (e.g., habits, home)
│   └── providers/        # Context providers (Theme, Auth, etc.)
│
├── features/             # Feature-based modules (e.g., 'habits')
│   └── habits/           # Specific logic/components for habits
│
├── hooks/                # Custom React Hooks (e.g., useDailyReminder)
├── lib/                  # Supabase client, authentication, services, and admin boundary
├── store/                # Zustand state stores (e.g., useUserStore)
├── styles/               # Global styles (globals.css)
└── utils/                # Helper functions (dateUtils, colorUtils, cn)
```
