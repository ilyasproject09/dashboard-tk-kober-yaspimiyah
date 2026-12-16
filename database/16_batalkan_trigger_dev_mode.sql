-- =====================================================================
-- Batalkan pemicu Mode Pengembangan (jika sudah menjalankan 15)
-- Jalankan sekali di Supabase SQL Editor.
-- =====================================================================

do $$
declare
  t text;
  daftar_table text[] := array[
    'academic_years', 'academic_year_archives', 'teachers', 'classes', 'students',
    'student_attendance', 'student_attendance_detail',
    'teacher_attendance', 'grades', 'report_cards',
    'announcements', 'news', 'activities',
    'notifications', 'parent_info'
  ];
begin
  foreach t in array daftar_table
  loop
    execute format('drop trigger if exists trg_dev_mode on public.%I;', t);
  end loop;
end $$;

drop function if exists public.fn_block_if_dev_mode();
