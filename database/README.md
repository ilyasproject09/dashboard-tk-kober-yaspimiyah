# Database Supabase — TK Kober Yaspimiyah

Folder ini berisi skema dan query untuk Supabase. Semua tabel mulai **kosong**.
Data contoh tidak dipakai. Admin mengisi data sendiri lewat aplikasi atau SQL Editor.

## Urutan file

| File | Isi | Jalankan |
| --- | --- | --- |
| `01_schema.sql` | Semua tabel, trigger `updated_at`, akun `profiles`, view `v_kelas_ringkasan` | Pertama |
| `02_rls.sql` | Aturan akses (Row Level Security) per peran | Kedua |
| `03_akun_wali_kelas.sql` | Fungsi format username, email, password wali kelas | Ketiga |
| `04_query.sql` | Contoh query: setup awal, rekap, laporan | Kapan saja |

Jalankan berurutan di **Supabase Dashboard > SQL Editor**.

## Langkah setup

1. Buat project baru di [supabase.com](https://supabase.com/dashboard).
2. Buka **SQL Editor**, tempel isi `01_schema.sql`, lalu klik **Run**.
3. Ulangi untuk `02_rls.sql`, lalu `03_akun_wali_kelas.sql`.
4. Buat akun admin pertama dari SQL Editor (`03_akun_wali_kelas.sql`):

   ```sql
   select public.fn_buat_akun_admin('admin', 'Admin@2026');
   ```

   Nama login admin menjadi `admin@wali.tkkober-yaspimiyah.sch.id`.
5. Isi data awal dengan query di `04_query.sql` (kelas, tahun ajaran, guru, siswa, dll).
6. Ambil **Project URL** dan **anon public key** dari **Project Settings > API**.
   Simpan di file `.env` pada root project aplikasi (jangan di-commit):

   ```env
   VITE_SUPABASE_URL=https://<project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<anon-public-key>
   ```

   Kunci `service_role` tidak boleh ditaruh di frontend.

## Format akun wali kelas

Satu kelas punya satu akun wali kelas.

| Kelas | Username | Email internal (Supabase Auth) | Password awal |
| --- | --- | --- | --- |
| Kelompok Bermain | `wali.kelompok-bermain` | `wali.kelompok-bermain@wali.tkkober-yaspimiyah.sch.id` | `Wali@2026KB` |
| Kelompok A | `wali.kelompok-a` | `wali.kelompok-a@wali.tkkober-yaspimiyah.sch.id` | `Wali@2026A` |
| Kelompok B | `wali.kelompok-b` | `wali.kelompok-b@wali.tkkober-yaspimiyah.sch.id` | `Wali@2026B` |

Aturan umum:

- **Username:** `wali.` + nama kelas huruf kecil, spasi diganti strip.
- **Email internal:** `<username>@wali.tkkober-yaspimiyah.sch.id` (dibuat otomatis).
- **Password awal:** `Wali@<tahun><kode kelas>`.
  Kode kelas: `Kelompok Bermain` = `KB`, `Kelompok A` = `A`, `Kelompok B` = `B`.
- Password wajib diganti saat login pertama (`must_change_password = true`).
- Profil wali kelas menyimpan `role = 'wali_kelas'` dan `class_id` kelasnya.
  Dengan ini wali kelas hanya melihat data kelasnya sendiri (aturan di `02_rls.sql`).

### Membuat akun wali kelas

Dari SQL Editor (jalankan setelah kelas ada):

```sql
-- Password otomatis: Wali@2026A
select public.fn_buat_akun_wali_kelas(
  (select id from public.classes where name = 'Kelompok A')
);

-- Password sendiri
select public.fn_buat_akun_wali_kelas(
  (select id from public.classes where name = 'Kelompok A'),
  'PasswordBaru123'
);
```

Dari aplikasi (admin sudah login), panggil RPC dengan nama fungsi yang sama.

### Login di aplikasi

Supabase Auth memakai email. Halaman login cukup minta **username**, lalu:

1. Panggil RPC `fn_email_untuk_login(username)` untuk mendapat email.
2. Panggil `supabase.auth.signInWithPassword({ email, password })`.

## Peran dan hak akses

| Peran (`profiles.role`) | Baca | Tulis |
| --- | --- | --- |
| `admin` | Semua data | Semua data |
| `kepala_sekolah` | Semua data | Tidak |
| `guru` | Semua data | Tidak |
| `wali_kelas` | Data kelasnya + data umum | Tidak |
| `orang_tua`, `siswa` | Data umum + riwayat pembayaran | Tidak |

Tulis data hanya untuk admin. Ubah aturan di `02_rls.sql` jika perlu.

## Catatan integrasi frontend (nanti)

- Koleksi aplikasi saat ini memakai `localStorage` (`src/lib/crud.js`).
  Setelah Supabase siap, `useCollection` bisa diganti agar membaca tabel Supabase.
- Nama kolom database memakai `snake_case` (contoh `class_id`, `time_slot`, `rank_no`).
  Saat integrasi, petakan ke nama kolom yang dipakai halaman (contoh `class`, `time`, `rank`).
- Tanggal di database bertipe `date`. Format tampilan `dd-mm-yyyy` di aplikasi perlu dikonversi.
- Jumlah kolom `amount` di database bertipe `numeric`. Tampilan `Rp150.000` diformat di frontend.
