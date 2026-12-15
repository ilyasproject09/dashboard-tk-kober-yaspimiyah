const pad = (n) => String(n).padStart(2, '0');

// Ubah tanggal DD-MM-YYYY atau YYYY-MM-DD menjadi YYYY-MM-DD.
export function isoOf(v) {
  if (!v) return '';
  const s = String(v);
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10);
  const m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return '';
}

export function dispOf(iso) {
  const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]}-${m[2]}-${m[1]}` : String(iso || '');
}

export function todayIso() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Daftar tanggal sekolah (Senin-Sabtu) dalam beberapa hari terakhir yang belum
// punya data absensi siswa (per kelas) atau absensi guru.
export function missingAttendanceDates({ studentAttendance = [], teacherAttendance = [], days = 7 }) {
  const base = new Date(todayIso() + 'T00:00:00');
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    if (d.getDay() === 0) continue;
    const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    const missing = [];
    for (const cls of ['TK', 'Kober']) {
      if (!studentAttendance.some((r) => isoOf(r.date) === iso && r.class === cls)) {
        missing.push({ kind: 'student', class: cls, label: 'Absensi ' + cls });
      }
    }
    if (!teacherAttendance.some((r) => isoOf(r.date) === iso)) {
      missing.push({ kind: 'teacher', label: 'Absensi Guru' });
    }
    if (missing.length) result.push({ date: iso, label: dispOf(iso), missing });
  }
  return result;
}

// Ubah tanggal yang belum diabsen menjadi item notifikasi yang sama untuk
// halaman Notifikasi dan halaman ringkasan (Dashboard).
export function attendanceNotices({ studentAttendance = [], teacherAttendance = [] } = {}) {
  return missingAttendanceDates({ studentAttendance, teacherAttendance }).map((it) => {
    const kinds = [...new Set(it.missing.map((m) => m.kind))];
    const to = kinds.length === 1 && kinds[0] === 'teacher'
      ? '/akademik/absensi-guru'
      : kinds.length === 1 && kinds[0] === 'student'
        ? '/akademik/absensi-siswa'
        : '/komunikasi/notifikasi';
    return {
      id: 'absensi-' + it.date,
      date: it.date,
      time: it.label,
      title: 'Absensi belum diisi',
      message: `${it.label}: ${it.missing.map((m) => m.label).join(', ')} belum diabsen.`,
      to,
      missing: it.missing,
    };
  });
}
