-- =====================================================================
-- TK Kober Yaspimiyah - Skema Database (Supabase / PostgreSQL)
-- Data awal sengaja KOSONG. Admin mengisi lewat aplikasi atau SQL Editor.
-- Jalankan file ini di Supabase Dashboard > SQL Editor.
-- =====================================================================

create extension if not exists pgcrypto;

-- Fungsi bantu: isi kolom updated_at otomatis saat update.
create or replace function public.fn_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Data referensi
-- ---------------------------------------------------------------------

create table if not exists public.academic_years (
  id uuid primary key default gen_random_uuid(),
  year text not null unique,
  start_date date,
  end_date date,
  ganjil_start date,
  ganjil_end date,
  genap_start date,
  genap_end date,
  status text not null default 'Aktif',
  archived boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.academic_year_archives (
  id uuid primary key default gen_random_uuid(),
  academic_year text not null unique,
  archived_at timestamptz not null default now(),
  snapshot jsonb not null default '{}'::jsonb
);

create table if not exists public.teachers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nik text unique,
  phone text,
  password text,
  status text not null default 'Aktif',
  qr_token text unique default gen_random_uuid()::text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (name in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')),
  level text check (level is null or level in ('Kelompok A - Utsman', 'Kelompok B - Abu Bakar')),
  room text,
  capacity integer check (capacity is null or capacity >= 0),
  homeroom_teacher_id uuid references public.teachers(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  nis text unique,
  nisn text,
  class_id uuid references public.classes(id) on delete set null,
  gender char(1) check (gender in ('L', 'P')),
  birth_place text,
  birth_date date,
  address text,
  parent_name text,
  parent_phone text,
  qr_token text unique default gen_random_uuid()::text,
  status text not null default 'Aktif',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


-- ---------------------------------------------------------------------
-- Akademik
-- ---------------------------------------------------------------------


create table if not exists public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  academic_year text,
  class_id uuid not null references public.classes(id) on delete cascade,
  present integer not null default 0,
  sick integer not null default 0,
  excused integer not null default 0,
  absent integer not null default 0,
  percent numeric(5, 2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.student_attendance_detail (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  nis text,
  date date not null,
  academic_year text,
  class_id uuid not null references public.classes(id) on delete cascade,
  status text not null default 'Hadir' check (status in ('Hadir', 'Sakit', 'Izin', 'Alpa')),
  source text not null default 'manual' check (source in ('manual', 'scan')),
  scan_time timestamptz,
  device_id text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.teacher_attendance (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid references public.teachers(id) on delete set null,
  teacher_name text not null,
  date date not null,
  academic_year text,
  time_in text,
  time_out text,
  status text not null default 'Hadir' check (status in ('Hadir', 'Izin', 'Sakit', 'Alpa')),
  source text not null default 'manual' check (source in ('manual', 'scan')),
  scan_time timestamptz,
  device_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.attendance_scans (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  teacher_id uuid references public.teachers(id) on delete set null,
  scan_target text not null check (scan_target in ('siswa', 'guru')),
  scan_code text not null,
  scanned_at timestamptz not null default now(),
  device_id text,
  operator_id uuid references auth.users(id) on delete set null,
  result text not null default 'berhasil' check (result in ('berhasil', 'duplikat', 'tidak_dikenal', 'gagal')),
  note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_attendance_scans_time on public.attendance_scans(scanned_at);
create index if not exists idx_attendance_scans_student on public.attendance_scans(student_id);

create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  nis text,
  academic_year text,
  class_id uuid not null references public.classes(id) on delete cascade,
  subject text not null,
  daily numeric(5, 2),
  mid numeric(5, 2),
  final numeric(5, 2),
  total numeric(5, 2),
  predikat text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_cards (
  id uuid primary key default gen_random_uuid(),
  student_id uuid references public.students(id) on delete set null,
  student_name text not null,
  nis text,
  academic_year text,
  class_id uuid not null references public.classes(id) on delete cascade,
  average numeric(5, 2),
  rank_no integer,
  attendance text,
  status text not null default 'Belum Terbit' check (status in ('Sudah Terbit', 'Proses', 'Belum Terbit')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);



-- ---------------------------------------------------------------------
-- Administrasi & keuangan
-- ---------------------------------------------------------------------






-- ---------------------------------------------------------------------
-- Komunikasi
-- ---------------------------------------------------------------------

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date,
  category text,
  excerpt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date,
  category text,
  views integer not null default 0,
  excerpt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date,
  place text,
  category text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text,
  time_label text,
  target text,
  read boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.parent_info (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  date date,
  category text,
  excerpt text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Pengaturan & role
-- ---------------------------------------------------------------------



-- ---------------------------------------------------------------------
-- Akun pengguna (terhubung ke auth.users Supabase)
-- ---------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  full_name text not null default '',
  role text not null default 'admin'
    check (role in ('admin', 'kepala_sekolah', 'guru', 'wali_kelas', 'orang_tua', 'siswa')),
  class_id uuid references public.classes(id) on delete set null,
  is_active boolean not null default true,
  must_change_password boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Profil dibuat otomatis saat user baru dibuat di auth.users.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username, full_name, role, class_id)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(nullif(new.raw_user_meta_data->>'role', ''), 'admin'),
    nullif(new.raw_user_meta_data->>'class_id', '')::uuid
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Trigger updated_at untuk semua tabel
-- ---------------------------------------------------------------------

do $$
declare
  t text;
begin
  foreach t in array array[
    'academic_years', 'teachers', 'classes', 'students', 'parents',
    'schedule', 'student_attendance', 'student_attendance_detail',
    'teacher_attendance', 'grades', 'report_cards', 'calendar_events',
    'teaching_assignments', 'ppdb_applicants', 'alumni', 'spp_bills',
    'payment_history', 'letters', 'announcements', 'news', 'activities',
    'notifications', 'parent_info', 'roles', 'profiles'
  ]
  loop
    execute format(
      'drop trigger if exists trg_%1$s_updated_at on public.%1$s;
       create trigger trg_%1$s_updated_at before update on public.%1$s
       for each row execute function public.fn_set_updated_at();', t
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- Index untuk relasi yang sering dipakai
-- ---------------------------------------------------------------------

create index if not exists idx_students_class on public.students(class_id);
create index if not exists idx_attendance_class_date on public.student_attendance(class_id, date);
create index if not exists idx_attendance_detail_class_date on public.student_attendance_detail(class_id, date);
create index if not exists idx_grades_class on public.grades(class_id);
create index if not exists idx_report_cards_class on public.report_cards(class_id);
create index if not exists idx_profiles_class on public.profiles(class_id);
create index if not exists idx_profiles_username on public.profiles(username);

-- Migrasi untuk database yang sudah ada: tambah kolom baru bila belum ada.
alter table public.students add column if not exists qr_token text unique default gen_random_uuid()::text;
alter table public.teachers add column if not exists qr_token text unique default gen_random_uuid()::text;
alter table public.student_attendance_detail add column if not exists source text not null default 'manual';
alter table public.student_attendance_detail add column if not exists scan_time timestamptz;
alter table public.student_attendance_detail add column if not exists device_id text;
alter table public.teacher_attendance add column if not exists source text not null default 'manual';
alter table public.teacher_attendance add column if not exists scan_time timestamptz;
alter table public.teacher_attendance add column if not exists device_id text;

create index if not exists idx_students_qr_token on public.students(qr_token);
create index if not exists idx_teachers_qr_token on public.teachers(qr_token);

-- ---------------------------------------------------------------------
-- View ringkasan kelas (dipakai halaman Data Kelas / Wali Kelas)
-- ---------------------------------------------------------------------

create or replace view public.v_kelas_ringkasan as
select
  c.id,
  c.name,
  c.level,
  c.room,
  c.capacity,
  c.homeroom_teacher_id,
  t.name as homeroom,
  count(s.id) filter (where s.gender = 'L') as male,
  count(s.id) filter (where s.gender = 'P') as female,
  count(s.id) as total
from public.classes c
left join public.teachers t on t.id = c.homeroom_teacher_id
left join public.students s on s.class_id = c.id
group by c.id, c.name, c.level, c.room, c.capacity, c.homeroom_teacher_id, t.name;

-- ---------------------------------------------------------------------
-- Pengaturan global (berlaku untuk semua perangkat admin)
-- ---------------------------------------------------------------------

create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz not null default now()
);
