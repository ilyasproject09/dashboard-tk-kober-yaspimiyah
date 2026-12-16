-- Tambahkan kelas TK dan Kober bila belum ada.
-- Jalankan di Supabase SQL Editor. Aman dijalankan berulang kali.

insert into public.classes (name, level, room, capacity)
values
  ('Kober', 'Kober', 'Ruang Kober', 38),
  ('TK', 'TK', 'Ruang TK', 40)
on conflict (name) do nothing;
