-- =====================================================================
-- Ubah tabel guru: NIP -> NIK, hapus kolom mata pelajaran (subject),
-- tambah kolom password. Tabel subjects dihapus (fitur Mata Pelajaran).
-- Format guru: nama, nik, wali kelas (di tabel classes), no telepon, password.
-- Jalankan SEKALI di Supabase SQL Editor pada database yang sudah terisi.
-- Untuk database baru, cukup jalankan 01_schema.sql dan 02_rls.sql terbaru.
-- Peringatan: data tabel subjects ikut terhapus. Kolom subject di tabel
-- schedule, grades, dan teaching_assignments TIDAK diubah (isi jadwal/nilai).
-- =====================================================================

-- 1. Ganti nama kolom nip menjadi nik (pertahankan nilai dan constraint unique lama).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'teachers' and column_name = 'nip'
  ) and not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'teachers' and column_name = 'nik'
  ) then
    alter table public.teachers rename column nip to nik;
  end if;
end $$;

-- 2. Pastikan kolom nik dan password ada (database baru yang masih pakai skema lama).
alter table public.teachers add column if not exists nik text;
alter table public.teachers add column if not exists password text;

-- Pindahkan isi nip ke nik bila dua-duanya pernah ada bersamaan.
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'teachers' and column_name = 'nip'
  ) then
    update public.teachers set nik = nip where nik is null and nip is not null;
  end if;
end $$;

-- Hapus kolom lama bila masih ada.
alter table public.teachers drop column if exists nip;
alter table public.teachers drop column if exists subject;

-- Constraint unique untuk NIK (aman dijalankan ulang).
do $$
begin
  if not exists (
    select 1 from pg_indexes
    where schemaname = 'public' and tablename = 'teachers' and indexname = 'teachers_nik_key'
  ) and not exists (
    select 1 from information_schema.table_constraints
    where table_schema = 'public' and table_name = 'teachers'
      and constraint_name in ('teachers_nik_key', 'teachers_nip_key')
  ) then
    alter table public.teachers add constraint teachers_nik_key unique (nik);
  end if;
end $$;

-- 3. Hapus tabel subjects dan trigger updated_at miliknya.
drop trigger if exists trg_subjects_updated_at on public.subjects;
drop table if exists public.subjects cascade;

-- 4. Cek hasil kolom tabel teachers.
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'teachers'
order by ordinal_position;
