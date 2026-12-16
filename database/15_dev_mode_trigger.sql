-- =====================================================================
-- Pemicu Mode Pengembangan: blokir perubahan data di semua tabel saat aktif
-- Jalankan sekali di Supabase SQL Editor (setelah 14_app_settings.sql).
-- =====================================================================

create or replace function public.fn_block_if_dev_mode()
returns trigger language plpgsql as $$
begin
  if exists (select 1 from public.app_settings where key = 'devMode' and value = 'Aktif') then
    raise exception 'Sedang dalam mode pengembangan.';
  end if;
  return coalesce(new, old);
end;
$$;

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
    execute format(
      'create trigger trg_dev_mode before insert or update or delete on public.%I for each row execute function public.fn_block_if_dev_mode();',
      t
    );
  end loop;
end $$;
