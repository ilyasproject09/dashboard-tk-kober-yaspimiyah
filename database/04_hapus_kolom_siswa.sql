-- =====================================================================
-- Hapus kolom religion, prev_school, father, mother dari tabel students.
-- Jalankan SEKALI di Supabase SQL Editor pada database yang sudah terisi.
-- Untuk database baru, cukup jalankan 01_schema.sql dan 02_rls.sql.
-- =====================================================================

alter table public.students
  drop column if exists religion,
  drop column if exists prev_school,
  drop column if exists father,
  drop column if exists mother;

-- Cek kolom tabel students.
select column_name, data_type
from information_schema.columns
where table_schema = 'public' and table_name = 'students'
order by ordinal_position;
