-- =====================================================================
-- Row Level Security (RLS) - aturan akses per peran
-- Jalankan setelah 01_schema.sql.
--
-- Ringkasan aturan:
--   - admin & kepala_sekolah : baca semua data
--   - guru                   : baca semua data (tanpa ubah)
--   - wali_kelas             : baca data kelasnya sendiri + data umum
--   - orang_tua / siswa      : hanya data umum
--   - tulis (insert/update/delete): hanya admin
-- =====================================================================

-- ---------------------------------------------------------------------
-- Fungsi bantu peran pengguna yang sedang login
-- ---------------------------------------------------------------------

create or replace function public.fn_my_role()
returns text language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.fn_my_class_id()
returns uuid language sql stable security definer set search_path = public as $$
  select class_id from public.profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.fn_is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.fn_my_role() in ('admin', 'kepala_sekolah'), false);
$$;

create or replace function public.fn_is_staff()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.fn_my_role() in ('admin', 'kepala_sekolah', 'guru', 'wali_kelas'), false);
$$;

-- Boleh baca baris milik kelas tertentu?
create or replace function public.fn_can_read_class(p_class_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select
    public.fn_my_role() in ('admin', 'kepala_sekolah', 'guru')
    or (public.fn_my_role() = 'wali_kelas' and p_class_id = public.fn_my_class_id());
$$;

grant execute on function public.fn_my_role() to authenticated;
grant execute on function public.fn_my_class_id() to authenticated;
grant execute on function public.fn_is_admin() to authenticated;
grant execute on function public.fn_is_staff() to authenticated;
grant execute on function public.fn_can_read_class(uuid) to authenticated;
grant select on public.v_kelas_ringkasan to authenticated;

-- ---------------------------------------------------------------------
-- Aktifkan RLS di semua tabel
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'academic_years', 'semesters', 'teachers', 'classes', 'students', 'parents',
    'subjects', 'schedule', 'student_attendance', 'student_attendance_detail',
    'teacher_attendance', 'grades', 'report_cards', 'calendar_events',
    'teaching_assignments', 'ppdb_applicants', 'alumni', 'spp_bills',
    'payment_history', 'letters', 'announcements', 'news', 'activities',
    'notifications', 'parent_info', 'app_settings', 'roles', 'profiles'
  ]
  loop
    execute format('alter table public.%I enable row level security;', t);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Helper: buat policy baca + tulis penuh untuk admin pada tabel data.
-- (Pemilik policy: semua user login boleh baca; hanya admin yang bisa tulis.)
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'academic_years', 'semesters', 'teachers', 'subjects', 'parents',
    'teaching_assignments', 'ppdb_applicants', 'alumni', 'letters',
    'announcements', 'news', 'activities', 'notifications', 'parent_info',
    'calendar_events', 'app_settings', 'roles'
  ]
  loop
    execute format('drop policy if exists "baca_semua_user_login" on public.%I;', t);
    execute format(
      'create policy "baca_semua_user_login" on public.%I for select to authenticated using (true);', t
    );
    execute format('drop policy if exists "tulis_admin" on public.%I;', t);
    execute format(
      'create policy "tulis_admin" on public.%I for all to authenticated
       using (public.fn_is_admin()) with check (public.fn_is_admin());', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Tabel yang dibatasi per kelas (wali kelas hanya lihat kelasnya)
-- ---------------------------------------------------------------------

-- classes: semua staf boleh lihat daftar kelas; tulis hanya admin.
alter table public.classes enable row level security;
drop policy if exists "baca_staf" on public.classes;
create policy "baca_staf" on public.classes for select to authenticated using (public.fn_is_staff());
drop policy if exists "tulis_admin" on public.classes;
create policy "tulis_admin" on public.classes for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- students
alter table public.students enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.students;
create policy "baca_sesuai_kelas" on public.students for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.students;
create policy "tulis_admin" on public.students for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- schedule
alter table public.schedule enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.schedule;
create policy "baca_sesuai_kelas" on public.schedule for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.schedule;
create policy "tulis_admin" on public.schedule for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- student_attendance
alter table public.student_attendance enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.student_attendance;
create policy "baca_sesuai_kelas" on public.student_attendance for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.student_attendance;
create policy "tulis_admin" on public.student_attendance for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- student_attendance_detail
alter table public.student_attendance_detail enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.student_attendance_detail;
create policy "baca_sesuai_kelas" on public.student_attendance_detail for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.student_attendance_detail;
create policy "tulis_admin" on public.student_attendance_detail for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- teacher_attendance: semua staf boleh baca, tulis hanya admin.
alter table public.teacher_attendance enable row level security;
drop policy if exists "baca_staf" on public.teacher_attendance;
create policy "baca_staf" on public.teacher_attendance for select to authenticated using (public.fn_is_staff());
drop policy if exists "tulis_admin" on public.teacher_attendance;
create policy "tulis_admin" on public.teacher_attendance for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- grades
alter table public.grades enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.grades;
create policy "baca_sesuai_kelas" on public.grades for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.grades;
create policy "tulis_admin" on public.grades for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- report_cards
alter table public.report_cards enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.report_cards;
create policy "baca_sesuai_kelas" on public.report_cards for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.report_cards;
create policy "tulis_admin" on public.report_cards for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- spp_bills
alter table public.spp_bills enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.spp_bills;
create policy "baca_sesuai_kelas" on public.spp_bills for select to authenticated
  using (public.fn_can_read_class(class_id));
drop policy if exists "tulis_admin" on public.spp_bills;
create policy "tulis_admin" on public.spp_bills for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- payment_history (pakai class milik siswa terkait)
alter table public.payment_history enable row level security;
drop policy if exists "baca_sesuai_kelas" on public.payment_history;
create policy "baca_sesuai_kelas" on public.payment_history for select to authenticated
  using (
    public.fn_my_role() in ('admin', 'kepala_sekolah', 'guru')
    or (public.fn_my_role() = 'wali_kelas' and exists (
      select 1 from public.students s
      where s.id = payment_history.student_id
        and s.class_id = public.fn_my_class_id()
    ))
    or public.fn_my_role() in ('orang_tua', 'siswa')
  );
drop policy if exists "tulis_admin" on public.payment_history;
create policy "tulis_admin" on public.payment_history for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- ---------------------------------------------------------------------
-- profiles: user boleh baca profilnya sendiri; admin kelola semua.
-- ---------------------------------------------------------------------

alter table public.profiles enable row level security;
drop policy if exists "baca_profil_sendiri_atau_admin" on public.profiles;
create policy "baca_profil_sendiri_atau_admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.fn_is_admin());
drop policy if exists "ubah_profil_sendiri" on public.profiles;
create policy "ubah_profil_sendiri" on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "kelola_profil_admin" on public.profiles;
create policy "kelola_profil_admin" on public.profiles for all to authenticated
  using (public.fn_is_admin()) with check (public.fn_is_admin());

-- Catatan: user tidak boleh mengubah role/class_id sendiri. Batasi lewat trigger.
create or replace function public.fn_profile_self_guard()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() = new.id and not public.fn_is_admin() then
    new.role := old.role;
    new.class_id := old.class_id;
    new.is_active := old.is_active;
    new.username := old.username;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_self_guard on public.profiles;
create trigger trg_profiles_self_guard
  before update on public.profiles
  for each row execute function public.fn_profile_self_guard();

-- ---------------------------------------------------------------------
-- Izin tabel untuk user login (akses tetap dibatasi RLS di atas).
-- Jalankan bagian ini juga jika muncul error "permission denied for table".
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
