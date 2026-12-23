-- Tambahkan kelas Kelompok A - Utsman dan Kelompok B - Abu Bakar bila belum ada.
-- Jalankan di Supabase SQL Editor. Aman dijalankan berulang kali.

insert into public.classes (name, level, room, capacity)
values
  ('Kelompok A - Utsman', 'Kelompok A - Utsman', 'Ruang Kelompok A', 38),
  ('Kelompok B - Abu Bakar', 'Kelompok B - Abu Bakar', 'Ruang Kelompok B', 40)
on conflict (name) do nothing;
