-- Tahun ajaran jadi satu-satunya periode. Semester ganjil/genap dihitung dari
-- tanggal mulai dan selesai tahun ajaran. Absensi, nilai, dan rapor disinkronkan
-- ke tahun ajaran lewat kolom academic_year.

-- 1. Hapus halaman/kolom semester yang lama.
drop table if exists public.semesters;
alter table public.academic_years drop column if exists semester;

-- 2. Tambah kolom tahun ajaran pada data terkait.
alter table public.student_attendance add column if not exists academic_year text;
alter table public.student_attendance_detail add column if not exists academic_year text;
alter table public.teacher_attendance add column if not exists academic_year text;
alter table public.grades add column if not exists academic_year text;
alter table public.report_cards add column if not exists academic_year text;

-- 3. Isi tahun ajaran untuk absensi berdasarkan tanggal dan rentang tahun ajaran.
update public.student_attendance a
set academic_year = (
  select y.year from public.academic_years y
  where a.date between y.start_date and y.end_date
  order by y.start_date desc limit 1
)
where a.academic_year is null;

update public.student_attendance_detail a
set academic_year = (
  select y.year from public.academic_years y
  where a.date between y.start_date and y.end_date
  order by y.start_date desc limit 1
)
where a.academic_year is null;

update public.teacher_attendance a
set academic_year = (
  select y.year from public.academic_years y
  where a.date between y.start_date and y.end_date
  order by y.start_date desc limit 1
)
where a.academic_year is null;

-- 4. Nilai dan rapor tidak punya tanggal. Data lama ikut tahun ajaran aktif.
update public.grades
set academic_year = (
  select y.year from public.academic_years y
  where y.status = 'Aktif' order by y.start_date desc limit 1
)
where academic_year is null;

update public.report_cards
set academic_year = (
  select y.year from public.academic_years y
  where y.status = 'Aktif' order by y.start_date desc limit 1
)
where academic_year is null;

-- 5. Indeks pencarian per tahun ajaran.
create index if not exists idx_attendance_year on public.student_attendance(academic_year);
create index if not exists idx_attendance_detail_year on public.student_attendance_detail(academic_year);
create index if not exists idx_teacher_attendance_year on public.teacher_attendance(academic_year);
create index if not exists idx_grades_year on public.grades(academic_year);
create index if not exists idx_report_cards_year on public.report_cards(academic_year);
