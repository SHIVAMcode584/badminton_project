create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.settings (
  id boolean primary key default true,
  very_good_min_temp numeric not null default 20,
  very_good_max_temp numeric not null default 30,
  very_good_max_humidity numeric not null default 70,
  very_good_max_rain numeric not null default 20,
  very_good_max_wind numeric not null default 15,
  good_temp_margin numeric not null default 5,
  good_max_humidity numeric not null default 80,
  good_max_rain numeric not null default 35,
  good_max_wind numeric not null default 22,
  average_max_rain numeric not null default 60,
  average_max_wind numeric not null default 32,
  location_name text not null default 'College Court',
  latitude numeric not null default 28.6139,
  longitude numeric not null default 77.2090,
  updated_at timestamptz not null default now(),
  constraint settings_singleton check (id = true)
);

create table public.weather_reports (
  id uuid primary key default gen_random_uuid(),
  report_date date not null unique,
  location_name text not null,
  temperature numeric not null,
  humidity numeric not null,
  wind_speed numeric not null,
  rain_probability numeric not null,
  score text not null check (score in ('Very Good', 'Good', 'Average', 'Poor')),
  score_reason text not null,
  raw_weather jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.daily_votes (
  id uuid primary key default gen_random_uuid(),
  report_date date not null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  weather_report_id uuid references public.weather_reports(id) on delete cascade,
  response text not null check (response in ('Yes', 'Maybe', 'No')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (report_date, user_id)
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weather_report_id uuid references public.weather_reports(id) on delete cascade,
  title text not null default 'Badminton weather update',
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, weather_report_id)
);

insert into public.settings (id) values (true) on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.weather_reports enable row level security;
alter table public.daily_votes enable row level security;
alter table public.notifications enable row level security;

create policy "Profiles are visible to authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert to authenticated with check (auth.uid() = id);

create policy "Settings are visible to authenticated users"
  on public.settings for select to authenticated using (true);

create policy "Only admins can update settings"
  on public.settings for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin))
  with check (exists (select 1 from public.profiles where id = auth.uid() and is_admin));

create policy "Weather reports are visible to authenticated users"
  on public.weather_reports for select to authenticated using (true);

create policy "Authenticated users can generate weather reports"
  on public.weather_reports for insert to authenticated with check (auth.uid() = created_by);

create policy "Admins can update weather reports"
  on public.weather_reports for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and is_admin))
  with check (exists (select 1 from public.profiles where id = auth.uid() and is_admin));

create policy "Votes are visible to authenticated users"
  on public.daily_votes for select to authenticated using (true);

create policy "Users can vote for themselves"
  on public.daily_votes for insert to authenticated with check (auth.uid() = user_id);

create policy "Users can update their own vote"
  on public.daily_votes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Users can read own notifications"
  on public.notifications for select to authenticated using (auth.uid() = user_id);

create policy "Users can mark own notifications read"
  on public.notifications for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Authenticated users can create notifications"
  on public.notifications for insert to authenticated with check (true);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create trigger settings_touch_updated_at
  before update on public.settings
  for each row execute function public.touch_updated_at();

create trigger daily_votes_touch_updated_at
  before update on public.daily_votes
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    coalesce(new.email, ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    email = excluded.email,
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter publication supabase_realtime add table public.daily_votes;
alter publication supabase_realtime add table public.notifications;
alter publication supabase_realtime add table public.weather_reports;
