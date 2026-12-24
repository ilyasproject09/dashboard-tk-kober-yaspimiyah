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

// Apakah tanggal (ISO atau DD-MM-YYYY) berada dalam rentang ISO [start, end].
export function dateInRange(date, start, end) {
  const iso = isoOf(date);
  return Boolean(iso && start && end && iso >= start && iso <= end);
}

// Rentang satu semester (ISO) dari data Tahun Ajaran. Tiap semester punya
// tanggal mulai dan selesai sendiri. Jika kolom semester belum ada (data lama),
// hitung dari tanggal mulai dan selesai tahun ajaran.
export function semesterRange(yearRow, semester) {
  if (!yearRow) return null;
  const gs = isoOf(yearRow.ganjilStart);
  const ge = isoOf(yearRow.ganjilEnd);
  const ns = isoOf(yearRow.genapStart);
  const ne = isoOf(yearRow.genapEnd);
  if (gs && ge && ns && ne) {
    const from = semester === 'Genap' ? ns : gs;
    const to = semester === 'Genap' ? ne : ge;
    return from <= to ? { start: from, end: to } : null;
  }
  const start = isoOf(yearRow.start);
  const end = isoOf(yearRow.end);
  if (!start || !end) return null;
  const startYear = Number(start.slice(0, 4));
  const startMonth = Number(start.slice(5, 7));
  const ganjilEnd = startMonth >= 7 ? `${startYear}-12-31` : `${startYear}-06-30`;
  const genapStart = startMonth >= 7 ? `${startYear + 1}-01-01` : `${startYear}-07-01`;
  let from = semester === 'Genap' ? genapStart : start;
  let to = semester === 'Genap' ? end : ganjilEnd;
  if (from < start) from = start;
  if (to > end) to = end;
  if (from > to) return null;
  return { start: from, end: to };
}

// Status akhir tahun ajaran berdasarkan tanggal selesai semester Genap.
// Peringatan tampil pada 3 hari terakhir (H-2, H-1, dan hari terakhir).
export function yearEndInfo(yearRow, today = todayIso()) {
  const end = isoOf(yearRow?.genapEnd) || isoOf(yearRow?.end);
  if (!end) return { ended: false, endingSoon: false, daysLeft: null, end: '' };
  const ms = new Date(end + 'T00:00:00').getTime() - new Date(today + 'T00:00:00').getTime();
  const daysLeft = Math.round(ms / 86400000);
  return {
    ended: daysLeft < 0,
    endingSoon: daysLeft >= 0 && daysLeft <= 2,
    daysLeft,
    end,
  };
}

// Rentang tahun ajaran aktif (Ganjil mulai s.d. Genap selesai) dalam format ISO.
export function activeYearRange(years = []) {
  const y = (years || []).find((r) => r.status === 'Aktif' && !r.archived);
  if (!y) return null;
  const start = isoOf(y.ganjilStart) || isoOf(y.start);
  const end = isoOf(y.genapEnd) || isoOf(y.end);
  return start && end ? { start, end } : null;
}

// Daftar tanggal sekolah (Senin-Sabtu) dalam beberapa hari terakhir yang belum
// punya data absensi siswa (per kelas) atau absensi guru. Jika range diberikan,
// hanya tanggal di dalam tahun ajaran aktif yang diperiksa.
export function missingAttendanceDates({ studentAttendance = [], teacherAttendance = [], classes = [], days = 7, range = undefined }) {
  if (range === null) return [];
  const base = new Date(todayIso() + 'T00:00:00');
  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    if (d.getDay() === 0) continue;
    const iso = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    if (range && (iso < range.start || iso > range.end)) continue;
    const missing = [];
    for (const cls of (classes || []).map((c) => c.name).filter(Boolean)) {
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
export function attendanceNotices({ studentAttendance = [], teacherAttendance = [], classes = [], range = undefined } = {}) {
  return missingAttendanceDates({ studentAttendance, teacherAttendance, classes, range }).map((it) => {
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
