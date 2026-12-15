import { useCallback, useEffect, useState } from 'react';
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
  const [classes, teachers, students] = await Promise.all([
    supabase.from('classes').select('id,name,room,homeroom_teacher_id'),
    supabase.from('teachers').select('id,name'),
    supabase.from('students').select('id,name,nis,class_id,gender'),
  ]);
  for (const r of [classes, teachers, students]) {
    if (r.error) throw r.error;
  }
  const kelas = classes.data || [];
  const guru = teachers.data || [];
  const siswa = students.data || [];
  return {
    classes: kelas,
    teachers: guru,
    students: siswa,
    classById: Object.fromEntries(kelas.map((c) => [c.id, c])),
    classByName: Object.fromEntries(kelas.map((c) => [c.name, c])),
    teacherById: Object.fromEntries(guru.map((t) => [t.id, t])),
    teacherByName: Object.fromEntries(guru.map((t) => [t.name, t])),
    studentById: Object.fromEntries(siswa.map((s) => [s.id, s])),
    studentByName: Object.fromEntries(siswa.map((s) => [s.name, s])),
  };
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
      birth: dispDate(r.birth_date), birthPlace: r.birth_place || '', religion: r.religion || '',
      prevSchool: r.prev_school || '', address: r.address || '', father: r.father || '', mother: r.mother || '',
      parent: r.parent_name || r.father || r.mother || '', parentPhone: r.parent_phone || '', phone: r.parent_phone || '',
      status: r.status || 'Aktif',
    }),
    write: (v, lk) => ({
      name: v.name || '', nis: v.nis || null, nisn: v.nisn || null,
      class_id: lk.classByName[v.class]?.id ?? null, gender: normGender(v.gender),
      birth_place: v.birthPlace || null, birth_date: isoDate(v.birth), religion: v.religion || null,
      prev_school: v.prevSchool || null, address: v.address || null, father: v.father || null, mother: v.mother || null,
      parent_name: v.parent || null, parent_phone: v.parentPhone || null, status: v.status || 'Aktif',
    }),
  },
  classes: {
    table: 'classes',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', level: r.level || '', homeroom: lk.teacherById[r.homeroom_teacher_id]?.name || '',
      room: r.room || '', capacity: r.capacity ?? '',
      male: lk.students.filter((s) => s.class_id === r.id && s.gender === 'L').length,
      female: lk.students.filter((s) => s.class_id === r.id && s.gender === 'P').length,
    }),
    write: (v, lk) => ({
      name: v.name || '', level: v.level || null, room: v.room || null,
      capacity: v.capacity === '' || v.capacity === null || v.capacity === undefined ? null : toInt(v.capacity),
      homeroom_teacher_id: lk.teacherByName[v.homeroom]?.id ?? null,
    }),
  },
  teachers: {
    table: 'teachers',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', nip: r.nip || '', subject: r.subject || '', phone: r.phone || '',
      status: r.status || 'Aktif',
      homeroom: lk.classes.filter((c) => c.homeroom_teacher_id === r.id).map((c) => c.name).join(', ') || '-',
    }),
    write: (v) => ({
      name: v.name || '', nip: v.nip || null, subject: v.subject || null, phone: v.phone || null, status: v.status || 'Aktif',
    }),
  },
  subjects: {
    table: 'subjects',
    read: (r, lk) => ({
      id: r.id, code: r.code || '', name: r.name || '',
      teacher: lk.teacherById[r.teacher_id]?.name || '', hours: r.hours ?? '', level: r.level || '',
    }),
    write: (v, lk) => ({
      code: v.code || '', name: v.name || '', teacher_id: lk.teacherByName[v.teacher]?.id ?? null,
      hours: toInt(v.hours), level: v.level || null,
    }),
  },
  parents: {
    table: 'parents',
    read: (r, lk) => ({
      id: r.id, name: r.name || '', relation: r.relation || '',
      student: lk.studentById[r.student_id]?.name || '', phone: r.phone || '', address: r.address || '',
    }),
    write: (v, lk) => ({
      name: v.name || '', relation: v.relation || null, student_id: lk.studentByName[v.student]?.id ?? null,
      phone: v.phone || null, address: v.address || null,
    }),
  },
  academicYears: {
    table: 'academic_years',
    read: (r) => ({ id: r.id, year: r.year || '', semester: r.semester || '', start: dispDate(r.start_date), end: dispDate(r.end_date), status: r.status || 'Aktif' }),
    write: (v) => ({ year: v.year || '', semester: v.semester || null, start_date: isoDate(v.start), end_date: isoDate(v.end), status: v.status || 'Aktif' }),
  },
  semesters: {
    table: 'semesters',
    read: (r) => ({ id: r.id, name: r.name || '', year: r.year || '', start: dispDate(r.start_date), end: dispDate(r.end_date), status: r.status || 'Aktif' }),
    write: (v) => ({ name: v.name || '', year: v.year || null, start_date: isoDate(v.start), end_date: isoDate(v.end), status: v.status || 'Aktif' }),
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
      absent: Number(r.absent) || 0, percent: Number(r.percent) || 0,
    }),
    write: (v, lk) => ({
      date: isoDate(v.date) || todayIso(), class_id: needClass(v, lk),
      present: toInt(v.present) ?? 0, sick: toInt(v.sick) ?? 0, excused: toInt(v.excused) ?? 0,
      absent: toInt(v.absent) ?? 0, percent: toNum0(v.percent),
    }),
  },
  studentAttendanceDetail: {
    table: 'student_attendance_detail',
    read: (r, lk) => ({
      id: r.id, date: dispDate(r.date), name: r.student_name || '', nis: r.nis || '',
      class: lk.classById[r.class_id]?.name || '', status: r.status || 'Hadir', note: r.note || '',
    }),
    write: (v, lk) => ({
      student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
      date: isoDate(v.date) || todayIso(), class_id: needClass(v, lk), status: v.status || 'Hadir', note: v.note || null,
    }),
  },
  teacherAttendance: {
    table: 'teacher_attendance',
    read: (r) => ({
      id: r.id, name: r.teacher_name || '', date: dispDate(r.date), in: r.time_in || '', out: r.time_out || '', status: r.status || 'Hadir',
    }),
    write: (v, lk) => ({
      teacher_name: v.name || '', teacher_id: lk.teacherByName[v.name]?.id ?? null,
      date: isoDate(v.date) || todayIso(), time_in: v.in || null, time_out: v.out || null, status: v.status || 'Hadir',
    }),
  },
  grades: {
    table: 'grades',
    read: (r, lk) => ({
      id: r.id, name: r.student_name || '', nis: r.nis || '', class: lk.classById[r.class_id]?.name || '',
      subject: r.subject || '', daily: r.daily ?? '', mid: r.mid ?? '', final: r.final ?? '', total: r.total ?? '', predikat: r.predikat || '',
    }),
    write: (v, lk) => ({
      student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
      class_id: needClass(v, lk), subject: v.subject || '', daily: toNum(v.daily), mid: toNum(v.mid),
      final: toNum(v.final), total: toNum(v.total), predikat: v.predikat || null,
    }),
  },
  reportCards: {
    table: 'report_cards',
    read: (r, lk) => ({
      id: r.id, name: r.student_name || '', nis: r.nis || '', class: lk.classById[r.class_id]?.name || '',
      average: r.average ?? '', rank: r.rank_no ?? '', attendance: r.attendance || '', status: r.status || 'Belum Terbit',
    }),
    write: (v, lk) => ({
      student_name: v.name || '', nis: v.nis || null, student_id: lk.studentByName[v.name]?.id ?? null,
      class_id: needClass(v, lk), average: toNum(v.average), rank_no: toInt(v.rank),
      attendance: v.attendance || null, status: v.status || 'Belum Terbit',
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

async function loadRows(key) {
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

async function saveRow(key, id, values) {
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
  let res;
  if (id) {
    res = await supabase.from(def.table).update(payload).eq('id', id).select().single();
  } else {
    res = await supabase.from(def.table).insert(payload).select().single();
  }
  if (res.error) throw res.error;
  if (key === 'teachers') await syncTeacherHomeroom(res.data.id, values, lk);
}

async function deleteRow(key, id) {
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
  const { error } = await supabase.from(def.table).delete().eq('id', id);
  if (error) throw error;
}

export function useCollection(key, seed) {
  void seed;
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    if (!supabase) { setLoading(false); return; }
    try {
      setError('');
      const data = await loadRows(key);
      setRows(data);
    } catch (e) {
      console.error('Gagal memuat ' + key, e);
      setError(e.message || 'Gagal memuat data.');
    } finally {
      setLoading(false);
    }
  }, [key]);

  useEffect(() => { refresh(); }, [refresh]);

  const add = async (row) => {
    try { await saveRow(key, null, row); await refresh(); return true; }
    catch (e) { window.alert('Gagal menyimpan: ' + (e.message || e)); return false; }
  };
  const update = async (id, patch) => {
    try { await saveRow(key, id, patch); await refresh(); return true; }
    catch (e) { window.alert('Gagal menyimpan perubahan: ' + (e.message || e)); return false; }
  };
  const remove = async (id) => {
    try { await deleteRow(key, id); await refresh(); return true; }
    catch (e) { window.alert('Gagal menghapus: ' + (e.message || e)); return false; }
  };

  return { rows, setRows, add, update, remove, reset: refresh, loading, error };
}

export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function rowsToCsv(rows, columns) {
  const esc = (v) => {
    const s = v === undefined || v === null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  const head = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(r[c.key])).join(',')).join('\n');
  return '\uFEFF' + head + '\n' + body;
}
