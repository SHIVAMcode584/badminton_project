-- Replace admin@example.com with the email address allowed to manage settings.
-- For multiple admins, use: in ('first@example.com', 'second@example.com')

alter table public.settings add column if not exists very_good_min_temp numeric not null default 20;
alter table public.settings add column if not exists very_good_max_temp numeric not null default 30;
alter table public.settings add column if not exists very_good_max_humidity numeric not null default 70;
alter table public.settings add column if not exists very_good_max_rain numeric not null default 20;
alter table public.settings add column if not exists very_good_max_wind numeric not null default 15;
alter table public.settings add column if not exists good_temp_margin numeric not null default 5;
alter table public.settings add column if not exists good_max_humidity numeric not null default 80;
alter table public.settings add column if not exists good_max_rain numeric not null default 35;
alter table public.settings add column if not exists good_max_wind numeric not null default 22;
alter table public.settings add column if not exists average_max_rain numeric not null default 60;
alter table public.settings add column if not exists average_max_wind numeric not null default 32;
alter table public.settings add column if not exists location_name text not null default 'College Court';
alter table public.settings add column if not exists latitude numeric not null default 28.6139;
alter table public.settings add column if not exists longitude numeric not null default 77.2090;
alter table public.settings add column if not exists updated_at timestamptz not null default now();

alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

insert into public.settings (min_temp, max_temp, max_humidity, max_wind, max_rain)
select 20, 30, 70, 15, 20
where not exists (select 1 from public.settings);

update public.profiles
set is_admin = true
where lower(email) in ('admin@example.com');

drop policy if exists "settings update" on public.settings;
drop policy if exists "Settings update" on public.settings;
drop policy if exists "Settings can be updated by signed in users" on public.settings;
drop policy if exists "Authenticated users can update settings" on public.settings;
drop policy if exists "Only admins can update settings" on public.settings;

create policy "Settings update by admin email"
  on public.settings for update to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and (profiles.is_admin or lower(profiles.email) in ('admin@example.com'))
    )
  )
  with check (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and (profiles.is_admin or lower(profiles.email) in ('admin@example.com'))
    )
  );
