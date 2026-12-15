-- =====================================================================
-- Kumpulan query siap pakai untuk TK Kober Yaspimiyah
-- Semua data awal kosong. Admin membuat data lewat aplikasi / query di sini.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. SETUP AWAL (jalankan sekali, ganti data sesuai kebutuhan)
-- ---------------------------------------------------------------------

-- Tambah tahun ajaran & semester
insert into public.academic_years (year, semester, start_date, end_date, status)
values ('2026/2027', 'Ganjil', '2026-07-13', '2027-06-25', 'Aktif');

insert into public.semesters (name, year, start_date, end_date, status)
values ('Ganjil', '2026/2027', '2026-07-13', '2026-12-31', 'Aktif');

-- Tambah kelas (contoh 3 kelompok)
insert into public.classes (name, level, room, capacity)
values
  ('Kelompok Bermain', 'Kelompok Bermain', 'Ruang KB', 20),
  ('Kelompok A', 'Kelompok A', 'Ruang A', 20),
  ('Kelompok B', 'Kelompok B', 'Ruang B', 20)
on conflict (name) do nothing;

-- Role bawaan
insert into public.roles (code, name, description, permissions)
values
  ('R-ADMIN', 'Admin', 'Pengelola penuh sistem.', 'Semua menu'),
  ('R-KEPSEK', 'Kepala Sekolah', 'Memantau laporan dan data.', 'Lihat semua data'),
  ('R-GURU', 'Guru', 'Mengelola kelas yang diampu.', 'Lihat data, ubah terbatas'),
  ('R-WALI', 'Wali Kelas', 'Mengelola kelas dan siswa kelasnya.', 'Lihat dan ubah data kelas sendiri'),
  ('R-ORTU', 'Orang Tua', 'Melihat informasi anak.', 'Lihat data anak')
on conflict (code) do nothing;

-- ---------------------------------------------------------------------
-- 2. AKUN & LOGIN
-- ---------------------------------------------------------------------

-- Buat akun admin pertama (ganti username & password).
-- Catatan: jika dipanggil dari SQL Editor (role postgres), fn_is_admin() false
-- sehingga fungsi admin ditolak. Buat admin lewat Dashboard > Authentication,
-- lalu jalankan:
--   update public.profiles set role = 'admin', must_change_password = false
--   where username = 'admin';

-- Format akun wali kelas:
--   Username      : wali.<slug-nama-kelas>  -> wali.kelompok-bermain / wali.kelompok-a / wali.kelompok-b
--   Email internal: <username>@wali.tkkober-yaspimiyah.sch.id
--   Password awal : Wali@<tahun><kode>      -> Wali@2026KB / Wali@2026A / Wali@2026B

-- Buat akun wali kelas untuk Kelompok A (jalankan sebagai admin yang login)
-- select public.fn_buat_akun_wali_kelas(
--   (select id from public.classes where name = 'Kelompok A')
-- );

-- Buat akun wali kelas dengan password sendiri
-- select public.fn_buat_akun_wali_kelas(
--   (select id from public.classes where name = 'Kelompok A'),
--   'PasswordBaru123'
-- );

-- Cari email login dari username (dipakai halaman login)
select public.fn_email_untuk_login('wali.kelompok-a');

-- Daftar akun wali kelas beserta kelasnya
select
  p.username,
  u.email,
  p.full_name,
  c.name as kelas,
  p.is_active,
  p.must_change_password
from public.profiles p
left join auth.users u on u.id = p.id
left join public.classes c on c.id = p.class_id
where p.role = 'wali_kelas'
order by c.name;

-- Ganti / reset password wali kelas (dari SQL Editor sebagai postgres)
-- update auth.users
-- set encrypted_password = crypt('Wali@2026KB', gen_salt('bf')),
--     must_change_password = true
-- where email = 'wali.kelompok-bermain@wali.tkkober-yaspimiyah.sch.id';

-- Lihat akun yang sedang login
select p.username, p.full_name, p.role, c.name as kelas
from public.profiles p
left join public.classes c on c.id = p.class_id
where p.id = auth.uid();

-- ---------------------------------------------------------------------
-- 3. DATA MASTER
-- ---------------------------------------------------------------------

-- Tambah guru
insert into public.teachers (name, nip, subject, phone, status)
values ('Nama Guru', 'NIP-001', 'Mata Pelajaran', '08xx', 'Aktif');

-- Tambah siswa (kelas harus ada dulu)
insert into public.students (name, nis, nisn, class_id, gender, status)
values (
  'Nama Siswa', '202601001', '0071234001',
  (select id from public.classes where name = 'Kelompok Bermain'),
  'P', 'Aktif'
);

-- Tambah mata pelajaran
insert into public.subjects (code, name, hours, level)
values ('MAPEL-01', 'Nama Mata Pelajaran', 2, 'Kelompok A');

-- Daftar siswa per kelas
select s.nis, s.name, c.name as kelas
from public.students s
join public.classes c on c.id = s.class_id
order by c.name, s.name;

