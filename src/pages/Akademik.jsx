import { useMemo, useState } from 'react';
import { useCollection } from '../lib/crud';
import {
  calendarEvents as seedCalendar, gradeLevels, grades as seedGrades, homeroomAssignments as seedHomeroom,
  reportCards as seedReports, schedule as seedSchedule, studentAttendance as seedAttendance,
  studentAttendanceDetail as seedAttendanceDetail, teacherAttendance as seedTeacherAttendance,
  teachingAssignments as seedTeaching,
} from '../data/dummy';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';

function ClassFilter({ value, onChange }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Pilih Kelas</span>
      {gradeLevels.map((g) => (
        <button key={g} type="button" onClick={() => onChange(g)} className={value === g ? 'rounded-full bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>
          {g}
        </button>
      ))}
    </div>
  );
}

function SummaryCards({ items }) {
  return (
    <div className="mb-3 grid grid-cols-2 gap-2.5 sm:mb-4 sm:gap-3 sm:grid-cols-3">
      {items.map((it) => (
        <Card key={it.label} className="!p-4">
          <p className="text-sm text-[#6b7f8c]">{it.label}</p>
          <p className="mt-1 text-2xl font-semibold text-[#0c4a6e]">{it.value}</p>
        </Card>
      ))}
    </div>
  );
}

const dayOptions = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

