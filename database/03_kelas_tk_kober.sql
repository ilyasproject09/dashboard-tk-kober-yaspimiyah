-- =====================================================================
-- Kelas hanya TK dan Kober (tanpa A/B)
-- Jalankan SEKALI di Supabase SQL Editor pada database yang sudah terisi.
-- Untuk database baru, cukup jalankan 01_schema.sql dan 02_rls.sql.
--
-- Peringatan: kelas selain TK/Kober akan dihapus. Siswa di kelas itu
-- menjadi tanpa kelas (students.class_id = null). Data jadwal, absensi,
-- nilai, rapor, dan penugasan guru di kelas itu ikut terhapus.
-- =====================================================================

-- 1. Pastikan dua kelas ini ada.
insert into public.classes (name, level)
values ('TK', 'TK'), ('Kober', 'Kober')
on conflict (name) do update set level = excluded.level;

-- 2. Pindahkan nama lama yang mirip ke nama baru bila kelas baru masih kosong.
--    (Kelompok Bermain -> Kober, Kelompok A/B -> TK)
update public.classes c
set name = 'Kober', level = 'Kober'
where c.name = 'Kelompok Bermain'
  and exists (
    select 1 from public.students s
    where s.class_id = c.id
  )
  and not exists (
    select 1 from public.classes n
    where n.name = 'Kober' and not exists (
      select 1 from public.students s2 where s2.class_id = n.id
    )
  );

-- 3. Hapus kelas lain. Urutan delete mengikuti relasi (ON DELETE CASCADE).
delete from public.teaching_assignments t
where not exists (select 1 from public.classes c where c.id = t.class_id);
delete from public.report_cards t
where not exists (select 1 from public.classes c where c.id = t.class_id);
delete from public.grades t
where not exists (select 1 from public.classes c where c.id = t.class_id);
delete from public.student_attendance_detail t
where not exists (select 1 from public.classes c where c.id = t.class_id);
delete from public.student_attendance t
where not exists (select 1 from public.classes c where c.id = t.class_id);
delete from public.schedule t
where not exists (select 1 from public.classes c where c.id = t.class_id);

-- Siswa tanpa kelas untuk kelas yang akan dihapus.
update public.students s
set class_id = null
where s.class_id in (
  select id from public.classes where name not in ('TK', 'Kober')
);

update public.spp_bills b
set class_id = null
where b.class_id in (
  select id from public.classes where name not in ('TK', 'Kober')
);

delete from public.classes where name not in ('TK', 'Kober');

-- 4. Batasi nama dan tingkat kelas di database.
alter table public.classes
  drop constraint if exists classes_name_check,
  drop constraint if exists classes_level_check;

alter table public.classes
  add constraint classes_name_check check (name in ('TK', 'Kober')),
  add constraint classes_level_check check (level is null or level in ('TK', 'Kober'));

alter table public.subjects
  drop constraint if exists subjects_level_check;

-- Tingkat mata pelajaran lama (mis. 'Kelompok Bermain-B') dikosongkan dulu.
update public.subjects
set level = null
where level is not null and level not in ('TK', 'Kober');

alter table public.subjects
  add constraint subjects_level_check check (level is null or level in ('TK', 'Kober'));

-- 5. Cek hasil.
select name, level, room, capacity from public.classes order by name;
