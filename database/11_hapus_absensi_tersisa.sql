-- Hapus absensi sisa (yatim): baris absensi yang tahun ajarannya kosong
-- atau tahun ajarannya sudah tidak ada di tabel academic_years.
-- Jalankan di Supabase SQL Editor. Tindakan ini tidak bisa dibatalkan.

-- 1. Lihat dulu sebaran absensi per tahun ajaran.
select coalesce(academic_year, '(kosong)') as tahun_ajaran, count(*) as baris
from public.student_attendance group by 1 order by 1;

select coalesce(academic_year, '(kosong)') as tahun_ajaran, count(*) as baris
from public.student_attendance_detail group by 1 order by 1;

select coalesce(academic_year, '(kosong)') as tahun_ajaran, count(*) as baris
from public.teacher_attendance group by 1 order by 1;

-- 2. Hapus absensi yang tidak milik tahun ajaran mana pun.
begin;

delete from public.student_attendance_detail
where academic_year is null
   or academic_year not in (select year from public.academic_years);

delete from public.student_attendance
where academic_year is null
   or academic_year not in (select year from public.academic_years);

delete from public.teacher_attendance
where academic_year is null
   or academic_year not in (select year from public.academic_years);

commit;

-- 3. Cek hasil: baris yatim harus 0.
select count(*) as sisa_rekap from public.student_attendance
where academic_year is null
   or academic_year not in (select year from public.academic_years);

select count(*) as sisa_detail from public.student_attendance_detail
where academic_year is null
   or academic_year not in (select year from public.academic_years);

select count(*) as sisa_guru from public.teacher_attendance
where academic_year is null
   or academic_year not in (select year from public.academic_years);
