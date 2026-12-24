# Database Supabase — TK Kober Yaspimiyah

Folder ini berisi skema database yang dipakai dashboard admin.
Semua tabel mulai **kosong**.

## File

| File | Isi | Jalankan |
| --- | --- | --- |
| `01_schema.sql` | Semua tabel, trigger `updated_at`, tabel `profiles`, view `v_kelas_ringkasan` | Pertama |
| `02_rls.sql` | Aturan akses (Row Level Security) per peran | Kedua |
| `03_kelas_tk_kober.sql` | Batasi kelas hanya TK dan Kober pada database yang sudah terisi | Sekali, bila perlu |
| `04_hapus_kolom_siswa.sql` | Hapus kolom agama, sekolah asal, ayah, dan ibu dari tabel siswa | Sekali, bila perlu |
| `05_guru_nik_password.sql` | Ganti `nip` guru jadi `nik`, hapus `subject` guru, tambah `password`, hapus tabel `subjects` | Sekali, bila perlu |
| `06_absensi_unik.sql` | Hapus duplikat absensi lalu buat indeks unik per tanggal agar absensi tidak ganda | Sekali, bila perlu |
| `07_tahun_ajaran.sql` | Hapus tabel semester, tambah kolom `academic_year` di absensi, nilai, dan rapor lalu isi dari tahun ajaran | Sekali, wajib untuk laporan semester |
| `08_semester_arsip.sql` | Tambah tanggal semester Ganjil/Genap dan arsip permanen pada tahun ajaran | Sekali, wajib untuk input tahun ajaran baru |
| `09_kosongkan_data.sql` | Kosongkan semua data inputan (siswa, guru, absensi, nilai, notifikasi, dll) tanpa hapus tabel; kelas, akun, dan role tetap | Sekali, bila perlu |
| `10_kosongkan_siswa_guru.sql` | Kosongkan data siswa dan guru saja tanpa hapus tabel | Sekali, bila perlu |
| `11_hapus_absensi_tersisa.sql` | Hapus absensi yang tahun ajarannya kosong atau sudah tidak ada | Sekali, bila perlu |
| `12_kelas_tk_kober.sql` | Tidak lagi menambah kelas bawaan; kelas dibuat otomatis dari data siswa | Tidak perlu |
| `13_hapus_skema_tidak_dipakai.sql` | Hapus tabel yang tidak lagi dipakai | Sekali, tidak bisa dibatalkan |
| `14_app_settings.sql` | Tabel pengaturan global (Mode Pengembangan, dll.) | Sekali, aman diulang |
| `16_batalkan_trigger_dev_mode.sql` | Hapus pemicu database Mode Pengembangan (jika sebelumnya menjalankan 15) | Sekali, aman diulang |
| `17_kelas_kelompok.sql` | Ganti kelas menjadi Kelompok A - Utsman dan Kelompok B - Abu Bakar; data kelas lama (TK, Kober) dikosongkan | Sekali, aman diulang |
| `18_kelas_otomatis.sql` | Lepas batasan nama kelas dan hapus kelas kosong; kelas dibuat otomatis saat siswa ditambahkan | Sekali, aman diulang |

## Langkah setup

1. Buka **Supabase Dashboard > SQL Editor**.
2. Tempel seluruh isi `01_schema.sql`, lalu klik **Run**.
3. Tempel seluruh isi `02_rls.sql`, lalu klik **Run**.
4. Matikan pendaftaran publik: **Authentication > Sign In / Providers > Email**,
   matikan **Allow new users to sign up**.
5. Buat akun di **Authentication > Users > Add user**. Centang **Auto Confirm User**.
   Profil akun dibuat otomatis dengan `role = 'admin'` dan `is_active = true`.
6. Isi `.env` di root project dashboard dengan **Project URL** dan **anon public key**
   dari **Project Settings > API**. Kunci `service_role` tidak boleh ditaruh di frontend.

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon-public-key>
```

## Catatan peran

- Akun baru dari Authentication otomatis mendapat role `admin`.
- Jika ingin mengatur role lewat metadata, isi **User Metadata** saat membuat user,
  contoh `{"role":"admin"}` atau `{"role":"kepala_sekolah"}`.
- Semua user yang sudah login boleh membaca dan menulis data.
- Pengunjung tanpa login tidak diberi akses ke tabel.
- Role di `profiles` hanya informasi; tidak lagi membatasi akses data.
- Jalankan ulang `02_rls.sql` setelah memperbarui file ini.
