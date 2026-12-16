import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadText, rowsToCsv, useCollection } from '../lib/crud';
import {
  grades as seedGrades, paymentHistory as seedPayments, studentAttendance as seedAttendance,
  studentAttendanceDetail as seedAttendanceDetail,
  students as seedStudents, teacherAttendance as seedTeacherAttendance, teachers as seedTeachers,
} from '../data/dummy';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';
import { downloadStudentAttendancePdf } from '../lib/studentPdf';
import { downloadTeacherAttendancePdf } from '../lib/teacherPdf';
import { isoOf, todayIso } from '../lib/attendance';

export default function Laporan() {
  const { rows: students, loadingStudents, savingStudents } = useCollection('students', seedStudents);
  const { rows: teachers, loadingTeachers, savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: attendance, loadingAttendance, savingStudentAttendance } = useCollection('studentAttendance', seedAttendance);
  const { rows: attendanceDetail, loading: loadingAttendanceDetail } = useCollection('studentAttendanceDetail', seedAttendanceDetail);
  const { rows: teacherAttendance, loadingTeacherAttendance, savingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: grades, loadingGrades, savingGrades } = useCollection('grades', seedGrades);
  const { rows: payments, loadingPayments, savingPaymentHistory } = useCollection('paymentHistory', seedPayments);

  const loadingAny = loadingStudents || loadingTeachers || loadingAttendance || loadingAttendanceDetail || loadingTeacherAttendance || loadingGrades || loadingPayments;
  const [active, setActive] = useState(0);

  const reports = useMemo(() => [
    {
      name: 'Unduh Riwayat Absensi Siswa', desc: 'Riwayat absensi siswa 30 hari terakhir dalam bentuk PDF', filename: 'riwayat-absensi-siswa-30-hari.pdf', pdf: 'student',
      columns: [
        { key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas' }, { key: 'name', label: 'Nama Siswa' },
        { key: 'nis', label: 'NIS' }, { key: 'status', label: 'Kehadiran' }, { key: 'note', label: 'Keterangan' },
      ],
      rows: (() => {
        const today = todayIso();
        const d = new Date(today + 'T00:00:00');
        const sd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29);
        const start = `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(sd.getDate()).padStart(2, '0')}`;
        return attendanceDetail
          .filter((r) => { const iso = isoOf(r.date); return iso && iso >= start && iso <= today; })
          .sort((a, b) => isoOf(b.date).localeCompare(isoOf(a.date)) || String(a.class).localeCompare(String(b.class)) || String(a.name).localeCompare(String(b.name)));
      })(),
      details: attendanceDetail, summary: attendance,
    },
    {
      name: 'Laporan Guru', desc: 'Daftar guru, NIK, dan wali kelas', filename: 'laporan-guru.csv',
      columns: [{ key: 'name', label: 'Nama Guru' }, { key: 'nik', label: 'NIK' }, { key: 'homeroom', label: 'Wali Kelas' }, { key: 'phone', label: 'No. Telepon' }, { key: 'password', label: 'Password' }],
      rows: teachers,
    },
    {
      name: 'Laporan Absensi Siswa', desc: 'Rekap kehadiran siswa', filename: 'laporan-absensi-siswa.csv',
      columns: [{ key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas' }, { key: 'present', label: 'Hadir' }, { key: 'sick', label: 'Sakit' }, { key: 'excused', label: 'Izin' }, { key: 'absent', label: 'Alpa' }, { key: 'percent', label: 'Kehadiran %' }],
      rows: attendance,
    },
    {
      name: 'Unduh Riwayat Absensi Guru', desc: 'Riwayat absensi guru 30 hari terakhir dalam bentuk PDF', filename: 'riwayat-absensi-guru-30-hari.pdf', pdf: 'teacher',
      columns: [{ key: 'date', label: 'Tanggal' }, { key: 'name', label: 'Nama Guru' }, { key: 'in', label: 'Masuk' }, { key: 'out', label: 'Pulang' }, { key: 'status', label: 'Status' }],
      rows: (() => {
        const today = todayIso();
        const d = new Date(today + 'T00:00:00');
        const sd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29);
        const start = `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(sd.getDate()).padStart(2, '0')}`;
        return teacherAttendance
          .filter((r) => { const iso = isoOf(r.date); return iso && iso >= start && iso <= today; })
          .sort((a, b) => isoOf(b.date).localeCompare(isoOf(a.date)) || String(a.name).localeCompare(String(b.name)));
      })(),
    },
    {
      name: 'Laporan Nilai', desc: 'Nilai siswa per pelajaran', filename: 'laporan-nilai.csv',
      columns: [{ key: 'name', label: 'Nama' }, { key: 'class', label: 'Kelas' }, { key: 'subject', label: 'Mata Pelajaran' }, { key: 'daily', label: 'Harian' }, { key: 'mid', label: 'UTS' }, { key: 'final', label: 'UAS' }, { key: 'total', label: 'Nilai Akhir' }, { key: 'predikat', label: 'Predikat' }],
      rows: grades,
    },
    {
      name: 'Laporan Keuangan', desc: 'Riwayat pembayaran SPP', filename: 'laporan-keuangan.csv',
      columns: [{ key: 'date', label: 'Tanggal' }, { key: 'student', label: 'Siswa' }, { key: 'method', label: 'Metode' }, { key: 'amount', label: 'Jumlah' }, { key: 'reference', label: 'Referensi' }, { key: 'status', label: 'Status' }],
      rows: payments,
    },
    {
      name: 'Laporan Kelas', desc: 'Ringkasan wali kelas dari data siswa', filename: 'laporan-kelas.csv',
      columns: [{ key: 'name', label: 'Kelas' }, { key: 'total', label: 'Jumlah Siswa' }, { key: 'male', label: 'Laki-laki' }, { key: 'female', label: 'Perempuan' }],
      rows: ['TK', 'Kober'].map((c) => ({
        name: c,
        total: students.filter((s) => s.class === c).length,
        male: students.filter((s) => s.class === c && s.gender === 'L').length,
        female: students.filter((s) => s.class === c && s.gender === 'P').length,
      })),
    },
    {
      name: 'Laporan Akademik', desc: 'Gabungan nilai dan kehadiran', filename: 'laporan-akademik.csv',
      columns: [{ key: 'name', label: 'Nama' }, { key: 'class', label: 'Kelas' }, { key: 'subject', label: 'Mata Pelajaran' }, { key: 'total', label: 'Nilai Akhir' }, { key: 'predikat', label: 'Predikat' }],
      rows: grades,
    },
  ], [students, teachers, attendance, attendanceDetail, teacherAttendance, grades, payments]);

  const current = reports[active];
  const download = (r) => {
    if (r.pdf === 'student') return downloadStudentAttendancePdf({ details: r.details, summary: r.summary });
    if (r.pdf === 'teacher') return downloadTeacherAttendancePdf({ rows: r.rows });
    return downloadText(r.filename, rowsToCsv(r.rows, r.columns));
  };

  return (
    <div>
      <PageHeader title="Laporan Sekolah" subtitle="Pratinjau dan unduh laporan." actionLabel={current.pdf ? 'Unduh PDF Aktif' : 'Unduh CSV Aktif'} onAction={() => download(current)} />

      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4">
        {reports.map((r, i) => (
          <Card key={r.name} className={i === active ? '!border-[#0ea5e9] !bg-[#f0f9ff]' : ''}>
            <button type="button" onClick={() => setActive(i)} className="w-full text-left">
              <h2 className="font-semibold text-[#0c4a6e]">{r.name}</h2>
              <p className="mt-1 text-[13px] leading-5 text-[#6b7f8c]">{r.desc}</p>
              <p className="mt-2"><Badge>{r.rows.length} data</Badge></p>
            </button>
            <button type="button" onClick={() => download(r)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#0ea5e9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#0284c7]"><Download size={13} /> {r.pdf ? 'Unduh PDF' : 'Unduh CSV'}</button>
          </Card>
        ))}
      </div>

      <h2 className="mb-3 mt-4 font-semibold text-[#0c4a6e] sm:mt-6">Pratinjau: {current.name}</h2>
      <DataTable saving={savingStudents} loading={loadingAny} columns={current.columns} rows={current.rows} searchPlaceholder="Cari pada pratinjau laporan..." />
    </div>
  );
}
