# Database Supabase — TK Kober Yaspimiyah

Folder ini berisi skema database yang dipakai dashboard admin.
Semua tabel mulai **kosong**.

## File

| File | Isi | Jalankan |
| --- | --- | --- |
| `01_schema.sql` | Semua tabel, trigger `updated_at`, tabel `profiles`, view `v_kelas_ringkasan` | Pertama |
| `02_rls.sql` | Aturan akses (Row Level Security) per peran | Kedua |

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
- Role `admin` dan `kepala_sekolah` boleh menulis data di database; peran lain
  hanya bisa membaca sesuai aturan RLS.
- Semua akun yang login bisa membuka dashboard, tetapi akun ber-role selain
  `admin`/`kepala_sekolah` akan ditolak database saat mencoba menulis data.
