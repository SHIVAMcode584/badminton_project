-- Run this once in the Supabase SQL editor if existing tables return 403s.
-- It is intentionally idempotent and works with both the compact schema shown
-- in the Supabase table editor and the richer app schema from 001_initial_schema.

grant usage on schema public to anon, authenticated;

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.weather_reports enable row level security;
alter table public.daily_votes enable row level security;
alter table public.notifications enable row level security;

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update on public.settings to authenticated;
grant select, insert, update on public.weather_reports to authenticated;
grant select, insert, update on public.daily_votes to authenticated;
grant select, insert, update on public.notifications to authenticated;
grant usage, select on all sequences in schema public to authenticated;

alter table public.profiles add column if not exists name text;
alter table public.profiles add column if not exists full_name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

alter table public.notifications add column if not exists user_id uuid references public.profiles(id) on delete cascade;
alter table public.notifications add column if not exists is_read boolean not null default false;

do $$
declare
  report_id_type text;
begin
  if not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'notifications'
      and column_name = 'weather_report_id'
  ) then
    select udt_name into report_id_type
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'weather_reports'
      and column_name = 'id';

    if report_id_type = 'uuid' then
      execute 'alter table public.notifications add column weather_report_id uuid references public.weather_reports(id) on delete cascade';
    else
      execute 'alter table public.notifications add column weather_report_id bigint references public.weather_reports(id) on delete cascade';
    end if;
  end if;
end $$;

create unique index if not exists notifications_user_id_weather_report_id_key
  on public.notifications (user_id, weather_report_id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  display_name text;
begin
  display_name := coalesce(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    split_part(coalesce(new.email, ''), '@', 1)
  );

  insert into public.profiles (id, name, full_name, email, avatar_url)
  values (
    new.id,
    display_name,
    display_name,
    coalesce(new.email, ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do update set
    name = coalesce(public.profiles.name, excluded.name),
    full_name = coalesce(public.profiles.full_name, excluded.full_name),
    email = excluded.email,
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

do $$
declare
  policy_record record;
begin
  for policy_record in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'settings', 'weather_reports', 'daily_votes', 'notifications')
  loop
    execute format('drop policy if exists %I on %I.%I', policy_record.policyname, policy_record.schemaname, policy_record.tablename);
  end loop;
end $$;

create policy "Profiles can be read by signed in users"
  on public.profiles for select to authenticated using (true);

create policy "Profiles can be created by signed in users"
  on public.profiles for insert to authenticated with check (true);

create policy "Users can update their own profile"
  on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Settings can be read by signed in users"
  on public.settings for select to authenticated using (true);

create policy "Settings can be updated by signed in users"
  on public.settings for update to authenticated using (true) with check (true);

create policy "Weather reports can be read by signed in users"
  on public.weather_reports for select to authenticated using (true);

create policy "Weather reports can be created by signed in users"
  on public.weather_reports for insert to authenticated with check (true);

create policy "Weather reports can be updated by signed in users"
  on public.weather_reports for update to authenticated using (true) with check (true);

create policy "Votes can be read by signed in users"
  on public.daily_votes for select to authenticated using (true);

create policy "Users can create their own vote"
  on public.daily_votes for insert to authenticated with check (auth.uid() = user_id);

create policy "Users can update their own vote"
  on public.daily_votes for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'notifications'
      and column_name = 'user_id'
  ) then
    create policy "Notifications can be read by signed in users"
      on public.notifications for select to authenticated using (user_id is null or auth.uid() = user_id);

    create policy "Notifications can be created by signed in users"
      on public.notifications for insert to authenticated with check (user_id is null or auth.uid() = user_id);

    create policy "Users can update their own notifications"
      on public.notifications for update to authenticated using (user_id is null or auth.uid() = user_id) with check (user_id is null or auth.uid() = user_id);
  else
    create policy "Notifications can be read by signed in users"
      on public.notifications for select to authenticated using (true);

    create policy "Notifications can be created by signed in users"
      on public.notifications for insert to authenticated with check (true);

    create policy "Notifications can be updated by signed in users"
      on public.notifications for update to authenticated using (true) with check (true);
  end if;
end $$;
