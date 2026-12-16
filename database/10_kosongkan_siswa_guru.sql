-- Kosongkan data siswa dan guru saja. Tabel, skema, kelas, akun, dan role tetap.
-- Relasi kelas ke guru (wali kelas) otomatis menjadi kosong (ON DELETE SET NULL).
-- Jalankan di Supabase SQL Editor. Tindakan ini tidak bisa dibatalkan.

delete from public.students;
delete from public.teachers;
