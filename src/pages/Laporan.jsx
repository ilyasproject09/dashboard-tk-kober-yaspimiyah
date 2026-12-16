import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { downloadText, rowsToCsv, useCollection } from '../lib/crud';
import {
  academicYears as seedYears, grades as seedGrades, paymentHistory as seedPayments, studentAttendance as seedAttendance,
  studentAttendanceDetail as seedAttendanceDetail,
  students as seedStudents, teacherAttendance as seedTeacherAttendance, teachers as seedTeachers,
} from '../data/dummy';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';
import { downloadStudentAttendancePdf } from '../lib/studentPdf';
import { downloadTeacherAttendancePdf } from '../lib/teacherPdf';
import { downloadSemesterReportPdf } from '../lib/semesterPdf';
import { dateInRange, dispOf, isoOf, semesterRange, todayIso } from '../lib/attendance';

const selectCls = 'w-full rounded-md border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2.5 text-[13px] font-semibold text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white';

export default function Laporan() {
  const { rows: students, loadingStudents, savingStudents } = useCollection('students', seedStudents);
  const { rows: teachers, loadingTeachers, savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: attendance, loadingAttendance, savingStudentAttendance } = useCollection('studentAttendance', seedAttendance);
  const { rows: attendanceDetail, loading: loadingAttendanceDetail } = useCollection('studentAttendanceDetail', seedAttendanceDetail);
  const { rows: teacherAttendance, loadingTeacherAttendance, savingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: grades, loadingGrades, savingGrades } = useCollection('grades', seedGrades);
  const { rows: payments, loadingPayments, savingPaymentHistory } = useCollection('paymentHistory', seedPayments);
  const { rows: years } = useCollection('academicYears', seedYears);

  const loadingAny = loadingStudents || loadingTeachers || loadingAttendance || loadingAttendanceDetail || loadingTeacherAttendance || loadingGrades || loadingPayments;
  const [active, setActive] = useState(0);
  const [yearId, setYearId] = useState('');
  const [semester, setSemester] = useState('Ganjil');
  const selectedYear = years.find((y) => y.id === yearId) || years.find((y) => y.status === 'Aktif') || years[0] || null;
  const yearText = selectedYear?.year || '';
  const range = semesterRange(selectedYear, semester);
  const inSemester = (r) => Boolean(range && dateInRange(r.date, range.start, range.end));
  const semesterInfo = {
    yearText,
    range,
    studentDetails: attendanceDetail.filter(inSemester),
    studentSummary: attendance.filter(inSemester),
    teacherRows: teacherAttendance.filter(inSemester),
    // Nilai tersinkron lewat tahun ajaran. Data lama tanpa tahun ajaran ikut ke tahun aktif.
    gradeRows: grades.filter((g) => (g.academicYear ? g.academicYear === yearText : Boolean(selectedYear && selectedYear.status === 'Aktif'))),
  };

  const reports = useMemo(() => {
    const detailColumns = [
      { key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas' }, { key: 'name', label: 'Nama Siswa' },
      { key: 'nis', label: 'NIS' }, { key: 'status', label: 'Kehadiran' }, { key: 'note', label: 'Keterangan' },
    ];
    const last30Details = (cls) => {
      const today = todayIso();
      const d = new Date(today + 'T00:00:00');
      const sd = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29);
      const start = `${sd.getFullYear()}-${String(sd.getMonth() + 1).padStart(2, '0')}-${String(sd.getDate()).padStart(2, '0')}`;
      return attendanceDetail
        .filter((r) => r.class === cls && (() => { const iso = isoOf(r.date); return iso && iso >= start && iso <= today; })())
        .sort((a, b) => isoOf(b.date).localeCompare(isoOf(a.date)) || String(a.name).localeCompare(String(b.name)));
    };
    const attendanceReports = ['TK', 'Kober'].flatMap((cls) => [
      {
        name: `Unduh Riwayat Absensi Siswa ${cls}`,
        desc: `Riwayat absensi siswa ${cls} 30 hari terakhir dalam bentuk PDF`,
        filename: `riwayat-absensi-siswa-${cls.toLowerCase()}-30-hari.pdf`,
        pdf: 'student',
        className: cls,
        columns: detailColumns,
        rows: last30Details(cls),
        details: attendanceDetail,
        summary: attendance,
      },
      {
        name: `Laporan Absensi Siswa ${cls}`,
        desc: `Rekap kehadiran siswa ${cls}`,
        filename: `laporan-absensi-siswa-${cls.toLowerCase()}.csv`,
        columns: [{ key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas' }, { key: 'present', label: 'Hadir' }, { key: 'sick', label: 'Sakit' }, { key: 'excused', label: 'Izin' }, { key: 'absent', label: 'Alpa' }, { key: 'percent', label: 'Kehadiran %' }],
        rows: attendance.filter((r) => r.class === cls),
      },
    ]);
    return [
    {
      name: 'Unduh Laporan Satu Semester',
      desc: `Absensi siswa, absensi guru, dan nilai semester ${semester} tahun ajaran ${yearText || '-'} dalam bentuk PDF`,
      filename: `laporan-semester-${semester.toLowerCase()}-${(yearText || '-').replace(/[^0-9A-Za-z]+/g, '-')}.pdf`,
      pdf: 'semester',
      columns: [
        { key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas' }, { key: 'name', label: 'Nama Siswa' },
        { key: 'nis', label: 'NIS' }, { key: 'status', label: 'Kehadiran' }, { key: 'note', label: 'Keterangan' },
      ],
      rows: semesterInfo.studentDetails,
    },
    ...attendanceReports,
    {
      name: 'Laporan Guru', desc: 'Daftar guru, NIK, dan wali kelas', filename: 'laporan-guru.csv',
      columns: [{ key: 'name', label: 'Nama Guru' }, { key: 'nik', label: 'NIK' }, { key: 'homeroom', label: 'Wali Kelas' }, { key: 'phone', label: 'No. Telepon' }, { key: 'password', label: 'Password' }],
      rows: teachers,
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
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [students, teachers, attendance, attendanceDetail, teacherAttendance, grades, payments, semester, yearText, range?.start, range?.end]);

  const current = reports[active];
  const download = (r) => {
    if (r.pdf === 'semester') {
      return downloadSemesterReportPdf({
        year: semesterInfo.yearText, semester, range: semesterInfo.range,
        studentDetails: semesterInfo.studentDetails, studentSummary: semesterInfo.studentSummary,
        teacherAttendance: semesterInfo.teacherRows, grades: semesterInfo.gradeRows,
      });
    }
    if (r.pdf === 'student') return downloadStudentAttendancePdf({ details: r.details, summary: r.summary, className: r.className });
    if (r.pdf === 'teacher') return downloadTeacherAttendancePdf({ rows: r.rows });
    return downloadText(r.filename, rowsToCsv(r.rows, r.columns));
  };

  return (
    <div>
      <PageHeader title="Laporan Sekolah" subtitle="Pratinjau dan unduh laporan." actionLabel={current.pdf ? 'Unduh PDF Aktif' : 'Unduh CSV Aktif'} onAction={() => download(current)} />

      <Card className="mb-4">
        <div className="flex flex-wrap items-end gap-3">
          <label className="block min-w-44">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tahun Ajaran</span>
            <select value={selectedYear?.id || ''} onChange={(e) => setYearId(e.target.value)} className={selectCls}>
              {years.length === 0 && <option value="">Belum ada tahun ajaran</option>}
              {years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
            </select>
          </label>
          <label className="block min-w-40">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Semester</span>
            <select value={semester} onChange={(e) => setSemester(e.target.value)} className={selectCls}>
              <option value="Ganjil">Ganjil</option>
              <option value="Genap">Genap</option>
            </select>
          </label>
          <p className="pb-2 text-xs font-semibold text-[#6b7f8c]">
            {range ? `Periode ${dispOf(range.start)} s.d. ${dispOf(range.end)} · ${semesterInfo.studentDetails.length} absensi siswa · ${semesterInfo.teacherRows.length} absensi guru · ${semesterInfo.gradeRows.length} nilai` : 'Isi tanggal mulai dan selesai semester Ganjil/Genap pada Tahun Ajaran agar periode semester terbaca.'}
          </p>
        </div>
      </Card>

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
