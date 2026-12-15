-- Cegah data absensi ganda pada tanggal yang sama.
-- Aman dijalankan ulang. Hapus baris ganda lebih dulu (simpan satu baris).

-- 1. Rekap absensi siswa: satu baris per tanggal + kelas.
delete from public.student_attendance a
using public.student_attendance b
where a.ctid < b.ctid
  and a.date = b.date
  and a.class_id = b.class_id;

create unique index if not exists uq_student_attendance_date_class
  on public.student_attendance (date, class_id);

-- 2. Daftar hadir siswa: satu baris per tanggal + kelas + siswa.
delete from public.student_attendance_detail a
using public.student_attendance_detail b
where a.ctid < b.ctid
  and a.date = b.date
  and a.class_id = b.class_id
  and coalesce(a.student_id::text, lower(a.student_name)) = coalesce(b.student_id::text, lower(b.student_name));

create unique index if not exists uq_student_attendance_detail_date_class_student
  on public.student_attendance_detail (date, class_id, (coalesce(student_id::text, lower(student_name))));

-- 3. Absensi guru: satu baris per tanggal + guru.
delete from public.teacher_attendance a
using public.teacher_attendance b
where a.ctid < b.ctid
  and a.date = b.date
  and coalesce(a.teacher_id::text, lower(a.teacher_name)) = coalesce(b.teacher_id::text, lower(b.teacher_name));

create unique index if not exists uq_teacher_attendance_date_teacher
  on public.teacher_attendance (date, (coalesce(teacher_id::text, lower(teacher_name))));

-- Cek hasil: harus ada 3 indeks.
select indexname
from pg_indexes
where indexname in (
  'uq_student_attendance_date_class',
  'uq_student_attendance_detail_date_class_student',
  'uq_teacher_attendance_date_teacher'
)
order by indexname;
