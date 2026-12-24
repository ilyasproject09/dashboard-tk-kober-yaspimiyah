-- Kelas dibuat otomatis dari nama kelas siswa.
-- Data kelas mulai kosong; saat siswa ditambahkan dengan nama kelas,
-- kelas itu otomatis dibuat. Nama yang sama memakai satu kelas.
-- Jalankan di Supabase SQL Editor. Aman dijalankan berulang kali.

begin;

-- 1. Lepas batasan nama kelas agar nama kelas bebas diisi.
alter table public.classes
  drop constraint if exists classes_name_check,
  drop constraint if exists classes_level_check;

-- 2. Hapus kelas yang kosong (tidak dipakai siswa dan belum punya data).
delete from public.classes c
where not exists (select 1 from public.students s where s.class_id = c.id)
  and not exists (select 1 from public.student_attendance a where a.class_id = c.id)
  and not exists (select 1 from public.student_attendance_detail d where d.class_id = c.id)
  and not exists (select 1 from public.grades g where g.class_id = c.id)
  and not exists (select 1 from public.report_cards r where r.class_id = c.id);

commit;

-- 3. Cek hasil.
select name, level, room, capacity from public.classes order by name;
