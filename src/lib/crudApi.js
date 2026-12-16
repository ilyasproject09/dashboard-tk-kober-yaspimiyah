import { supabase } from './supabase';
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

async function getLookups() {
  const [classes, teachers, students, years] = await Promise.all([
    supabase.from('classes').select('id,name,room,homeroom_teacher_id'),
    supabase.from('teachers').select('id,name,nik,phone,password'),
    supabase.from('students').select('id,name,nis,class_id,gender,parent_name,parent_phone,address'),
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
  const id = lk.classByName[v.class]?.id;
  if (!id) throw new Error(`Kelas "${v.class || '-'}" belum ada di Data Kelas.`);
  return id;
}

const COLLECTIONS = {
  students: {
    table: 'students',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', nis: r.nis || '', nisn: r.nisn || '',
      class: lk.classById[r.class_id]?.name || '', gender: r.gender || '',
      birth: dispDate(r.birth_date), birthPlace: r.birth_place || '',
      address: r.address || '',
      parent: r.parent_name || '', parentPhone: r.parent_phone || '', phone: r.parent_phone || '',
      status: r.status || 'Aktif',
    }),
    write: (v, lk) => {
      const parentName = String(v.parent || '').trim();
      const parentPhone = String(v.parentPhone || v.phone || '').trim();
      const address = String(v.address || '').trim();
      if (!parentName) throw new Error('Nama orang tua / wali tidak boleh kosong.');
      if (!parentPhone) throw new Error('No. telepon wali tidak boleh kosong.');
      if (!address) throw new Error('Alamat tidak boleh kosong.');
      return {
      name: v.name || '', nis: v.nis || null, nisn: v.nisn || null,
      class_id: needClass(v, lk), gender: normGender(v.gender),
      birth_place: v.birthPlace || null, birth_date: isoDate(v.birth),
      address, parent_name: parentName, parent_phone: parentPhone, status: v.status || 'Aktif',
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
      const namaKelas = String(v.name || '').trim();
      if (!['TK', 'Kober'].includes(namaKelas)) {
        throw new Error('Nama kelas hanya boleh TK atau Kober.');
      }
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
      status: r.status || 'Aktif',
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
  parents: {
    table: 'parents',
    read: (r, lk) => ({
      id: r.id, name: r.name || '',
      student: lk.studentById[r.student_id]?.name || '', phone: r.phone || '', address: r.address || '',
    }),
    write: (v, lk) => ({
      name: v.name || '', student_id: lk.studentByName[v.student]?.id ?? null,
      phone: v.phone || null, address: v.address || null,
    }),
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
  schedule: {
    table: 'schedule',
    read: (r, lk) => ({
      id: r.id, day: r.day || '', time: r.time_slot || '', subject: r.subject || '',
      teacher: lk.teacherById[r.teacher_id]?.name || '', class: lk.classById[r.class_id]?.name || '', room: r.room || '',
    }),
    write: (v, lk) => ({
      day: v.day || '', time_slot: v.time || '', subject: v.subject || null,
      teacher_id: lk.teacherByName[v.teacher]?.id ?? null, class_id: needClass(v, lk), room: v.room || null,
    }),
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
  calendarEvents: {
    table: 'calendar_events',
    read: (r) => ({ id: r.id, date: dispDate(r.date), title: r.title || '', category: r.category || '' }),
    write: (v) => ({ date: isoDate(v.date), title: v.title || '', category: v.category || null }),
  },
  teachingAssignments: {
    table: 'teaching_assignments',
    read: (r, lk) => ({
      id: r.id, subject: r.subject || '', teacher: lk.teacherById[r.teacher_id]?.name || '',
      class: lk.classById[r.class_id]?.name || '', day: r.day || '', time: r.time_slot || '',
    }),
    write: (v, lk) => ({
      subject: v.subject || '', teacher_id: lk.teacherByName[v.teacher]?.id ?? null,
      class_id: needClass(v, lk), day: v.day || null, time_slot: v.time || null,
    }),
  },
  ppdbApplicants: {
    table: 'ppdb_applicants',
    read: (r) => ({ id: r.id, ticket: r.ticket || '', name: r.name || '', origin: r.origin || '', parent: r.parent || '', phone: r.phone || '', status: r.status || 'Terdaftar' }),
    write: (v) => ({ ticket: v.ticket || '', name: v.name || '', origin: v.origin || null, parent: v.parent || null, phone: v.phone || null, status: v.status || 'Terdaftar' }),
  },
  alumni: {
    table: 'alumni',
    read: (r) => ({ id: r.id, nis: r.nis || '', name: r.name || '', graduated: r.graduated || '', next: r.next_school || '', status: r.status || 'Lulus' }),
    write: (v) => ({ nis: v.nis || null, name: v.name || '', graduated: v.graduated || null, next_school: v.next || null, status: v.status || 'Lulus' }),
  },
  sppBills: {
    table: 'spp_bills',
    read: (r, lk) => ({
      id: r.id, invoice: r.invoice || '', student: r.student_name || '', class: lk.classById[r.class_id]?.name || '',
      month: r.month || '', amount: fmtRp(r.amount), due: dispDate(r.due_date), status: r.status || 'Belum Lunas',
    }),
    write: (v, lk) => ({
      invoice: v.invoice || '', student_name: v.student || '', student_id: lk.studentByName[v.student]?.id ?? null,
      class_id: lk.classByName[v.class]?.id ?? null, month: v.month || null, amount: toNum0(v.amount),
      due_date: isoDate(v.due), status: v.status || 'Belum Lunas',
    }),
  },
  paymentHistory: {
    table: 'payment_history',
    read: (r) => ({
      id: r.id, date: dispDate(r.date), student: r.student_name || '', method: r.method || '',
      amount: fmtRp(r.amount), reference: r.reference || '', status: r.status || 'Berhasil',
    }),
    write: (v, lk) => ({
      date: isoDate(v.date) || todayIso(), student_name: v.student || '', student_id: lk.studentByName[v.student]?.id ?? null,
      method: v.method || null, amount: toNum0(v.amount), reference: v.reference || null, status: v.status || 'Berhasil',
    }),
  },
  letters: {
    table: 'letters',
    read: (r) => ({ id: r.id, number: r.number || '', title: r.title || '', type: r.type || '', date: dispDate(r.date), signer: r.signer || '', status: r.status || 'Proses' }),
    write: (v) => ({ number: v.number || '', title: v.title || '', type: v.type || null, date: isoDate(v.date), signer: v.signer || null, status: v.status || 'Proses' }),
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
  const target = values.homeroom && values.homeroom !== '-' ? lk.classByName[values.homeroom] : null;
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
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const classId = lk.classByName[className]?.id;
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

// Hapus absensi siswa satu kelas pada satu tanggal agar tanggal itu kembali
// berstatus belum diabsen.
export async function deleteStudentAttendance({ date, className }) {
  const lk = await getLookups();
  const iso = isoDate(date) || todayIso();
  const classId = lk.classByName[className]?.id;
  if (!classId) throw new Error(`Kelas "${className || '-'}" belum ada di Data Kelas.`);
  const detail = await supabase.from('student_attendance_detail').delete().eq('date', iso).eq('class_id', classId);
  if (detail.error) throw detail.error;
  const summary = await supabase.from('student_attendance').delete().eq('date', iso).eq('class_id', classId);
  if (summary.error) throw summary.error;
}

// Hapus absensi guru pada satu tanggal agar tanggal itu kembali belum diabsen.
export async function deleteTeacherAttendance({ date }) {
  const iso = isoDate(date) || todayIso();
  const { error } = await supabase.from('teacher_attendance').delete().eq('date', iso);
  if (error) throw error;
}

export async function saveRow(key, id, values) {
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
    const classId = id || lk.classByName[values.class]?.id;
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

export async function deleteRow(key, id) {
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
    // Hapus absensi (lewat tahun ajaran atau rentang tanggal) dan nilai/rapor (lewat tahun ajaran).
    const deleteAttendance = async (table) => {
      let q = supabase.from(table).delete();
      if (start && endDate) q = q.or(`academic_year.eq."${year}",and(date.gte.${start},date.lte.${endDate})`);
      else if (isActive) q = q.or(`academic_year.eq."${year}",academic_year.is.null`);
      else q = q.eq('academic_year', year);
      const { error } = await q;
      if (error) throw error;
    };
    const deleteByYear = async (table) => {
      let q = supabase.from(table).delete();
      if (isActive) q = q.or(`academic_year.eq."${year}",academic_year.is.null`);
      else q = q.eq('academic_year', year);
      const { error } = await q;
      if (error) throw error;
    };
    await deleteAttendance('student_attendance');
    await deleteAttendance('student_attendance_detail');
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


