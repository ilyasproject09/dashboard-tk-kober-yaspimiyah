import { supabase } from './supabase';

export async function getDevMode() {
  try {
    const { data, error } = await supabase.from('app_settings').select('value').eq('key', 'devMode').maybeSingle();
    if (error) return false;
    return data?.value === 'Aktif';
  } catch {
    return false;
  }
}

export async function setDevMode(value) {
  const { error } = await supabase.from('app_settings').upsert(
    { key: 'devMode', value: value ? 'Aktif' : 'Mati', updated_at: new Date().toISOString() },
    { onConflict: 'key' }
  );
  if (error) throw error;
}

export async function blockIfDevMode() {
  if (await getDevMode()) throw new Error('Sedang dalam mode pengembangan.');
}
// Data contoh di src/data/dummy.js tetap ada, tetapi dashboard kini membaca dan
// menulis langsung ke Supabase. Halaman tetap memakai nama kolom lama; file ini
// memetakan nama kolom database (snake_case) ke nama yang dipakai halaman.

const pad = (n) => String(n).padStart(2, '0');

const BULAN = {
  januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6,
  juli: 7, agustus: 8, september: 9, oktober: 10, november: 11, desember: 12,
};

function dispDate(v) {
  if (!v) return '';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
    const [y, m, d] = s.slice(0, 10).split('-');
    return `${d}-${m}-${y}`;
  }
  return s;
}

function isoDate(v) {
  if (!v) return null;
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  let m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  m = s.toLowerCase().match(/^([a-z]+)\s+(\d{4})$/);
  if (m && BULAN[m[1]]) return `${m[2]}-${pad(BULAN[m[1]])}-01`;
  return null;
}

export function isoDateValue(v) {
  return isoDate(v) || '';
}

