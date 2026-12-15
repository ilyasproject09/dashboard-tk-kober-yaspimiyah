import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadText, rowsToCsv, useCollection } from '../lib/crud';
import {
  grades as seedGrades, paymentHistory as seedPayments, studentAttendance as seedAttendance,
  students as seedStudents, teacherAttendance as seedTeacherAttendance, teachers as seedTeachers,
} from '../data/dummy';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';
import { downloadStudentReportPdf } from '../lib/studentPdf';

export default function Laporan() {
  const { rows: students, loadingStudents, savingStudents } = useCollection('students', seedStudents);
  const { rows: teachers, loadingTeachers, savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: attendance, loadingAttendance, savingStudentAttendance } = useCollection('studentAttendance', seedAttendance);
  const { rows: teacherAttendance, loadingTeacherAttendance, savingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: grades, loadingGrades, savingGrades } = useCollection('grades', seedGrades);
  const { rows: payments, loadingPayments, savingPaymentHistory } = useCollection('paymentHistory', seedPayments);

  const loadingAny = loadingStudents || loadingTeachers || loadingAttendance || loadingTeacherAttendance || loadingGrades || loadingPayments;
  const [active, setActive] = useState(0);

  const reports = useMemo(() => [
    {
      name: 'Laporan Siswa', desc: 'Daftar lengkap siswa per kelas dalam bentuk PDF', filename: 'laporan-siswa.pdf', pdf: true,
      columns: [
        { key: 'name', label: 'Nama' }, { key: 'nis', label: 'NIS' }, { key: 'nisn', label: 'NISN' },
        { key: 'class', label: 'Kelas' }, { key: 'gender', label: 'Jenis Kelamin' },
        { key: 'birthPlace', label: 'Tempat Lahir' }, { key: 'birth', label: 'Tanggal Lahir' },
        { key: 'parent', label: 'Orang Tua / Wali' }, { key: 'parentPhone', label: 'No. Telepon' },
        { key: 'address', label: 'Alamat' }, { key: 'status', label: 'Status' },
      ],
      rows: students.map((s) => ({ ...s, gender: s.gender === 'L' ? 'Laki-laki' : s.gender === 'P' ? 'Perempuan' : s.gender })),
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
      name: 'Laporan Absensi Guru', desc: 'Kehadiran guru harian', filename: 'laporan-absensi-guru.csv',
      columns: [{ key: 'name', label: 'Nama' }, { key: 'date', label: 'Tanggal' }, { key: 'in', label: 'Masuk' }, { key: 'out', label: 'Pulang' }, { key: 'status', label: 'Status' }],
      rows: teacherAttendance,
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
  ], [students, teachers, attendance, teacherAttendance, grades, payments]);

  const current = reports[active];
  const download = (r) => (r.pdf ? downloadStudentReportPdf(r.rows) : downloadText(r.filename, rowsToCsv(r.rows, r.columns)));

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
