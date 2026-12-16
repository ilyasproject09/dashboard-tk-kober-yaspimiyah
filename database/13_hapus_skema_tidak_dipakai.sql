-- Hapus tabel dan skema yang tidak lagi dipakai oleh aplikasi.
-- Tabel yang dihapus: parents, schedule, calendar_events, teaching_assignments,
-- ppdb_applicants, alumni, spp_bills, payment_history, letters, app_settings, roles.
-- Jalankan di Supabase SQL Editor. Tindakan ini tidak bisa dibatalkan.

do $$
declare
  t text;
  daftar_table text[] := array[
    'parents', 'schedule', 'calendar_events', 'teaching_assignments',
    'ppdb_applicants', 'alumni', 'spp_bills', 'payment_history',
    'letters', 'app_settings', 'roles'
  ];
begin
  foreach t in array daftar_table
  loop
    if to_regclass('public.' || t) is not null then
      execute format('drop table if exists public.%I cascade;', t);
    end if;
  end loop;
end $$;
