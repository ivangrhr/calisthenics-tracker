# Calisthenics Tracker

A multi-user workout logger for bodyweight / calisthenics training. Think
Strava meets a bodyweight-focused gym tracker: sign up, log your workouts
set-by-set as you train, browse your history, and see your volume climb over
time on a per-exercise chart.

## Stack

- **Vite** + **React 19** + **TypeScript**
- **Tailwind CSS v4** (via `@tailwindcss/vite`)
- **shadcn/ui** (slate base, CSS variables, dark-first)
- **React Router v6**
- **@supabase/supabase-js** — auth + direct DB reads
- **n8n webhooks** — all write operations (start workout, log set, finish
  workout) go through n8n so the backend can enforce validation and later
  trigger PR detection, stats, and notifications

## Architecture

```
Browser (this app)
 ├── Reads       → Supabase (exercises, history, chart data)
 ├── Auth        → Supabase Auth (email + password)
 └── Writes      → n8n webhooks  →  Supabase
```

## Project structure

```
src/
├── components/
│   ├── ui/           # shadcn/ui components
│   └── layout/       # navbar, app shell, protected route
├── pages/            # one file per route
├── lib/
│   ├── supabase.ts   # Supabase client singleton
│   ├── api.ts        # fetchN8n() wrapper for n8n webhooks
│   └── utils.ts      # cn() helper for shadcn
├── hooks/
│   └── useAuth.ts    # auth state hook
├── types/
│   └── database.ts   # TS types for Supabase tables
├── App.tsx           # routing + providers
└── main.tsx          # entry point
```

## Routes

| Path           | Access    | Notes                                        |
| -------------- | --------- | -------------------------------------------- |
| `/`            | public    | redirects to `/dashboard` or `/login`        |
| `/login`       | public    |                                              |
| `/signup`      | public    |                                              |
| `/dashboard`   | protected |                                              |
| `/workout/new` | protected | start + log an in-progress session           |
| `/history`     | protected | past workout sessions                        |
| `/progress`    | protected | volume-over-time chart per exercise          |

## Getting started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` to `.env.local` (already scaffolded) and fill in:

```
VITE_SUPABASE_URL=https://<your-project>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
VITE_N8N_WEBHOOK_BASE_URL=https://<your-n8n-host>/webhook
```

### 3. Run the dev server

```bash
npm run dev
```

Open http://localhost:5173.

## Scripts

| Command           | What it does                                |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Start the Vite dev server                   |
| `npm run build`   | Type-check and build for production         |
| `npm run preview` | Preview the production build locally        |
| `npm run lint`    | Run ESLint                                  |

## Adding shadcn/ui components

`components.json` is preconfigured, so you can drop in new components with:

```bash
npx shadcn@latest add button card input label
```

They will land in `src/components/ui/`.

## Styling direction

Bold and athletic — inspired by Strava and Nike Training Club.

- **Dark mode first** (the `dark` class is set on `<html>`)
- **Primary accent:** electric orange `#FF6B35`
- **Large, confident display typography** for numbers / stats
- **Mobile-first** — users log sets mid-workout on their phone
- **Big tap targets** on interactive elements

## Status

This is a scaffold only. Feature pages currently render "[Page] coming soon"
placeholders; real functionality is added in subsequent steps.