-- ---------------------------------------------------------------------
-- 4. DASHBOARD & REKAP
-- ---------------------------------------------------------------------

-- Ringkasan dashboard
select
  (select count(*) from public.students) as total_siswa,
  (select count(*) from public.teachers) as total_guru,
  (select count(*) from public.classes) as total_kelas,
  (select count(*) from public.subjects) as total_mapel;

-- Siswa per kelas (laki-laki, perempuan, total)
select name as kelas, homeroom as wali_kelas, male as laki_laki, female as perempuan, total
from public.v_kelas_ringkasan
order by name;

-- Rekap nilai per kelas
select student_name, subject, daily, mid, final, total, predikat
from public.grades
where class_id = (select id from public.classes where name = 'Kelompok A')
order by student_name;

-- Rata-rata nilai per kelas
select c.name as kelas, round(avg(g.total), 2) as rata_rata
from public.grades g
join public.classes c on c.id = g.class_id
group by c.name
order by c.name;

-- Rekap kehadiran siswa per kelas
select c.name as kelas, a.date, a.present, a.sick, a.excused, a.absent, a.percent
from public.student_attendance a
join public.classes c on c.id = a.class_id
order by a.date desc, c.name;

-- Daftar hadir per siswa (kelas tertentu, tanggal tertentu)
select student_name, nis, status, note
from public.student_attendance_detail
where class_id = (select id from public.classes where name = 'Kelompok Bermain')
  and date = current_date
order by student_name;

-- Kehadiran guru
select teacher_name, date, time_in, time_out, status
from public.teacher_attendance
order by date desc, teacher_name;

-- Rapor per kelas
select student_name, nis, average, rank_no, attendance, status
from public.report_cards
where class_id = (select id from public.classes where name = 'Kelompok B')
order by rank_no;

-- ---------------------------------------------------------------------
-- 5. ADMINISTRASI & KEUANGAN
-- ---------------------------------------------------------------------

-- Daftar pendaftar PPDB
select ticket, name, origin, parent, phone, status
from public.ppdb_applicants
order by ticket;

-- Tagihan belum lunas
select invoice, student_name, month, amount, due_date, status
from public.spp_bills
where status <> 'Lunas'
order by due_date;

-- Tagihan per kelas
select c.name as kelas, count(b.id) as jumlah_tagihan, sum(b.amount) as total
from public.spp_bills b
join public.classes c on c.id = b.class_id
group by c.name;

-- Riwayat pembayaran
select date, student_name, method, amount, reference, status
from public.payment_history
order by date desc;

-- Total pembayaran berhasil

select coalesce(sum(amount), 0) as total_pembayaran
from public.payment_history
where status = 'Berhasil';

-- Surat
select number, title, type, date, signer, status
from public.letters
order by date desc;

-- ---------------------------------------------------------------------
-- 6. KOMUNIKASI
-- ---------------------------------------------------------------------

-- Pengumuman terbaru
select title, date, category, excerpt
from public.announcements
order by date desc
limit 5;

-- Berita sekolah
select title, date, category, views, excerpt
from public.news
order by date desc;

-- Kegiatan mendatang
select title, date, place, category
from public.activities
where date >= current_date
order by date;

-- Notifikasi belum dibaca
select title, message, time_label, target
from public.notifications
where read = false
order by created_at desc;

-- Info untuk orang tua
select title, date, category, excerpt
from public.parent_info
order by date desc;

-- ---------------------------------------------------------------------
-- 7. LAPORAN CSV (contoh yang bisa dijalankan dari Supabase)
-- ---------------------------------------------------------------------

-- Laporan siswa
select s.name as "Nama", s.nis as "NIS", s.nisn as "NISN", c.name as "Kelas",
       case s.gender when 'L' then 'Laki-laki' when 'P' then 'Perempuan' else '' end as "Jenis Kelamin",
       s.status as "Status"
from public.students s
left join public.classes c on c.id = s.class_id
order by c.name, s.name;

-- Laporan guru
select name as "Nama", nip as "NIP", subject as "Mata Pelajaran", status as "Status"
from public.teachers
order by name;

-- Laporan keuangan
select date as "Tanggal", student_name as "Siswa", method as "Metode",
       amount as "Jumlah", reference as "Referensi", status as "Status"
from public.payment_history
order by date;

-- ---------------------------------------------------------------------
-- 8. PENGATURAN
-- ---------------------------------------------------------------------

-- Simpan pengaturan aplikasi (key-value JSON)
insert into public.app_settings (key, value)
values ('profil_sekolah', '{"nama":"","npsn":"","alamat":"","telepon":"","email":"","kepala_sekolah":""}'::jsonb)
on conflict (key) do update set value = excluded.value, updated_at = now();

select key, value from public.app_settings;

-- Kosongkan satu tabel (hati-hati, tidak bisa dibatalkan)
-- truncate table public.students cascade;
