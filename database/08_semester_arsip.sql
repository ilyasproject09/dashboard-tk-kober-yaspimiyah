-- Semester Ganjil dan Genap tersimpan di tahun ajaran (masing-masing punya
-- tanggal mulai dan selesai). Tahun ajaran yang sudah berakhir dipatenkan:
-- status Selesai + archived, dan salinan datanya disimpan di academic_year_archives.

-- 1. Kolom semester dan arsip pada tahun ajaran.
alter table public.academic_years add column if not exists ganjil_start date;
alter table public.academic_years add column if not exists ganjil_end date;
alter table public.academic_years add column if not exists genap_start date;
alter table public.academic_years add column if not exists genap_end date;
alter table public.academic_years add column if not exists archived boolean not null default false;
alter table public.academic_years add column if not exists archived_at timestamptz;

-- 2. Isi kolom semester dari tanggal mulai/selesai yang sudah ada.
update public.academic_years
set
  ganjil_start = coalesce(ganjil_start, start_date),
  ganjil_end = coalesce(
    ganjil_end,
    case when extract(month from start_date) >= 7
      then make_date(extract(year from start_date)::int, 12, 31)
      else make_date(extract(year from start_date)::int, 6, 30)
    end
  ),
  genap_start = coalesce(
    genap_start,
    case when extract(month from start_date) >= 7
      then make_date(extract(year from start_date)::int + 1, 1, 1)
      else make_date(extract(year from start_date)::int, 7, 1)
    end
  ),
  genap_end = coalesce(genap_end, end_date)
where start_date is not null;

-- Tahun ajaran berstatus Selesai dianggap sudah permanen.
update public.academic_years
set archived = true, archived_at = coalesce(archived_at, updated_at, now())
where status = 'Selesai' and archived = false;

-- 3. Tabel arsip permanen berisi salinan data per tahun ajaran (JSON).
create table if not exists public.academic_year_archives (
  id uuid primary key default gen_random_uuid(),
  academic_year text not null unique,
  archived_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb
);

alter table public.academic_year_archives enable row level security;
drop policy if exists "akses_penuh_user_login" on public.academic_year_archives;
create policy "akses_penuh_user_login" on public.academic_year_archives
  for all to authenticated using (true) with check (true);
grant select, insert, update, delete on public.academic_year_archives to authenticated;
