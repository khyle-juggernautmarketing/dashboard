# Aplanadora Dashboard

Ad performance dashboard for Aplanadora — ad accounts, leads, appointments, CPA/CPL analytics, and team management.

**Production:** https://aplanadora-ads-dashboard.vercel.app

## Stack

- Next.js 15 (App Router) + React 19 + TypeScript
- Tailwind CSS (white/black/navy theme)
- Supabase (Auth, Postgres, Realtime)

## Setup

1. Copy environment variables:

```bash
cp .env.example .env.local
```

2. Fill in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=https://kzuayvqduowmspqpqiey.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_publishable_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
APP_URL=http://127.0.0.1:3100
```

3. Install and run:

```bash
npm install
npm run dev
```

4. Apply pending database migration (Supabase SQL editor or CLI):

```bash
# Option A: paste supabase/migrations/202606260006_appointments_name_and_active_accounts.sql
# Option B: SUPABASE_ACCESS_TOKEN=xxx node scripts/apply-pending-migration.mjs
```

## Features

- **Dashboard** — KPI overview, CPA color-coded ad account table, daily trend chart
- **Ad Accounts** — CPA color-coded table (green → amber → red)
- **Leads** — full detail view with inline editing
- **Lead Analytics** — bar/donut charts with period comparison
- **Appointments** — disposition tracking with contact names
- **Appointment Analytics** — appointments by day and account
- **Settings** — toggle ad accounts, admin user management
- **Activity** — login history and audit log

## Deploy (Vercel)

Set these env vars in the Vercel project:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase anon/publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key |
| `APP_URL` | `https://aplanadora-ads-dashboard.vercel.app` |

## Auth

Email + password only. Forgot-password requests require admin approval before a reset email is sent.
