-- =====================================================================
-- Pengaturan global (Mode Pengembangan, dll.)
-- Jalankan sekali di Supabase SQL Editor.
-- =====================================================================

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;
drop policy if exists "akses_penuh_user_login" on public.app_settings;
create policy "akses_penuh_user_login" on public.app_settings
  for all to authenticated using (true) with check (true);

grant select, insert, update, delete on public.app_settings to authenticated;
