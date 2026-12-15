-- =====================================================================
-- Akun Wali Kelas - format username, email internal, dan password
-- Jalankan setelah 01_schema.sql dan 02_rls.sql.
--
-- FORMAT AKUN WALI KELAS
--   Username : wali.<slug-nama-kelas>
--              contoh: Kelompok Bermain -> wali.kelompok-bermain
--                      Kelompok A       -> wali.kelompok-a
--                      Kelompok B       -> wali.kelompok-b
--   Email    : <username>@wali.tkkober-yaspimiyah.sch.id
--              contoh: wali.kelompok-bermain@wali.tkkober-yaspimiyah.sch.id
--   Password awal : Wali@<tahun><kode-kelas>
--              contoh: Wali@2026KB, Wali@2026A, Wali@2026B
--   Wajib ganti password saat login pertama (must_change_password = true).
-- =====================================================================

-- Slug nama kelas -> huruf kecil, spasi/simbol jadi strip.
create or replace function public.fn_slug_kelas(p_name text)
returns text language sql immutable as $$
  select trim(both '-' from lower(regexp_replace(coalesce(p_name, ''), '[^a-zA-Z0-9]+', '-', 'g')));
$$;

-- Kode singkat kelas untuk password awal.
create or replace function public.fn_kode_kelas(p_name text)
returns text language sql immutable as $$
  select case
    when lower(p_name) = 'kelompok bermain' then 'KB'
    when lower(p_name) = 'kelompok a' then 'A'
    when lower(p_name) = 'kelompok b' then 'B'
    else upper(regexp_replace(coalesce(p_name, 'X'), '[^a-zA-Z0-9]+', '', 'g'))
  end;
$$;

-- Username baku akun wali kelas.
create or replace function public.fn_username_wali_kelas(p_name text)
returns text language sql immutable as $$
  select 'wali.' || public.fn_slug_kelas(p_name);
$$;

-- Email internal untuk Supabase Auth.
create or replace function public.fn_email_login(p_username text)
returns text language sql immutable as $$
  select lowercase(trim(p_username)) || '@wali.tkkober-yaspimiyah.sch.id';
$$;

-- Password awal baku akun wali kelas.
create or replace function public.fn_password_awal_wali_kelas(p_class_name text, p_tahun integer default null)
returns text language sql immutable as $$
  select 'Wali@' || coalesce(p_tahun::text, extract(year from now())::int::text) || public.fn_kode_kelas(p_class_name);
$$;

-- ---------------------------------------------------------------------
-- Fungsi: login pakai username.
-- Frontend memanggil RPC ini untuk mengubah username jadi email,
-- lalu memakai supabase.auth.signInWithPassword({ email, password }).
-- ---------------------------------------------------------------------
create or replace function public.fn_email_untuk_login(p_username text)
returns text language sql stable security definer set search_path = public as $$
  select u.email
  from public.profiles p
  join auth.users u on u.id = p.id
  where lower(p.username) = lower(trim(p_username))
     or lower(u.email) = lower(trim(p_username))
  limit 1;
$$;

grant execute on function public.fn_email_untuk_login(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Fungsi admin: buat akun wali kelas untuk satu kelas.
-- Hanya admin yang boleh memanggil.
-- Contoh: select public.fn_buat_akun_wali_kelas('<uuid-kelas>');
-- ---------------------------------------------------------------------
create or replace function public.fn_buat_akun_wali_kelas(
  p_class_id uuid,
  p_password text default null,
  p_full_name text default null,
  p_tahun integer default null
)
returns table (username text, email text, password text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_class public.classes;
  v_username text;
  v_email text;
  v_password text;
  v_user_id uuid := gen_random_uuid();
begin
  -- Boleh dipanggil admin yang login, atau dari SQL Editor (role postgres).
  if not (public.fn_is_admin() or auth.role() is null) then
    raise exception 'Hanya admin yang boleh membuat akun wali kelas.';
  end if;

  select * into v_class from public.classes where id = p_class_id;
  if not found then
    raise exception 'Kelas tidak ditemukan.';
  end if;

  v_username := public.fn_username_wali_kelas(v_class.name);
  v_email := public.fn_email_login(v_username);
  v_password := coalesce(nullif(p_password, ''), public.fn_password_awal_wali_kelas(v_class.name, p_tahun));

  if exists (select 1 from public.profiles where username = v_username)
     or exists (select 1 from auth.users where email = v_email) then
    raise exception 'Akun untuk kelas % sudah ada (%).', v_class.name, v_username;
  end if;

  insert into auth.users (
    id, instance_id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  )
  values (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    v_email,
    crypt(v_password, gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', array['email']),
    jsonb_build_object(
      'username', v_username,
      'full_name', coalesce(nullif(p_full_name, ''), 'Wali Kelas ' || v_class.name),
      'role', 'wali_kelas',
      'class_id', v_class.id
    ),
    now(),
    now()
  );

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  )
  values (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
    'email',
    v_user_id::text,
    now(), now(), now()
  );

  return query select v_username, v_email, v_password;
end;
$$;

revoke all on function public.fn_buat_akun_wali_kelas(uuid, text, text, integer) from public, anon;
grant execute on function public.fn_buat_akun_wali_kelas(uuid, text, text, integer) to authenticated;

-- ---------------------------------------------------------------------
-- Fungsi admin: buat akun admin pertama (username + password).
-- Dipakai sekali saat setup awal.
-- Contoh: select public.fn_buat_akun_admin('admin', 'Admin@2026');
-- ---------------------------------------------------------------------
create or replace function public.fn_buat_akun_admin(
  p_username text,
  p_password text,
  p_full_name text default 'Admin Sekolah'
)
returns table (username text, email text)
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_username text := lower(trim(p_username));
  v_email text := public.fn_email_login(p_username);
  v_user_id uuid := gen_random_uuid();
begin
  -- Hanya boleh dijalankan dari SQL Editor (role postgres), bukan dari API publik.
  if auth.role() is not null then
    raise exception 'Akun admin hanya bisa dibuat dari SQL Editor Supabase.';
  end if;

  if exists (select 1 from public.profiles where username = v_username) then
    raise exception 'Username % sudah ada.', v_username;
  end if;

  insert into auth.users (
    id, instance_id, aud, role, email,
    encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at
  )
  values (
    v_user_id,
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    v_email,
    crypt(p_password, gen_salt('bf')),
    now(),
    jsonb_build_object('provider', 'email', 'providers', array['email']),
    jsonb_build_object('username', v_username, 'full_name', p_full_name, 'role', 'admin'),
    now(),
    now()
  );

  insert into auth.identities (
    id, user_id, identity_data, provider, provider_id,
    last_sign_in_at, created_at, updated_at
  )
  values (
    gen_random_uuid(),
    v_user_id,
    jsonb_build_object('sub', v_user_id::text, 'email', v_email, 'email_verified', true),
    'email',
    v_user_id::text,
    now(), now(), now()
  );

  return query select v_username, v_email;
end;
$$;

revoke all on function public.fn_buat_akun_admin(text, text, text) from public, anon, authenticated;

-- Catatan: fn_buat_akun_admin hanya bisa dijalankan dari SQL Editor Supabase.
-- Jika lebih suka lewat Dashboard: Authentication > Users > Add user,
-- lalu jalankan:
--   update public.profiles set role = 'admin', must_change_password = false
--   where username = 'admin';
