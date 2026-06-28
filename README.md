# Badminton Weather Planner

A production-ready React + Vite + Tailwind + Supabase app that helps college students decide whether outdoor badminton is worth playing today.

## Features

- Supabase email/password and Google authentication
- Protected React Router app shell
- Open-Meteo weather fetch and local scoring engine
- Daily weather reports stored in Supabase PostgreSQL
- Vote once per day with `Yes`, `Maybe`, or `No`
- Supabase Realtime attendance counts and response list
- Notification table and unread badge
- History page for previous reports
- Admin settings for thresholds, manual analysis, and user list
- Mobile-first sports-themed UI

## Setup

1. Install dependencies:

```bash
npm install
```

2. Create `.env`:

```bash
cp .env.example .env
```

3. Fill in:

```bash
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_ADMIN_EMAILS=your-email@example.com
```

4. Apply the SQL migration in `supabase/migrations/001_initial_schema.sql` using the Supabase SQL editor or CLI.
   If you already created the compact tables shown in the Supabase table editor and see `403` errors for `profiles` or `weather_reports`, also run `supabase/migrations/002_fix_rls_and_schema_compatibility.sql`.

5. In Supabase Auth, enable Email provider. For Google login, enable Google provider and add your app origin to allowed redirect URLs.

6. Start the app:

```bash
npm run dev
```

## Admin Access

New users are regular users by default. To make an admin, run:

```sql
update public.profiles
set is_admin = true
where email = 'your-email@example.com';
```

## Weather Score Rules

The default thresholds are stored in the `settings` table.

- Very Good: 20-30°C, humidity under 70%, rain under 20%, wind under 15 km/h
- Good: slightly outside ideal ranges
- Average: playable with moderate humidity, rain, or wind
- Poor: heavy rain risk or strong wind

## Database Tables

- `profiles`
- `settings`
- `weather_reports`
- `daily_votes`
- `notifications`

RLS policies are included in the migration.