function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function dispDateTime(v) {
  if (!v) return '';
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()} ${pad(d.getHours())}.${pad(d.getMinutes())}`;
}

const toNum = (v) => {
  if (v === undefined || v === null || v === '') return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v : null;
  const n = Number(String(v).replace(/[^0-9,-]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
const toInt = (v) => {
  const n = toNum(v);
  return n === null ? null : Math.round(n);
};
const toNum0 = (v) => toNum(v) ?? 0;
const fmtRp = (v) => 'Rp' + (Number(v) || 0).toLocaleString('id-ID');

function normGender(v) {
  const s = String(v || '').trim().toLowerCase();
  if (s === 'l' || s === 'laki-laki' || s === 'laki laki') return 'L';
  if (s === 'p' || s === 'perempuan') return 'P';
  return null;
}

const ROLE_LABEL = {
  admin: 'Admin', kepala_sekolah: 'Kepala Sekolah', guru: 'Guru',
  wali_kelas: 'Wali Kelas', orang_tua: 'Orang Tua', siswa: 'Siswa',
};
const ROLE_ENUM = {
  Admin: 'admin', 'Kepala Sekolah': 'kepala_sekolah', Guru: 'guru',
  'Wali Kelas': 'wali_kelas', 'Orang Tua': 'orang_tua', Siswa: 'siswa',
};
const ROLE_CODE = {
  'R-ADMIN': 'admin', 'R-KEPSEK': 'kepala_sekolah', 'R-GURU': 'guru',
  'R-WALI': 'wali_kelas', 'R-ORTU': 'orang_tua', 'R-SISWA': 'siswa',
};

// Samakan penulisan nama kelas agar cocok walau beda huruf besar/kecil,
// spasi, atau jenis tanda hubung. Contoh: "Kelompok A - Utsman" = "kelompok a–utsman".
const normClassName = (v) => String(v ?? '').toLowerCase()
  .replace(/[\u2010-\u2015\u2212]/g, '-')
  .replace(/\s*-\s*/g, '-')
  .replace(/\s+/g, ' ')
  .trim();
const looseClassName = (v) => normClassName(v).replace(/[^a-z0-9]/g, '');

// Cari kelas yang sudah ada dengan pencocokan nama yang longgar.
function findClassByName(name, lk) {
  const key = normClassName(name);
  if (!key) return null;
  const list = lk.classes || [];
  return list.find((c) => normClassName(c.name) === key)
    || list.find((c) => looseClassName(c.name) === looseClassName(name))
    || null;
}

async function getLookups() {
  const [classes, teachers, students, years] = await Promise.all([
    supabase.from('classes').select('id,name,room,homeroom_teacher_id'),
    supabase.from('teachers').select('id,name,nik,phone,password,qr_token'),
    supabase.from('students').select('id,name,nis,class_id,gender,parent_name,parent_phone,address,qr_token'),
    supabase.from('academic_years').select('id,year,start_date,end_date,status,ganjil_start,ganjil_end,genap_start,genap_end,archived,archived_at'),
  ]);
  for (const r of [classes, teachers, students, years]) {
    if (r.error) throw r.error;
  }
  const kelas = classes.data || [];
  const guru = teachers.data || [];
  const siswa = students.data || [];
  const tahun = years.data || [];
  return {
    classes: kelas,
    teachers: guru,
    students: siswa,
    years: tahun,
    classById: Object.fromEntries(kelas.map((c) => [c.id, c])),
    classByName: Object.fromEntries(kelas.map((c) => [c.name, c])),
    teacherById: Object.fromEntries(guru.map((t) => [t.id, t])),
    teacherByName: Object.fromEntries(guru.map((t) => [t.name, t])),
    studentById: Object.fromEntries(siswa.map((s) => [s.id, s])),
    studentByName: Object.fromEntries(siswa.map((s) => [s.name, s])),
  };
}

// Tahun ajaran yang sedang aktif (status Aktif, jika tidak ada pakai yang pertama).
function activeYearText(lk) {
  const years = lk.years || [];
  return (years.find((y) => y.status === 'Aktif') || years[0])?.year || null;
}

// Tahun ajaran yang mencakup tanggal tertentu. Jika tidak ada yang cocok,
// pakai tahun ajaran aktif.
function yearForDate(iso, lk) {
  const hit = (lk.years || []).find((y) => y.start_date && y.end_date && y.start_date <= iso && iso <= y.end_date);
  return hit?.year || activeYearText(lk);
}

function needClass(v, lk) {
  const hit = findClassByName(v.class, lk);
  if (!hit) {
    const avail = (lk.classes || []).map((c) => c.name).filter(Boolean);
    throw new Error(`Kelas "${v.class || '-'}" belum ada di Data Kelas.${avail.length ? ` Pilihan: ${avail.join(', ')}.` : ''}`);
  }
  return hit.id;
}

// Daftarkan kelas baru otomatis bila nama kelas belum ada di Data Kelas.
// Nama yang sama (walau beda huruf besar/kecil atau spasi) memakai kelas yang sama.
async function ensureClass(name, lk) {
  const cleanName = String(name ?? '').trim().replace(/\s+/g, ' ');
  if (!cleanName) return null;
  const found = findClassByName(cleanName, lk);
  if (found) return found.id;
  const { data, error } = await supabase.from('classes')
    .insert({ name: cleanName, level: cleanName })
    .select('id,name,room,homeroom_teacher_id').single();
  if (error) {
    // Mungkin sudah dibuat proses lain; cek ulang sebelum menyerah.
    const { data: rows } = await supabase.from('classes').select('id,name,room,homeroom_teacher_id');
    const hit = findClassByName(cleanName, { classes: rows || [] });
    if (hit) return hit.id;
    throw error;
  }
  lk.classes = [...(lk.classes || []), data];
  lk.classById = { ...(lk.classById || {}), [data.id]: data };
  lk.classByName = { ...(lk.classByName || {}), [data.name]: data };
  return data.id;
}

const COLLECTIONS = {
  students: {
    table: 'students',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', nis: r.nis || '', nisn: r.nisn || '',
      class: lk.classById[r.class_id]?.name || '', gender: r.gender || '',
      qrToken: r.qr_token || '',
      birth: dispDate(r.birth_date), birthPlace: r.birth_place || '',
      address: r.address || '',
      parent: r.parent_name || '', parentPhone: r.parent_phone || '', phone: r.parent_phone || '',
      status: r.status || 'Aktif',
    }),
    write: (v, lk) => {
      const name = String(v.name || '').trim();
      if (!name) throw new Error('Nama siswa wajib diisi.');
      // Kolom lain opsional; bisa dilengkapi lewat edit data.
      const className = String(v.class || '').trim();
      const text = (x) => String(x ?? '').trim() || null;
      return {
      name, nis: text(v.nis), nisn: text(v.nisn),
      class_id: className ? needClass(v, lk) : null, gender: normGender(v.gender),
      birth_place: text(v.birthPlace), birth_date: isoDate(v.birth),
      address: text(v.address), parent_name: text(v.parent),
      parent_phone: text(v.parentPhone || v.phone), status: v.status || 'Aktif',
      };
    },
  },
  classes: {
    table: 'classes',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', level: r.level || '', homeroom: lk.teacherById[r.homeroom_teacher_id]?.name || '',
      room: r.room || '', capacity: r.capacity ?? '',
      male: lk.students.filter((s) => s.class_id === r.id && s.gender === 'L').length,
      female: lk.students.filter((s) => s.class_id === r.id && s.gender === 'P').length,
    }),
    write: (v, lk) => {
      const namaKelas = String(v.name || '').trim().replace(/\s+/g, ' ');
      if (!namaKelas) throw new Error('Nama kelas wajib diisi.');
      return {
      name: namaKelas, level: namaKelas, room: v.room || null,
      capacity: v.capacity === '' || v.capacity === null || v.capacity === undefined ? null : toInt(v.capacity),
      homeroom_teacher_id: lk.teacherByName[v.homeroom]?.id ?? null,
      };
    },
  },
  teachers: {
    table: 'teachers',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', nik: r.nik || '', phone: r.phone || '', password: r.password || '',
      status: r.status || 'Aktif', qrToken: r.qr_token || '',
      homeroom: lk.classes.filter((c) => c.homeroom_teacher_id === r.id).map((c) => c.name).join(', ') || '-',
    }),
    write: (v) => {
      const phone = String(v.phone || '').trim();
      if (!phone) throw new Error('No. telepon guru tidak boleh kosong.');
      const nik = String(v.nik || '').trim();
      if (!nik) throw new Error('NIK guru tidak boleh kosong.');
      return {
        name: v.name || '', nik, phone, password: v.password || null, status: v.status || 'Aktif',
      };
    },
  },
  academicYears: {
    table: 'academic_years',
    read: (r) => ({
      id: r.id, year: r.year || '',
      start: dispDate(r.ganjil_start || r.start_date), end: dispDate(r.genap_end || r.end_date),
      ganjilStart: dispDate(r.ganjil_start || r.start_date), ganjilEnd: dispDate(r.ganjil_end),
      genapStart: dispDate(r.genap_start), genapEnd: dispDate(r.genap_end || r.end_date),
      status: r.status || 'Aktif', archived: Boolean(r.archived), archivedAt: dispDate(r.archived_at),
    }),
    write: (v) => {
      const year = String(v.year || '').trim();
      if (!/^\d{4}\s*\/\s*\d{4}$/.test(year)) throw new Error('Tahun ajaran harus berformat 2026/2027.');
      // Data lama tanpa kolom semester memakai start/end sebagai cadangan.
      const gs = isoDate(v.ganjilStart) || isoDate(v.start);
      const ge = isoDate(v.ganjilEnd);
      const ns = isoDate(v.genapStart);
      const ne = isoDate(v.genapEnd) || isoDate(v.end);
      if (!gs || !ge || !ns || !ne) {
        throw new Error('Tanggal mulai dan selesai semester Ganjil dan Genap wajib diisi.');
      }
      if (gs > ge || ns > ne) throw new Error('Tanggal selesai semester tidak boleh sebelum tanggal mulai.');
      if (ge >= ns) throw new Error('Semester Genap harus dimulai setelah semester Ganjil selesai.');
      return {
        year: year.replace(/\s*\/\s*/, '/'),
        ganjil_start: gs, ganjil_end: ge, genap_start: ns, genap_end: ne,
        start_date: gs, end_date: ne,
        status: v.status || 'Aktif',
      };
    },
  },
  studentAttendance: {
    table: 'student_attendance',
    read: (r, lk) => ({
      id: r.id, date: dispDate(r.date), class: lk.classById[r.class_id]?.name || '',
      present: Number(r.present) || 0, sick: Number(r.sick) || 0, excused: Number(r.excused) || 0,
      absent: Number(r.absent) || 0, percent: Number(r.percent) || 0, academicYear: r.academic_year || '',
    }),
    write: (v, lk) => {
      const date = isoDate(v.date) || todayIso();
      return {
        date, class_id: needClass(v, lk), academic_year: yearForDate(date, lk),
        present: toInt(v.present) ?? 0, sick: toInt(v.sick) ?? 0, excused: toInt(v.excused) ?? 0,
        absent: toInt(v.absent) ?? 0, percent: toNum0(v.percent),
      };
    },
  },
  studentAttendanceDetail: {
    table: 'student_attendance_detail',
    read: (r, lk) => ({
      id: r.id, date: dispDate(r.date), name: r.student_name || '', nis: r.nis || '',
      class: lk.classById[r.class_id]?.name || '', status: r.status || 'Hadir', note: r.note || '', academicYear: r.academic_year || '',
    }),
    write: (v, lk) => {
      const date = isoDate(v.date) || todayIso();
      return {
        student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
        date, class_id: needClass(v, lk), academic_year: yearForDate(date, lk), status: v.status || 'Hadir', note: v.note || null,
      };
    },
  },
  teacherAttendance: {
    table: 'teacher_attendance',
    read: (r) => ({
      id: r.id, name: r.teacher_name || '', date: dispDate(r.date), in: r.time_in || '', out: r.time_out || '', status: r.status || 'Hadir', academicYear: r.academic_year || '',
    }),
    write: (v, lk) => {
      const date = isoDate(v.date) || todayIso();
      return {
        teacher_name: v.name || '', teacher_id: lk.teacherByName[v.name]?.id ?? null,
        date, academic_year: yearForDate(date, lk), time_in: v.in || null, time_out: v.out || null, status: v.status || 'Hadir',
      };
    },
  },
  grades: {
    table: 'grades',
    read: (r, lk) => ({
      id: r.id, name: r.student_name || '', nis: r.nis || '', class: lk.classById[r.class_id]?.name || '',
      subject: r.subject || '', daily: r.daily ?? '', mid: r.mid ?? '', final: r.final ?? '', total: r.total ?? '', predikat: r.predikat || '',
      academicYear: r.academic_year || '',
    }),
    write: (v, lk) => ({
      student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
      class_id: needClass(v, lk), subject: v.subject || '', daily: toNum(v.daily), mid: toNum(v.mid),
      final: toNum(v.final), total: toNum(v.total), predikat: v.predikat || null,
      academic_year: v.academicYear || activeYearText(lk),
    }),
  },
  reportCards: {
    table: 'report_cards',
    read: (r, lk) => ({
      id: r.id, name: r.student_name || '', nis: r.nis || '', class: lk.classById[r.class_id]?.name || '',
      average: r.average ?? '', rank: r.rank_no ?? '', attendance: r.attendance || '', status: r.status || 'Belum Terbit',
      academicYear: r.academic_year || '',
    }),
    write: (v, lk) => ({
      student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
      class_id: needClass(v, lk), average: toNum(v.average), rank_no: toInt(v.rank),
      attendance: v.attendance || null, status: v.status || 'Belum Terbit',
      academic_year: v.academicYear || activeYearText(lk),
    }),
  },
  announcements: {
    table: 'announcements',
    read: (r) => ({ id: r.id, title: r.title || '', date: dispDate(r.date), category: r.category || '', excerpt: r.excerpt || '' }),
    write: (v) => ({ title: v.title || '', date: isoDate(v.date), category: v.category || null, excerpt: v.excerpt || null }),
  },
  news: {
    table: 'news',
    read: (r) => ({ id: r.id, title: r.title || '', date: dispDate(r.date), category: r.category || '', views: r.views ?? 0, excerpt: r.excerpt || '' }),
    write: (v) => ({ title: v.title || '', date: isoDate(v.date), category: v.category || null, views: toInt(v.views) ?? 0, excerpt: v.excerpt || null }),
  },
  activities: {
    table: 'activities',
    read: (r) => ({ id: r.id, title: r.title || '', date: dispDate(r.date), place: r.place || '', category: r.category || '' }),
    write: (v) => ({ title: v.title || '', date: isoDate(v.date), place: v.place || null, category: v.category || null }),
  },
  notifications: {
    table: 'notifications',
    read: (r) => ({ id: r.id, title: r.title || '', message: r.message || '', time: r.time_label || '', target: r.target || '', read: Boolean(r.read) }),
    write: (v) => ({ title: v.title || '', message: v.message || null, time_label: v.time || null, target: v.target || null, read: Boolean(v.read) }),
  },
  parentInfo: {
    table: 'parent_info',
    read: (r) => ({ id: r.id, title: r.title || '', date: dispDate(r.date), category: r.category || '', excerpt: r.excerpt || '' }),
    write: (v) => ({ title: v.title || '', date: isoDate(v.date), category: v.category || null, excerpt: v.excerpt || null }),
  },
};

export async function loadRows(key) {
  if (key === 'parents') {
    const lk = await getLookups();
    return lk.students.map((s) => ({
      id: s.id, name: s.parent_name || '-', student: s.name || '',
      phone: s.parent_phone || '-', address: s.address || '-',
    }));
  }
  if (key === 'classes') {
    const lk = await getLookups();
    const { data, error } = await supabase.from('classes').select('*').order('name');
    if (error) throw error;
    return (data || []).map((r) => COLLECTIONS.classes.read(r, lk));
  }
  if (key === 'homeroomAssignments') {
    const lk = await getLookups();
    return lk.classes.map((c) => ({
      id: c.id, class: c.name || '', teacher: lk.teacherById[c.homeroom_teacher_id]?.name || '-',
      room: c.room || '', students: lk.students.filter((s) => s.class_id === c.id).length,
    }));
  }
  if (key === 'users') {
    const { data, error } = await supabase.from('profiles').select('*').order('username');
    if (error) throw error;
    return (data || []).map((r) => ({
      id: r.id, name: r.full_name || '', username: r.username || '', role: ROLE_LABEL[r.role] || r.role || '',
      email: `${r.username || ''}@wali.tkkober-yaspimiyah.sch.id`, status: r.is_active ? 'Aktif' : 'Nonaktif',
      lastLogin: dispDateTime(r.last_login),
    }));
  }
  if (key === 'roles') {
    const [{ data: rows, error }, { data: profiles }] = await Promise.all([
      supabase.from('roles').select('*').order('code'),
      supabase.from('profiles').select('role'),
    ]);
    if (error) throw error;
    const countByRole = {};
    (profiles || []).forEach((p) => { countByRole[p.role] = (countByRole[p.role] || 0) + 1; });
    return (rows || []).map((r) => ({
      id: r.code, name: r.name || '', description: r.description || '', permissions: r.permissions || '',
      users: countByRole[ROLE_CODE[r.code]] || 0,
    }));
  }
  const def = COLLECTIONS[key];
  if (!def) return [];
  const lk = await getLookups();
  const { data, error } = await supabase.from(def.table).select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return (data || []).map((r) => def.read(r, lk));
}

async function syncTeacherHomeroom(teacherId, values, lk) {
  await supabase.from('classes').update({ homeroom_teacher_id: null }).eq('homeroom_teacher_id', teacherId);
  const target = values.homeroom && values.homeroom !== '-' ? findClassByName(values.homeroom, lk) : null;
  if (target) {
    const { error } = await supabase.from('classes').update({ homeroom_teacher_id: teacherId }).eq('id', target.id);
    if (error) throw error;
  }
}

const cleanText = (v) => {
  const s = String(v ?? '').trim();
  return s === '' || s === '—' || s === '-' ? null : s;
};

// Simpan absensi siswa satu kelas untuk satu tanggal: buat atau perbarui rekap,
// lalu samakan daftar hadir per siswa agar tidak ada data ganda.
export async function saveStudentAttendance({ date, className, rows }) {
  await blockIfDevMode();
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const classId = findClassByName(className, lk)?.id;
  if (!classId) throw new Error(`Kelas "${className || '-'}" belum ada di Data Kelas.`);
  if (!rows || rows.length === 0) throw new Error('Belum ada siswa di kelas ini.');
  const count = (st) => rows.filter((r) => (r.status || 'Hadir') === st).length;
  const present = count('Hadir');
  const sick = count('Sakit');
  const excused = count('Izin');
  const absent = count('Alpa');
  const percent = Math.round((present / rows.length) * 10000) / 100;
  const academicYear = yearForDate(iso, lk);
  const summaryPayload = { date: iso, class_id: classId, academic_year: academicYear, present, sick, excused, absent, percent };
  const { data: sums, error: sumErr } = await supabase.from('student_attendance').select('id').eq('date', iso).eq('class_id', classId).limit(1);
  if (sumErr) throw sumErr;
  if (sums && sums.length) {
    const { error } = await supabase.from('student_attendance').update(summaryPayload).eq('id', sums[0].id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('student_attendance').insert(summaryPayload);
    if (error) throw error;
  }
  const { data: existing, error: exErr } = await supabase.from('student_attendance_detail')
    .select('id, student_id, student_name').eq('date', iso).eq('class_id', classId);
  if (exErr) throw exErr;
  const list = existing || [];
  const kept = new Set();
  const toInsert = [];
  for (const r of rows) {
    const student = lk.studentByName[r.name];
    const payload = {
      student_id: student?.id ?? null, student_name: r.name || '', nis: r.nis || null,
      date: iso, class_id: classId, academic_year: academicYear, status: r.status || 'Hadir', note: cleanText(r.note),
    };
    const found = (student && list.find((x) => x.student_id === student.id)) || list.find((x) => x.student_name === r.name);
    if (found) {
      const { error } = await supabase.from('student_attendance_detail').update(payload).eq('id', found.id);
      if (error) throw error;
      kept.add(found.id);
    } else {
      toInsert.push(payload);
    }
  }
  const toDelete = list.filter((x) => !kept.has(x.id)).map((x) => x.id);
  if (toDelete.length) {
    const { error } = await supabase.from('student_attendance_detail').delete().in('id', toDelete);
    if (error) throw error;
  }
  if (toInsert.length) {
    const { error } = await supabase.from('student_attendance_detail').insert(toInsert);
    if (error) throw error;
  }
}

// Simpan absensi guru untuk satu tanggal: buat atau perbarui per guru,
// sehingga absensi tanggal yang sama tidak tersimpan dua kali.
export async function saveTeacherAttendance({ date, rows }) {
  await blockIfDevMode();
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  if (!rows || rows.length === 0) throw new Error('Belum ada data guru.');
  const { data: existing, error: exErr } = await supabase.from('teacher_attendance')
    .select('id, teacher_id, teacher_name').eq('date', iso);
  if (exErr) throw exErr;
  const list = existing || [];
  const kept = new Set();
  const toInsert = [];
  for (const r of rows) {
    const teacher = lk.teacherByName[r.name];
    const payload = {
      teacher_id: teacher?.id ?? null, teacher_name: r.name || '', date: iso, academic_year: yearForDate(iso, lk),
      time_in: cleanText(r.in), time_out: cleanText(r.out), status: r.status || 'Hadir',
    };
    const found = (teacher && list.find((x) => x.teacher_id === teacher.id)) || list.find((x) => x.teacher_name === r.name);
    if (found) {
      const { error } = await supabase.from('teacher_attendance').update(payload).eq('id', found.id);
      if (error) throw error;
      kept.add(found.id);
    } else {
      toInsert.push(payload);
    }
  }
  const toDelete = list.filter((x) => !kept.has(x.id)).map((x) => x.id);
  if (toDelete.length) {
    const { error } = await supabase.from('teacher_attendance').delete().in('id', toDelete);
    if (error) throw error;
  }
  if (toInsert.length) {
    const { error } = await supabase.from('teacher_attendance').insert(toInsert);
    if (error) throw error;
  }
}

// Hitung ulang rekap satu kelas pada satu tanggal dari daftar hadir per siswa.
async function recalcStudentAttendanceSummary(date, classId, academicYear, lk) {
  const { data: details, error: dErr } = await supabase.from('student_attendance_detail')
    .select('student_id, student_name, status').eq('date', date).eq('class_id', classId);
  if (dErr) throw dErr;
  const rows = details || [];
  // Siswa sekelas yang belum punya baris dihitung Alpa.
  const classStudents = (lk.students || []).filter((s) => s.class_id === classId);
  const recorded = new Set();
  rows.forEach((r) => {
    if (r.student_id) recorded.add(r.student_id);
    if (r.student_name) recorded.add(r.student_name);
  });
  const missing = classStudents.filter((s) => !recorded.has(s.id) && !recorded.has(s.name)).length;
  const count = (st) => rows.filter((r) => (r.status || 'Hadir') === st).length;
  const present = count('Hadir'), sick = count('Sakit'), excused = count('Izin'), absent = count('Alpa') + missing;
  const total = Math.max(classStudents.length, rows.length);
  const percent = total ? Math.round((present / total) * 10000) / 100 : 0;
  const summaryPayload = {
    date, class_id: classId,
    academic_year: academicYear || yearForDate(String(date).slice(0, 10), lk),
    present, sick, excused, absent, percent,
  };
  const { data: sums, error: sumErr } = await supabase.from('student_attendance')
    .select('id').eq('date', date).eq('class_id', classId).limit(1);
  if (sumErr) throw sumErr;
  if (sums && sums.length) {
    const { error } = await supabase.from('student_attendance').update(summaryPayload).eq('id', sums[0].id);
    if (error) throw error;
  } else {
    const { error } = await supabase.from('student_attendance').insert(summaryPayload);
    if (error) throw error;
  }
}

// Ubah satu baris absensi siswa (status dan keterangan), lalu hitung ulang rekap kelas.
// Jika `id` kosong, baris dibuat dari data siswa (untuk baris Alpa otomatis di riwayat).
export async function updateStudentAttendanceDetail({ id, date, className, studentId, name, nis, status, note }) {
  await blockIfDevMode();
  const lk = await getLookups();
  let targetDate;
  let targetClassId;
  let targetYear;
  let targetId = id || null;

  if (targetId) {
    const { data: row, error: getErr } = await supabase.from('student_attendance_detail')
      .select('id, date, class_id, academic_year').eq('id', targetId).single();
    if (getErr) throw getErr;
    targetDate = row.date;
    targetClassId = row.class_id;
    targetYear = row.academic_year;
  } else {
    targetDate = isoDate(date) || todayIso();
    const classId = findClassByName(className, lk)?.id;
    if (!classId) throw new Error(`Kelas "${className || '-'}" belum ada di Data Kelas.`);
    targetClassId = classId;
    targetYear = yearForDate(targetDate, lk);
    const student = lk.studentById[studentId] || lk.studentByName[name];
    const { data: existing, error: exErr } = await supabase.from('student_attendance_detail')
      .select('id').eq('date', targetDate).eq('class_id', classId)
      .eq(student?.id ? 'student_id' : 'student_name', student?.id || name).limit(1);
    if (exErr) throw exErr;
    if (existing && existing.length) {
      targetId = existing[0].id;
    } else {
      const { error: insErr } = await supabase.from('student_attendance_detail').insert({
        student_id: student?.id ?? null, student_name: name || student?.name || '', nis: nis || student?.nis || null,
        date: targetDate, class_id: classId, academic_year: targetYear,
        status: status || 'Alpa', note: cleanText(note),
      });
      if (insErr) throw insErr;
      await recalcStudentAttendanceSummary(targetDate, classId, targetYear, lk);
      return;
    }
  }

  const { error: updErr } = await supabase.from('student_attendance_detail')
    .update({ status: status || 'Hadir', note: cleanText(note) }).eq('id', targetId);
  if (updErr) throw updErr;
  await recalcStudentAttendanceSummary(targetDate, targetClassId, targetYear, lk);
}

// Ubah satu baris absensi guru (status, jam masuk, jam pulang).
export async function updateTeacherAttendanceRow({ id, status, in: timeIn, out: timeOut }) {
  await blockIfDevMode();
  const { error } = await supabase.from('teacher_attendance')
    .update({ status: status || 'Hadir', time_in: cleanText(timeIn), time_out: cleanText(timeOut) }).eq('id', id);
  if (error) throw error;
}

// Hapus absensi siswa satu kelas pada satu tanggal agar tanggal itu kembali
// berstatus belum diabsen.
export async function deleteStudentAttendance({ date, className }) {
  await blockIfDevMode();
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const classId = findClassByName(className, lk)?.id;
  if (!classId) throw new Error(`Kelas "${className || '-'}" belum ada di Data Kelas.`);
  const detail = await supabase.from('student_attendance_detail').delete().eq('date', iso).eq('class_id', classId);
  if (detail.error) throw detail.error;
  const summary = await supabase.from('student_attendance').delete().eq('date', iso).eq('class_id', classId);
  if (summary.error) throw summary.error;
}

// Hapus absensi guru pada satu tanggal agar tanggal itu kembali belum diabsen.
export async function deleteTeacherAttendance({ date }) {
  await blockIfDevMode();
  const iso = isoDate(date) || todayIso();
  const { error } = await supabase.from('teacher_attendance').delete().eq('date', iso);
  if (error) throw error;
}

export async function saveRow(key, id, values) {
  await blockIfDevMode();
  if (key === 'users') {
    const payload = {
      full_name: values.name || '', username: values.username || '',
      role: ROLE_ENUM[values.role] || values.role || 'wali_kelas',
      is_active: values.status !== 'Nonaktif',
    };
    const { error } = await supabase.from('profiles').update(payload).eq('id', id);
    if (error) throw error;
    return;
  }
  if (key === 'homeroomAssignments') {
    const lk = await getLookups();
    const payload = {};
    if (values.room !== undefined) payload.room = values.room || null;
    if (values.teacher && values.teacher !== '-') {
      const t = lk.teacherByName[values.teacher];
      if (!t) throw new Error(`Guru "${values.teacher}" belum ada di Data Guru.`);
      payload.homeroom_teacher_id = t.id;
    } else {
      payload.homeroom_teacher_id = null;
    }
    const classId = id || findClassByName(values.class, lk)?.id;
    if (!classId) throw new Error(`Kelas "${values.class || '-'}" belum ada di Data Kelas.`);
    const { error } = await supabase.from('classes').update(payload).eq('id', classId);
    if (error) throw error;
    return;
  }
  if (key === 'roles') {
    const lk = await getLookups();
    void lk;
    const payload = {
      code: values.id || id, name: values.name || '', description: values.description || null,
      permissions: values.permissions || null,
    };
    const res = id
      ? await supabase.from('roles').update(payload).eq('code', id)
      : await supabase.from('roles').insert(payload);
    if (res.error) throw res.error;
    return;
  }
  const def = COLLECTIONS[key];
  if (!def) throw new Error('Jenis data tidak dikenal: ' + key);
  const lk = await getLookups();
  // Kelas siswa dibuat otomatis bila belum ada.
  if (key === 'students' && String(values.class || '').trim()) {
    await ensureClass(values.class, lk);
  }
  const payload = def.write(values, lk);
  if (key === 'academicYears') {
    if (id) {
      const { data: old, error: oldErr } = await supabase.from('academic_years').select('archived').eq('id', id).single();
      if (oldErr) throw oldErr;
      if (old?.archived) throw new Error('Tahun ajaran ini sudah permanen dan tidak bisa diubah.');
    }
    if (payload.status === 'Aktif') {
      // Hanya satu tahun ajaran yang boleh berstatus Aktif.
      const q = supabase.from('academic_years').update({ status: 'Selesai' }).eq('status', 'Aktif');
      const { error: offErr } = id ? await q.neq('id', id) : await q;
      if (offErr) throw offErr;
    }
  }
  if (!id && key === 'studentAttendance') {
    const { data, error } = await supabase.from('student_attendance').select('id')
      .eq('date', payload.date).eq('class_id', payload.class_id).limit(1);
    if (error) throw error;
    if (data && data.length) throw new Error(`Absensi kelas ${values.class || ''} tanggal ${dispDate(payload.date)} sudah ada. Tidak boleh ganda.`);
  }
  if (!id && key === 'teacherAttendance') {
    const { data, error } = await supabase.from('teacher_attendance').select('id')
      .eq('date', payload.date).eq('teacher_name', payload.teacher_name).limit(1);
    if (error) throw error;
    if (data && data.length) throw new Error(`Absensi ${payload.teacher_name} tanggal ${dispDate(payload.date)} sudah ada. Tidak boleh ganda.`);
  }
  let res;
  if (id) {
    res = await supabase.from(def.table).update(payload).eq('id', id).select().single();
  } else {
    res = await supabase.from(def.table).insert(payload).select().single();
  }
  if (res.error) throw res.error;
  if (key === 'teachers') await syncTeacherHomeroom(res.data.id, values, lk);
}

// Impor siswa dari Excel sekaligus. Baris yang gagal dilewati dan dilaporkan.
export async function importStudents(rows) {
  await blockIfDevMode();
  const lk = await getLookups();
  const existingNis = new Set((lk.students || []).map((s) => String(s.nis || '').trim()).filter(Boolean));
  const payload = [];
  const errors = [];
  for (const item of rows) {
    const { rowNo, data } = item;
    const nis = String(data.nis || '').trim();
    try {
      if (nis && existingNis.has(nis)) throw new Error(`NIS ${nis} sudah terdaftar.`);
      if (String(data.class || '').trim()) await ensureClass(data.class, lk);
      const w = COLLECTIONS.students.write(data, lk);
      if (String(data.gender || '').trim() && !w.gender) throw new Error('Jenis Kelamin harus Laki-laki atau Perempuan.');
      if (!['Aktif', 'Nonaktif', 'Lulus', 'Selesai'].includes(w.status)) {
        throw new Error('Status harus Aktif, Nonaktif, Lulus, atau Selesai.');
      }
      if (nis) existingNis.add(nis);
      payload.push(w);
    } catch (e) {
      errors.push(`Baris ${rowNo}: ${e.message || e}`);
    }
  }
  if (payload.length) {
    const { error } = await supabase.from('students').insert(payload);
    if (error) throw error;
  }
  return { saved: payload.length, errors };
}

export async function deleteRow(key, id) {
  await blockIfDevMode();
  if (key === 'users') {
    throw new Error('Akun tidak bisa dihapus dari dashboard. Ubah status menjadi Nonaktif.');
  }
  if (key === 'homeroomAssignments') {
    const { error } = await supabase.from('classes').update({ homeroom_teacher_id: null }).eq('id', id);
    if (error) throw error;
    return;
  }
  if (key === 'roles') {
    const { error } = await supabase.from('roles').delete().eq('code', id);
    if (error) throw error;
    return;
  }
  if (key === 'classes') {
    const lk = await getLookups();
    if (lk.students.some((s) => s.class_id === id)) {
      throw new Error('Kelas masih punya siswa. Pindahkan siswanya dulu sebelum menghapus kelas.');
    }
  }
  const def = COLLECTIONS[key];
  if (!def) throw new Error('Jenis data tidak dikenal: ' + key);
  if (key === 'academicYears') {
    const { data: old, error: oldErr } = await supabase.from('academic_years').select('archived, year, status, ganjil_start, ganjil_end, genap_start, genap_end, start_date, end_date').eq('id', id).single();
    if (oldErr) throw oldErr;
    if (old?.archived) throw new Error('Tahun ajaran ini sudah permanen dan tidak bisa dihapus.');
    const year = old.year;
    const start = old.ganjil_start || old.start_date;
    const endDate = old.genap_end || old.end_date;
    const isActive = old.status === 'Aktif';
    // Hapus absensi: cocok tahun ajaran, tanggal di rentang periode, dan
    // baris tanpa tahun ajaran yang menjadi milik tahun ajaran aktif.
    const deleteAttendance = async (table) => {
      const { error: eYear } = await supabase.from(table).delete().eq('academic_year', year);
      if (eYear) throw eYear;
      if (start && endDate) {
        const { error: eDate } = await supabase.from(table).delete().gte('date', start).lte('date', endDate);
        if (eDate) throw eDate;
      }
      if (isActive) {
        const { error: eNull } = await supabase.from(table).delete().is('academic_year', null);
        if (eNull) throw eNull;
      }
    };
    // Nilai dan rapor tidak punya tanggal, jadi dihapus lewat tahun ajaran.
    const deleteByYear = async (table) => {
      const { error: eYear } = await supabase.from(table).delete().eq('academic_year', year);
      if (eYear) throw eYear;
      if (isActive) {
        const { error: eNull } = await supabase.from(table).delete().is('academic_year', null);
        if (eNull) throw eNull;
      }
    };
    await deleteAttendance('student_attendance_detail');
    await deleteAttendance('student_attendance');
    await deleteAttendance('teacher_attendance');
    await deleteByYear('grades');
    await deleteByYear('report_cards');
  }
  const { error } = await supabase.from(def.table).delete().eq('id', id);
  if (error) throw error;
}

// Permanenkan tahun ajaran: simpan salinan lengkap absensi, nilai, dan rapor ke
// tabel arsip, lalu kunci tahun ajaran (status Selesai + archived).
export async function archiveAcademicYear(yearId) {
  await blockIfDevMode();
  const lk = await getLookups();
  const yearRow = (lk.years || []).find((y) => y.id === yearId);
  if (!yearRow) throw new Error('Tahun ajaran tidak ditemukan.');
  if (yearRow.archived) throw new Error('Tahun ajaran ini sudah permanen.');
  const endDate = yearRow.genap_end || yearRow.end_date;
  const now = new Date();
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (endDate && today <= endDate) throw new Error('Tahun ajaran belum berakhir. Fitur Patenkan aktif setelah tanggal selesai semester Genap.');
  const year = yearRow.year;
  const start = yearRow.ganjil_start || yearRow.start_date;
  const end = yearRow.genap_end || yearRow.end_date;
  const grab = async (table, byYear, byDate) => {
    let q = supabase.from(table).select('*');
    if (byDate && start && end) q = q.or(`${byYear}.eq."${year}",and(date.gte.${start},date.lte.${end})`);
    else if (yearRow.status === 'Aktif') q = q.or(`${byYear}.eq."${year}",${byYear}.is.null`);
    else q = q.eq(byYear, year);
    const { data, error } = await q;
    if (error) throw error;
    return data || [];
  };
  const [studentAttendance, studentAttendanceDetail, teacherAttendance, grades, reportCards] = await Promise.all([
    grab('student_attendance', 'academic_year', true),
    grab('student_attendance_detail', 'academic_year', true),
    grab('teacher_attendance', 'academic_year', true),
    grab('grades', 'academic_year', false),
    grab('report_cards', 'academic_year', false),
  ]);
  const archivedAt = new Date().toISOString();
  const snapshot = {
    year, archivedAt, start, end,
    ganjil: { start: yearRow.ganjil_start, end: yearRow.ganjil_end },
    genap: { start: yearRow.genap_start, end: yearRow.genap_end },
    studentAttendance, studentAttendanceDetail, teacherAttendance, grades, reportCards,
  };
  const { error: arcErr } = await supabase.from('academic_year_archives')
    .upsert({ academic_year: year, archived_at: archivedAt, snapshot }, { onConflict: 'academic_year' });
  if (arcErr) {
    throw new Error(/academic_year_archives|schema cache/i.test(arcErr.message || '')
      ? 'Tabel arsip belum ada. Jalankan file database/08_semester_arsip.sql di Supabase SQL Editor.'
      : arcErr.message);
  }
  const { error: updErr } = await supabase.from('academic_years')
    .update({ status: 'Selesai', archived: true, archived_at: archivedAt }).eq('id', yearId);
  if (updErr) throw updErr;
  return {
    year,
    studentAttendance: studentAttendance.length,
    teacherAttendance: teacherAttendance.length,
    grades: grades.length,
    reportCards: reportCards.length,
  };
}

// Tabel yang dikosongkan saat reset data. Akun login (profiles) dan role tidak ikut dihapus.
// Kelas ikut dikosongkan karena kelas dibuat otomatis saat siswa ditambahkan.
const RESET_TABLES = [
  'student_attendance_detail', 'student_attendance', 'teacher_attendance',
  'grades', 'report_cards', 'announcements', 'news', 'activities',
  'notifications', 'parent_info', 'academic_year_archives', 'academic_years',
  'students', 'teachers', 'classes',
];

export async function resetAllData() {
  await blockIfDevMode();
  for (const table of RESET_TABLES) {
    const keyColumn = table === 'app_settings' ? 'key' : 'id';
    const { error } = await supabase.from(table).delete().not(keyColumn, 'is', null);
    if (error) throw new Error(`Gagal mengosongkan ${table}: ${error.message}`);
  }
}

// Tabel data yang ikut dicadangkan dan dipulihkan lewat menu Backup.
// Urutan penting: tabel induk lebih dulu, tabel anak belakangan.
const BACKUP_TABLES = [
  'academic_years', 'academic_year_archives', 'teachers', 'classes', 'students',
  'student_attendance', 'student_attendance_detail', 'teacher_attendance',
  'grades', 'report_cards', 'announcements', 'news', 'activities',
  'notifications', 'parent_info',
];

// Kolom unik untuk upsert; selain ini memakai kolom id.
const BACKUP_CONFLICT = { academic_year_archives: 'academic_year' };

export async function exportBackupData() {
  const data = {};
  for (const table of BACKUP_TABLES) {
    const { data: rows, error } = await supabase.from(table).select('*');
    if (error) throw new Error(`Gagal membaca data ${table}: ${error.message}`);
    data['tk-' + table] = rows || [];
  }
  return data;
}

export async function restoreBackupData(data) {
  await blockIfDevMode();
  let restored = 0;
  for (const table of BACKUP_TABLES) {
    const rows = data['tk-' + table];
    if (!Array.isArray(rows) || rows.length === 0) continue;
    const conflict = BACKUP_CONFLICT[table] || 'id';
    const payload = table === 'academic_year_archives' ? rows.map(({ id, ...rest }) => rest) : rows;
    const { error } = await supabase.from(table).upsert(payload, { onConflict: conflict });
    if (error) throw new Error(`Gagal memulihkan data ${table}: ${error.message}`);
    restored += rows.length;
  }
  return restored;
}



// Scan absensi siswa: satu scan = satu siswa Hadir. Rekap kelas dihitung ulang.
export async function scanStudentAttendance({ code, date, deviceId }) {
  await blockIfDevMode();
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const student = (lk.students || []).find((s) => s.qr_token === code || s.id === code || s.nis === code);
  if (!student) throw new Error('Kode QR / NIS tidak dikenal.');
  const cls = lk.classById[student.class_id];
  if (!cls) throw new Error('Kelas siswa tidak ditemukan.');
  const { data: existing, error: exErr } = await supabase
    .from('student_attendance_detail').select('id').eq('date', iso).eq('class_id', cls.id).eq('student_id', student.id).maybeSingle();
  if (exErr) throw exErr;
  const duplicate = !!existing;
  if (!duplicate) {
    const payload = {
      student_id: student.id, student_name: student.name || '', nis: student.nis || null,
      date: iso, class_id: cls.id, academic_year: yearForDate(iso, lk),
      status: 'Hadir', note: null, source: 'scan', scan_time: new Date().toISOString(),
      device_id: deviceId || null,
    };
    const { error } = await supabase.from('student_attendance_detail').insert(payload);
    if (error) throw error;
  }
  // Rekap ulang dari detail. Siswa sekelas yang belum scan dihitung Alpa.
  const { data: details, error: dErr } = await supabase
    .from('student_attendance_detail').select('student_id, student_name, status').eq('date', iso).eq('class_id', cls.id);
  if (dErr) throw dErr;
  const rows = details || [];
  const classStudents = (lk.students || []).filter((s) => s.class_id === cls.id);
  const recorded = new Set();
  rows.forEach((r) => {
    if (r.student_id) recorded.add(r.student_id);
    if (r.student_name) recorded.add(r.student_name);
  });
  const missing = classStudents.filter((s) => !recorded.has(s.id) && !recorded.has(s.name)).length;
  const count = (st) => rows.filter((r) => (r.status || 'Hadir') === st).length;
  const present = count('Hadir'), sick = count('Sakit'), excused = count('Izin'), absent = count('Alpa') + missing;
  const total = Math.max(classStudents.length, rows.length);
  const percent = total ? Math.round((present / total) * 10000) / 100 : 0;
  const summaryPayload = { date: iso, class_id: cls.id, academic_year: yearForDate(iso, lk), present, sick, excused, absent, percent };
  const { data: sums } = await supabase.from('student_attendance').select('id').eq('date', iso).eq('class_id', cls.id).limit(1);
  if (sums && sums.length) {
    await supabase.from('student_attendance').update(summaryPayload).eq('id', sums[0].id);
  } else {
    await supabase.from('student_attendance').insert(summaryPayload);
  }
  await supabase.from('attendance_scans').insert({
    scan_target: 'siswa', scan_code: code, student_id: student.id, scanned_at: new Date().toISOString(),
    device_id: deviceId || null, result: duplicate ? 'duplikat' : 'berhasil',
    note: duplicate ? 'Sudah tercatat sebelumnya' : null,
  });
  return {
    ok: true, duplicate, name: student.name || '', className: cls.name,
    message: duplicate ? `Siswa tersebut sudah terabsen pada tanggal ${dispDate(iso)}.` : `${student.name} hadir.`,
  };
}

// Scan absensi guru: satu scan = satu guru Hadir.
export async function scanTeacherAttendance({ code, date, deviceId }) {
  await blockIfDevMode();
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const teacher = (lk.teachers || []).find((t) => t.qr_token === code || t.id === code || t.nik === code);
  if (!teacher) throw new Error('Kode QR / NIK tidak dikenal.');
  const { data: existing } = await supabase
    .from('teacher_attendance').select('id').eq('date', iso).eq('teacher_id', teacher.id).maybeSingle();
  const duplicate = !!existing;
  if (!duplicate) {
    const payload = {
      teacher_id: teacher.id, teacher_name: teacher.name || '', date: iso,
      academic_year: yearForDate(iso, lk), time_in: null, time_out: null, status: 'Hadir',
      source: 'scan', scan_time: new Date().toISOString(), device_id: deviceId || null,
    };
    const { error } = await supabase.from('teacher_attendance').insert(payload);
    if (error) throw error;
  }
  await supabase.from('attendance_scans').insert({
    scan_target: 'guru', scan_code: code, teacher_id: teacher.id, scanned_at: new Date().toISOString(),
    device_id: deviceId || null, result: duplicate ? 'duplikat' : 'berhasil',
    note: duplicate ? 'Sudah tercatat sebelumnya' : null,
  });
  return {
    ok: true, duplicate, name: teacher.name || '',
    message: duplicate ? `Guru tersebut sudah terabsen pada tanggal ${dispDate(iso)}.` : `${teacher.name} hadir.`,
  };
}
