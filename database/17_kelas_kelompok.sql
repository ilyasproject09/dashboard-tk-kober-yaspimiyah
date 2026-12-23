-- Ganti kelas menjadi "Kelompok A - Utsman" dan "Kelompok B - Abu Bakar".
-- Jalankan di Supabase SQL Editor. Aman dijalankan berulang kali.
--
-- Data kelas lama (TK dan Kober) dikosongkan:
-- - absensi, nilai, dan rapor milik kelas lama dihapus,
-- - siswa kelas lama menjadi tanpa kelas (students.class_id = null).

begin;

-- 1. Lepas batasan nama kelas yang lama.
alter table public.classes
  drop constraint if exists classes_name_check,
  drop constraint if exists classes_level_check;

-- 2. Tambahkan dua kelas baru.
insert into public.classes (name, level, room, capacity)
values
  ('Kelompok A - Utsman', 'Kelompok A - Utsman', 'Ruang Kelompok A', 38),
  ('Kelompok B - Abu Bakar', 'Kelompok B - Abu Bakar', 'Ruang Kelompok B', 40)
on conflict (name) do nothing;

-- 3. Kosongkan data kelas lama.
delete from public.student_attendance_detail
where class_id in (
  select id from public.classes
  where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')
);

delete from public.student_attendance
where class_id in (
  select id from public.classes
  where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')
);

delete from public.grades
where class_id in (
  select id from public.classes
  where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')
);

delete from public.report_cards
where class_id in (
  select id from public.classes
  where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')
);

update public.students
set class_id = null
where class_id in (
  select id from public.classes
  where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')
);

delete from public.classes
where name not in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar');

-- 4. Batasi nama dan tingkat kelas di database.
alter table public.classes
  add constraint classes_name_check check (name in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')),
  add constraint classes_level_check check (level is null or level in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar'));

commit;

-- 5. Cek hasil.
select name, level, room, capacity from public.classes order by name;