export function SchedulePage() {
  const { rows: all, add, update, remove, loadingSchedule, savingSchedule } = useCollection('schedule', seedSchedule);
  const [kelas, setKelas] = useState('TK');
  const rows = useMemo(() => all.filter((s) => s.class === kelas), [all, kelas]);
  return (
    <div>
      <PageHeader title={'Jadwal Pelajaran ' + kelas} subtitle="Jadwal mingguan per kelas." />
      <ClassFilter value={kelas} onChange={setKelas} />
      <SummaryCards items={[{ label: 'Total jadwal ' + kelas, value: rows.length }, { label: 'Hari pelajaran', value: new Set(rows.map((r) => r.day)).size }, { label: 'Ruangan', value: new Set(rows.map((r) => r.room)).size }]} />
      <DataTable saving={savingSchedule} loading={loadingSchedule}
        searchPlaceholder="Cari hari, pelajaran, atau guru..."
        title="Jadwal"
        addLabel="Tambah Jadwal"
        fields={[
          { key: 'day', label: 'Hari', type: 'select', options: dayOptions, required: true },
          { key: 'time', label: 'Jam', required: true, placeholder: '07.00-08.30' },
          { key: 'subject', label: 'Mata Pelajaran', required: true },
          { key: 'teacher', label: 'Guru' },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'room', label: 'Ruangan' },
        ]}
        onAdd={(v) => add({ ...v, class: v.class || kelas })}
        onEdit={update} onDelete={remove}
        columns={[
          { key: 'day', label: 'Hari', render: (v) => <Badge>{v}</Badge> }, { key: 'time', label: 'Jam' },
          { key: 'subject', label: 'Mata Pelajaran' }, { key: 'teacher', label: 'Guru' },
          { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> }, { key: 'room', label: 'Ruangan' },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function StudentAttendancePage() {
  const { rows: allSummary, add: addSummary, update: updSummary, remove: delSummary, loadingAttendance, savingStudentAttendance } = useCollection('studentAttendance', seedAttendance);
  const { rows: allDetail, add: addDetail, update: updDetail, remove: delDetail, loadingAttendanceDetail, savingStudentAttendanceDetail } = useCollection('studentAttendanceDetail', seedAttendanceDetail);
  const [kelas, setKelas] = useState('TK');
  const summary = useMemo(() => allSummary.filter((s) => s.class === kelas), [allSummary, kelas]);
  const detail = useMemo(() => allDetail.filter((s) => s.class === kelas), [allDetail, kelas]);
  const sum = summary[0] || { present: 0, sick: 0, excused: 0, absent: 0, percent: 0 };
  return (
    <div>
      <PageHeader title={'Absensi Siswa ' + kelas} subtitle="Kehadiran siswa hari ini." />
      <ClassFilter value={kelas} onChange={setKelas} />
      <SummaryCards items={[{ label: 'Hadir', value: sum.present || detail.filter((d) => d.status === 'Hadir').length }, { label: 'Sakit / Izin / Alpa', value: (sum.sick || 0) + (sum.excused || 0) + (sum.absent || 0) }, { label: 'Tingkat kehadiran', value: (sum.percent || 0) + '%' }]} />
      <DataTable saving={savingStudentAttendance} loading={loadingAttendance}
        searchPlaceholder="Cari tanggal atau kelas..."
        title="Rekap Absensi"
        addLabel="Tambah Rekap"
        fields={[
          { key: 'date', label: 'Tanggal', required: true, placeholder: '15-12-2026' },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'present', label: 'Hadir', type: 'number' },
          { key: 'sick', label: 'Sakit', type: 'number' },
          { key: 'excused', label: 'Izin', type: 'number' },
          { key: 'absent', label: 'Alpa', type: 'number' },
          { key: 'percent', label: 'Kehadiran %', type: 'number' },
        ]}
        onAdd={addSummary} onEdit={updSummary} onDelete={delSummary}
        columns={[
          { key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'present', label: 'Hadir' }, { key: 'sick', label: 'Sakit' }, { key: 'excused', label: 'Izin' }, { key: 'absent', label: 'Alpa' },
          { key: 'percent', label: 'Kehadiran', render: (v) => <span className="inline-flex min-w-28 items-center gap-2"><span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e0f2fe]"><span className="block h-full bg-[#0ea5e9]" style={{ width: v + '%' }} /></span><strong className="text-[#0c4a6e]">{v}%</strong></span> },
        ]}
        rows={summary}
      />
      <h2 className="mb-3 mt-6 font-semibold text-[#0c4a6e]">Daftar hadir per siswa - {kelas}</h2>
      <DataTable saving={savingStudentAttendanceDetail} loading={loadingAttendanceDetail}
        searchPlaceholder="Cari nama atau NIS siswa..."
        title="Absensi Siswa"
        addLabel="Tambah Siswa"
        fields={[
          { key: 'name', label: 'Nama Siswa', required: true },
          { key: 'nis', label: 'NIS' },
          { key: 'date', label: 'Tanggal' },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'status', label: 'Kehadiran', type: 'select', options: ['Hadir', 'Sakit', 'Izin', 'Alpa'] },
          { key: 'note', label: 'Keterangan', full: true },
        ]}
        onAdd={(v) => addDetail({ ...v, class: v.class || kelas })}
        onEdit={updDetail} onDelete={delDetail}
        columns={[
          { key: 'name', label: 'Nama Siswa' }, { key: 'nis', label: 'NIS' }, { key: 'date', label: 'Tanggal' },
          { key: 'status', label: 'Kehadiran', badge: true }, { key: 'note', label: 'Keterangan' },
        ]}
        rows={detail}
      />
    </div>
  );
}

export function TeacherAttendancePage() {
  const { rows, add, update, remove, loadingTeacherAttendance, savingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  return (
    <div>
      <PageHeader title="Absensi Guru" subtitle="Jam masuk dan pulang guru." />
      <DataTable saving={savingTeacherAttendance} loading={loadingTeacherAttendance}
        searchPlaceholder="Cari nama guru atau status..."
        title="Absensi Guru"
        addLabel="Tambah Absensi"
        fields={[
          { key: 'name', label: 'Nama Guru', required: true },
          { key: 'date', label: 'Tanggal' },
          { key: 'in', label: 'Jam Masuk' },
          { key: 'out', label: 'Jam Pulang' },
          { key: 'status', label: 'Status', type: 'select', options: ['Hadir', 'Izin', 'Sakit', 'Alpa'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'name', label: 'Nama Guru' }, { key: 'date', label: 'Tanggal' }, { key: 'in', label: 'Masuk' },
          { key: 'out', label: 'Pulang' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function GradesPage() {
  const { rows: all, add, update, remove, loadingGrades, savingGrades } = useCollection('grades', seedGrades);
  const [kelas, setKelas] = useState('TK');
  const rows = useMemo(() => all.filter((g) => g.class === kelas), [all, kelas]);
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + (Number(r.total) || 0), 0) / rows.length) : 0;
  const best = rows.length ? Math.max(...rows.map((r) => Number(r.total) || 0)) : 0;
  return (
    <div>
      <PageHeader title={'Nilai Siswa ' + kelas} subtitle="Nilai harian, UTS, dan UAS." />
      <ClassFilter value={kelas} onChange={setKelas} />
      <SummaryCards items={[{ label: 'Data nilai ' + kelas, value: rows.length }, { label: 'Rata-rata nilai', value: avg || '-' }, { label: 'Nilai tertinggi', value: best || '-' }]} />
      <DataTable saving={savingGrades} loading={loadingGrades}
        searchPlaceholder="Cari nama, NIS, atau pelajaran..."
        title="Nilai"
        addLabel="Tambah Nilai"
        fields={[
          { key: 'name', label: 'Nama Siswa', required: true },
          { key: 'nis', label: 'NIS' },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'subject', label: 'Mata Pelajaran', required: true },
          { key: 'daily', label: 'Harian', type: 'number' },
          { key: 'mid', label: 'UTS', type: 'number' },
          { key: 'final', label: 'UAS', type: 'number' },
          { key: 'total', label: 'Nilai Akhir', type: 'number' },
          { key: 'predikat', label: 'Predikat', type: 'select', options: ['A', 'B', 'C', 'D'] },
        ]}
        onAdd={(v) => add({ ...v, class: v.class || kelas })}
        onEdit={update} onDelete={remove}
        columns={[
          { key: 'name', label: 'Nama Siswa' }, { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'subject', label: 'Mata Pelajaran' }, { key: 'daily', label: 'Harian' }, { key: 'mid', label: 'UTS' }, { key: 'final', label: 'UAS' },
          { key: 'total', label: 'Nilai Akhir', render: (v) => <strong className="text-[#0c4a6e]">{v}</strong> },
          { key: 'predikat', label: 'Predikat', render: (v) => <Badge tone={v === 'A' ? 'green' : 'yellow'}>{v}</Badge> },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function ReportCardsPage() {
  const { rows: all, add, update, remove, loadingReportCards, savingReportCards } = useCollection('reportCards', seedReports);
  const [kelas, setKelas] = useState('TK');
  const rows = useMemo(() => all.filter((r) => r.class === kelas), [all, kelas]);
  const published = rows.filter((r) => r.status === 'Sudah Terbit').length;
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + (Number(r.average) || 0), 0) / rows.length) : 0;
  return (
    <div>
      <PageHeader title={'Manajemen Rapor ' + kelas} subtitle="Rapor per kelas dan semester." />
      <ClassFilter value={kelas} onChange={setKelas} />
      <SummaryCards items={[{ label: 'Rapor ' + kelas, value: rows.length }, { label: 'Sudah terbit', value: published }, { label: 'Rata-rata kelas', value: avg || '-' }]} />
      <DataTable saving={savingReportCards} loading={loadingReportCards}
        searchPlaceholder="Cari nama siswa..."
        title="Rapor"
        addLabel="Tambah Rapor"
        fields={[
          { key: 'name', label: 'Nama Siswa', required: true },
          { key: 'nis', label: 'NIS' },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'average', label: 'Rata-rata', type: 'number' },
          { key: 'rank', label: 'Peringkat', type: 'number' },
          { key: 'attendance', label: 'Kehadiran', placeholder: '98%' },
          { key: 'status', label: 'Status', type: 'select', options: ['Sudah Terbit', 'Proses', 'Belum Terbit'] },
        ]}
        onAdd={(v) => add({ ...v, class: v.class || kelas })}
        onEdit={update} onDelete={remove}
        columns={[
          { key: 'name', label: 'Nama Siswa' }, { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'average', label: 'Rata-rata', render: (v) => <strong className="text-[#0c4a6e]">{v}</strong> },
          { key: 'rank', label: 'Peringkat', render: (v) => 'Peringkat ' + v }, { key: 'attendance', label: 'Kehadiran' },
          { key: 'status', label: 'Status Rapor', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function CalendarPage() {
  const { rows, add, update, remove, loadingCalendar, savingCalendarEvents } = useCollection('calendarEvents', seedCalendar);
  return (
    <div>
      <PageHeader title="Kalender Akademik" subtitle="Agenda tahun ajaran ini." />
      <DataTable saving={savingCalendarEvents} loading={loadingCalendar}
        searchPlaceholder="Cari agenda..."
        title="Agenda"
        addLabel="Tambah Agenda"
        fields={[
          { key: 'date', label: 'Tanggal', required: true, placeholder: '20-12-2026' },
          { key: 'title', label: 'Judul Agenda', required: true, full: true },
          { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'Ujian', 'Libur', 'Keagamaan', 'Kegiatan'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'date', label: 'Tanggal' },
          { key: 'title', label: 'Agenda' },
          { key: 'category', label: 'Kategori', render: (v) => <Badge>{v}</Badge> },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function HomeroomPage() {
  const { rows, add, update, remove, loadingHomeroomAssignments, savingHomeroomAssignments } = useCollection('homeroomAssignments', seedHomeroom);
  return (
    <div>
      <PageHeader title="Wali Kelas" subtitle="Wali kelas tahun aktif." />
      <DataTable saving={savingHomeroomAssignments} loading={loadingHomeroomAssignments}
        searchPlaceholder="Cari kelas atau nama wali kelas..."
        title="Wali Kelas"
        addLabel="Tambah Wali Kelas"
        fields={[
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'teacher', label: 'Nama Wali Kelas', required: true },
          { key: 'room', label: 'Ruangan' },
          { key: 'students', label: 'Jumlah Siswa', type: 'number' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> }, { key: 'teacher', label: 'Wali Kelas' },
          { key: 'room', label: 'Ruangan' }, { key: 'students', label: 'Jumlah Siswa', render: (v) => v + ' siswa' },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function TeachingAssignmentsPage() {
  const { rows, add, update, remove, loadingTeachingAssignments, savingTeachingAssignments } = useCollection('teachingAssignments', seedTeaching);
  return (
    <div>
      <PageHeader title="Guru Pengampu" subtitle="Guru pengampu per kelas." />
      <DataTable saving={savingTeachingAssignments} loading={loadingTeachingAssignments}
        searchPlaceholder="Cari guru, pelajaran, atau kelas..."
        title="Guru Pengampu"
        addLabel="Tambah Penugasan"
        fields={[
          { key: 'subject', label: 'Mata Pelajaran', required: true },
          { key: 'teacher', label: 'Guru Pengampu', required: true },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
          { key: 'day', label: 'Hari', type: 'select', options: dayOptions },
          { key: 'time', label: 'Jam' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'subject', label: 'Mata Pelajaran' }, { key: 'teacher', label: 'Guru Pengampu' },
          { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> }, { key: 'day', label: 'Hari' }, { key: 'time', label: 'Jam' },
        ]}
        rows={rows}
      />
    </div>
  );
}
