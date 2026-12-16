-- =====================================================================
-- Row Level Security (RLS) - TK Kober Yaspimiyah
-- Jalankan setelah 01_schema.sql.
--
-- Aturan saat ini:
--   - Semua user yang sudah login (authenticated) boleh baca dan tulis
--     data di schema public.
--   - Pengunjung tanpa login (anon) tidak diberi akses ke tabel.
--
-- Penting: matikan pendaftaran publik di Supabase
-- (Authentication > Sign In / Providers > Email > Allow new users to sign up)
-- agar tidak ada akun asing yang bisa masuk.
-- =====================================================================

-- 1. Hapus semua policy lama di schema public.
do $$
declare
  r record;
begin
  for r in
    select tablename, policyname
    from pg_policies
    where schemaname = 'public'
  loop
    execute format('drop policy if exists %I on public.%I;', r.policyname, r.tablename);
  end loop;
end $$;

-- 2. Aktifkan RLS dan beri satu policy akses penuh untuk user yang login.
do $$
declare
  t text;
  daftar_table text[] := array[
    'academic_years', 'academic_year_archives', 'teachers', 'classes', 'students', 'parents',
    'schedule', 'student_attendance', 'student_attendance_detail',
    'teacher_attendance', 'grades', 'report_cards', 'calendar_events',
    'teaching_assignments', 'ppdb_applicants', 'alumni', 'spp_bills',
    'payment_history', 'letters', 'announcements', 'news', 'activities',
    'notifications', 'parent_info', 'app_settings', 'roles', 'profiles'
  ];
begin
  foreach t in array daftar_table
  loop
    execute format('alter table public.%I enable row level security;', t);
    execute format('drop policy if exists "akses_penuh_user_login" on public.%I;', t);
    execute format(
      'create policy "akses_penuh_user_login" on public.%I for all to authenticated using (true) with check (true);', t
    );
  end loop;
end $$;

-- 3. Izin tabel untuk user login (akses tetap butuh login karena RLS di atas).
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
