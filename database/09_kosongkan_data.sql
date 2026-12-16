-- Kosongkan semua data bekas inputan tanpa mengubah skema/tabel.
-- Yang TIDAK dihapus: data kelas (classes), akun login (profiles), dan role (roles).
-- Jalankan di Supabase SQL Editor. Tindakan ini tidak bisa dibatalkan.

do $$
declare
  t text;
  daftar_table text[] := array[
    'student_attendance_detail',
    'student_attendance',
    'teacher_attendance',
    'grades',
    'report_cards',
    'parents',
    'schedule',
    'teaching_assignments',
    'calendar_events',
    'spp_bills',
    'payment_history',
    'ppdb_applicants',
    'alumni',
    'letters',
    'announcements',
    'news',
    'activities',
    'notifications',
    'parent_info',
    'academic_year_archives',
    'academic_years',
    'teachers',
    'students',
    'app_settings'
  ];
begin
  foreach t in array daftar_table
  loop
    if to_regclass('public.' || t) is not null then
      execute format('delete from public.%I;', t);
    end if;
  end loop;
end $$;
