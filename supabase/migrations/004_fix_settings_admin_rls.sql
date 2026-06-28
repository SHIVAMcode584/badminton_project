-- Fix settings writes for the admin page.
-- Replace the email below with your signed-in admin email before running.

grant select, insert, update on public.settings to authenticated;
grant select, update on public.profiles to authenticated;

alter table public.profiles add column if not exists is_admin boolean not null default false;

update public.profiles
set is_admin = true
where lower(email) in ('admin@example.com');

insert into public.settings default values
on conflict do nothing;

drop policy if exists "settings update" on public.settings;
drop policy if exists "Settings update" on public.settings;
drop policy if exists "Settings can be updated by signed in users" on public.settings;
drop policy if exists "Authenticated users can update settings" on public.settings;
drop policy if exists "Only admins can update settings" on public.settings;
drop policy if exists "Settings update by admin email" on public.settings;
drop policy if exists "Settings insert by admins" on public.settings;
drop policy if exists "Settings update by admins" on public.settings;

create policy "Settings update by admins"
  on public.settings for update to authenticated
  using (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.is_admin = true
    )
  )
  with check (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.is_admin = true
    )
  );

create policy "Settings insert by admins"
  on public.settings for insert to authenticated
  with check (
    exists (
      select 1
      from public.profiles
      where profiles.id = auth.uid()
        and profiles.is_admin = true
    )
  );
