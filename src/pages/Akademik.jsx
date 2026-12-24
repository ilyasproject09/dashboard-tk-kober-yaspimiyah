import { useMemo, useState } from 'react';
import { useCollection } from '../lib/crud';
import {
  academicYears as seedYears, grades as seedGrades, reportCards as seedReports,
  studentAttendance as seedAttendance, studentAttendanceDetail as seedAttendanceDetail,
  teacherAttendance as seedTeacherAttendance, students as seedStudents,
} from '../data/dummy';
import { Link } from 'react-router-dom';
import { Badge, Card, CrudModal, DataTable, PageHeader } from '../components/ui';
import { isoOf, missingAttendanceDates, todayIso } from '../lib/attendance';
import { store, useDeleteAttendanceMutation, useEditAttendanceMutation } from '../app/store';
import { confirmWithStore, showNotice } from '../app/popupSlice';

const selectCls = 'w-full rounded-md border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2.5 text-[13px] font-semibold text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white';

function ClassFilter({ value, onChange, options = [] }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Pilih Kelas</span>
      {options.length === 0 && <span className="text-xs font-semibold text-[#6b7f8c]">Belum ada kelas. Tambahkan siswa dengan kelas terlebih dahulu.</span>}
      {options.map((g) => (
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

function MissingAttendanceWarning({ dates, scope, to }) {
  if (!dates.length) return null;
  return (
    <div className="mb-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Peringatan: ada tanggal yang belum diabsen</p>
      <p className="mt-1">Tanggal berikut belum diabsen untuk {scope}: <strong>{dates.join(', ')}</strong>.</p>
      <Link to={to} className="mt-2 inline-flex rounded-full bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600">Isi absensi sekarang</Link>
    </div>
  );
}

export function StudentAttendancePage() {
  const { rows: allSummary, loading: loadingAttendance } = useCollection('studentAttendance', seedAttendance);
  const { rows: allDetail, loading: loadingAttendanceDetail } = useCollection('studentAttendanceDetail', seedAttendanceDetail);
  const { rows: students, loading: loadingStudents } = useCollection('students', seedStudents);
  const { rows: years } = useCollection('academicYears', seedYears);
  const { rows: classes } = useCollection('classes', []);
  const classOptions = useMemo(() => classes.map((c) => c.name).filter(Boolean), [classes]);
  const [removeAttendance, removeState] = useDeleteAttendanceMutation();
  const [editAttendance, editState] = useEditAttendanceMutation();
  const [editDetail, setEditDetail] = useState(null);
  const [selectedKelas, setKelas] = useState('');
  const kelas = classOptions.includes(selectedKelas) ? selectedKelas : (classOptions[0] || '');
  const [yearId, setYearId] = useState('');
  const selectedYear = years.find((y) => y.id === yearId) || years.find((y) => y.status === 'Aktif') || years[0] || null;
  const yearText = selectedYear?.year || '';
  const inSelectedYear = (r) => {
    if (!selectedYear) return true;
    if (r.academicYear) return r.academicYear === yearText;
    const start = isoOf(selectedYear.ganjilStart || selectedYear.start);
    const end = isoOf(selectedYear.genapEnd || selectedYear.end);
    const iso = isoOf(r.date);
    if (iso && start && end) return iso >= start && iso <= end;
    return false;
  };
  const summary = useMemo(() => allSummary.filter((s) => s.class === kelas && inSelectedYear(s)), [allSummary, kelas, selectedYear, yearText]);
  const classStudents = useMemo(() => students.filter((s) => s.class === kelas), [students, kelas]);
  // Tampilkan semua siswa sekelas pada tanggal yang sudah punya absensi;
  // siswa yang belum punya catatan diberi baris otomatis berstatus Alpa.
  const detail = useMemo(() => {
    const base = allDetail.filter((s) => s.class === kelas && inSelectedYear(s));
    const groups = new Map();
    base.forEach((row) => {
      const iso = isoOf(row.date);
      if (!iso) return;
      if (!groups.has(iso)) groups.set(iso, { label: row.date, names: new Set(), nis: new Set() });
      const g = groups.get(iso);
      if (row.name) g.names.add(row.name);
      if (row.nis) g.nis.add(String(row.nis));
    });
    const extras = [];
    groups.forEach((g, iso) => {
      classStudents.forEach((s) => {
        if (g.names.has(s.name)) return;
        if (s.nis && g.nis.has(String(s.nis))) return;
        extras.push({
          id: `auto::${iso}::${s.id}`, auto: true, date: g.label, name: s.name, nis: s.nis || '',
          class: kelas, status: 'Alpa', note: '', academicYear: yearText || '',
        });
      });
    });
    return [...base, ...extras];
  }, [allDetail, classStudents, kelas, selectedYear, yearText]);
  const hapusAbsensi = async (row) => {
    const ok = await confirmWithStore(store, {
      title: 'Hapus Absensi',
      message: `Hapus absensi ${row.class} tanggal ${row.date}? Tanggal ini akan kembali berstatus belum diabsen.`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    const res = await removeAttendance({ kind: 'student', date: row.date, className: row.class, tags: ['studentAttendance', 'studentAttendanceDetail'] });
    if (res.error) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: res.error.data || 'Absensi gagal dihapus.' }));
      return;
    }
    store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Absensi berhasil dihapus. Tanggal ini kembali belum diabsen.' }));
  };
  const simpanEditDetail = async (values) => {
    const isAuto = String(values.id || '').startsWith('auto::');
    const payload = isAuto
      ? {
          kind: 'studentDetail', id: null, date: values.date, className: values.class,
          studentId: String(values.id).split('::')[2], name: values.name, nis: values.nis,
          status: values.status, note: values.note,
        }
      : { kind: 'studentDetail', id: values.id, status: values.status, note: values.note };
    const res = await editAttendance({
      ...payload,
      tags: ['studentAttendance', 'studentAttendanceDetail'],
    });
    if (res.error) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: res.error.data || 'Absensi gagal diubah.' }));
      return;
    }
    store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Absensi berhasil diubah.' }));
    setEditDetail(null);
  };
  const recent = useMemo(() => {
    const today = todayIso();
    const d = new Date(today + 'T00:00:00');
    const startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 6);
    const start = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`;
    const inRange = summary.filter((s) => { const iso = isoOf(s.date); return iso && iso >= start && iso <= today; });
    return inRange.length ? inRange : summary;
  }, [summary]);
  const totals = recent.reduce((acc, s) => ({
    present: acc.present + (Number(s.present) || 0),
    sick: acc.sick + (Number(s.sick) || 0),
    excused: acc.excused + (Number(s.excused) || 0),
    absent: acc.absent + (Number(s.absent) || 0),
  }), { present: 0, sick: 0, excused: 0, absent: 0 });
  const totalAll = totals.present + totals.sick + totals.excused + totals.absent;
  const percent = totalAll ? Math.round((totals.present / totalAll) * 10000) / 100 : 0;
  const missingDates = useMemo(() => missingAttendanceDates({ studentAttendance: allSummary, classes })
    .filter((it) => it.missing.some((m) => m.kind === 'student' && m.class === kelas))
    .map((it) => it.label), [allSummary, classes, kelas]);
  return (
    <div>
      <PageHeader title={'Riwayat Absensi Siswa ' + kelas} subtitle="Riwayat kehadiran siswa per tanggal." />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-44">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tahun Ajaran</span>
          <select value={selectedYear?.id || ''} onChange={(e) => setYearId(e.target.value)} className={selectCls}>
            {years.length === 0 && <option value="">Belum ada tahun ajaran</option>}
            {years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
          </select>
        </label>
      </div>
      <ClassFilter value={kelas} onChange={setKelas} options={classOptions} />
      <MissingAttendanceWarning dates={missingDates} scope={'kelas ' + kelas} to="/akademik/absensi-siswa" />
      <SummaryCards items={[{ label: 'Hadir (7 hari terakhir)', value: totals.present }, { label: 'Sakit', value: totals.sick }, { label: 'Izin', value: totals.excused }, { label: 'Alpa', value: totals.absent }, { label: 'Tingkat kehadiran', value: percent + '%' }]} />
      <DataTable loading={loadingAttendance}
        searchPlaceholder="Cari tanggal atau kelas..."
        title="Rekap Absensi"
        onRowDelete={hapusAbsensi}
        saving={removeState.isLoading}
        columns={[
          { key: 'date', label: 'Tanggal' }, { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'present', label: 'Hadir' }, { key: 'sick', label: 'Sakit' }, { key: 'excused', label: 'Izin' }, { key: 'absent', label: 'Alpa' },
          { key: 'percent', label: 'Kehadiran', render: (v) => <span className="inline-flex min-w-28 items-center gap-2"><span className="h-2 flex-1 overflow-hidden rounded-full bg-[#e0f2fe]"><span className="block h-full bg-[#0ea5e9]" style={{ width: v + '%' }} /></span><strong className="text-[#0c4a6e]">{v}%</strong></span> },
        ]}
        rows={summary}
      />
      <h2 className="mb-3 mt-6 font-semibold text-[#0c4a6e]">Daftar hadir per siswa - {kelas}</h2>
      <DataTable loading={loadingAttendanceDetail || loadingStudents}
        searchPlaceholder="Cari nama, NIS, atau tanggal..."
        title="Absensi Siswa"
        onRowEdit={setEditDetail}
        saving={editState.isLoading}
        columns={[
          { key: 'name', label: 'Nama Siswa' }, { key: 'nis', label: 'NIS' }, { key: 'date', label: 'Tanggal' },
          { key: 'status', label: 'Kehadiran', badge: true }, { key: 'note', label: 'Keterangan' },
        ]}
        rows={detail}
      />
      {editDetail && (
        <CrudModal
          saving={editState.isLoading}
          title="Edit Absensi Siswa"
          fields={[
            { key: 'status', label: 'Kehadiran', type: 'select', options: ['Hadir', 'Sakit', 'Izin', 'Alpa'], required: true },
            { key: 'note', label: 'Keterangan', type: 'textarea', full: true },
          ]}
          initial={editDetail}
          onClose={() => setEditDetail(null)}
          onSave={simpanEditDetail}
        />
      )}
    </div>
  );
}

export function TeacherAttendancePage() {
  const { rows: all, loading: loadingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: years } = useCollection('academicYears', seedYears);
  const [editAttendance, editState] = useEditAttendanceMutation();
  const [editRow, setEditRow] = useState(null);
  const [yearId, setYearId] = useState('');
  const selectedYear = years.find((y) => y.id === yearId) || years.find((y) => y.status === 'Aktif') || years[0] || null;
  const yearText = selectedYear?.year || '';
  const inSelectedYear = (r) => {
    if (!selectedYear) return true;
    if (r.academicYear) return r.academicYear === yearText;
    const start = isoOf(selectedYear.ganjilStart || selectedYear.start);
    const end = isoOf(selectedYear.genapEnd || selectedYear.end);
    const iso = isoOf(r.date);
    if (iso && start && end) return iso >= start && iso <= end;
    return false;
  };
  const rows = useMemo(() => all.filter(inSelectedYear), [all, selectedYear, yearText]);
  const missingDates = useMemo(() => missingAttendanceDates({ teacherAttendance: rows })
    .filter((it) => it.missing.some((m) => m.kind === 'teacher'))
    .map((it) => it.label), [rows]);
  const simpanEdit = async (values) => {
    const res = await editAttendance({
      kind: 'teacherRow', id: values.id, status: values.status, in: values.in, out: values.out,
      tags: ['teacherAttendance'],
    });
    if (res.error) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: res.error.data || 'Absensi gagal diubah.' }));
      return;
    }
    store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Absensi berhasil diubah.' }));
    setEditRow(null);
  };
  return (
    <div>
      <PageHeader title="Riwayat Absensi Guru" subtitle="Riwayat jam masuk dan pulang guru." />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-44">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tahun Ajaran</span>
          <select value={selectedYear?.id || ''} onChange={(e) => setYearId(e.target.value)} className={selectCls}>
            {years.length === 0 && <option value="">Belum ada tahun ajaran</option>}
            {years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
          </select>
        </label>
      </div>
      <MissingAttendanceWarning dates={missingDates} scope="absensi guru" to="/akademik/absensi-guru" />
      <DataTable loading={loadingTeacherAttendance}
        searchPlaceholder="Cari nama guru, tanggal, atau status..."
        title="Absensi Guru"
        onRowEdit={setEditRow}
        saving={editState.isLoading}
        columns={[
          { key: 'name', label: 'Nama Guru' }, { key: 'date', label: 'Tanggal' }, { key: 'in', label: 'Masuk' },
          { key: 'out', label: 'Pulang' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
      {editRow && (
        <CrudModal
          saving={editState.isLoading}
          title="Edit Absensi Guru"
          fields={[
            { key: 'in', label: 'Jam Masuk', placeholder: '07.00' },
            { key: 'out', label: 'Jam Pulang', placeholder: '14.00' },
            { key: 'status', label: 'Status', type: 'select', options: ['Hadir', 'Sakit', 'Izin', 'Alpa'], required: true, full: true },
          ]}
          initial={editRow}
          onClose={() => setEditRow(null)}
          onSave={simpanEdit}
        />
      )}
    </div>
  );
}

export function GradesPage() {
  const { rows: all, add, update, remove, loading: loadingGrades, saving: savingGrades } = useCollection('grades', seedGrades);
  const { rows: years } = useCollection('academicYears', seedYears);
  const { rows: classes } = useCollection('classes', []);
  const classOptions = useMemo(() => classes.map((c) => c.name).filter(Boolean), [classes]);
  const [selectedKelas, setKelas] = useState('');
  const kelas = classOptions.includes(selectedKelas) ? selectedKelas : (classOptions[0] || '');
  const [yearId, setYearId] = useState('');
  const selectedYear = years.find((y) => y.id === yearId) || years.find((y) => y.status === 'Aktif') || years[0] || null;
  const yearText = selectedYear?.year || '';
  const inSelectedYear = (g) => {
    if (!selectedYear) return true;
    if (g.academicYear) return g.academicYear === yearText;
    return selectedYear.status === 'Aktif';
  };
  const yearFiltered = useMemo(() => all.filter(inSelectedYear), [all, selectedYear, yearText]);
  const rows = useMemo(() => yearFiltered.filter((g) => g.class === kelas), [yearFiltered, kelas]);
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + (Number(r.total) || 0), 0) / rows.length) : 0;
  const best = rows.length ? Math.max(...rows.map((r) => Number(r.total) || 0)) : 0;
  return (
    <div>
      <PageHeader title={'Nilai Siswa ' + kelas} subtitle="Nilai harian, UTS, dan UAS." />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-44">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tahun Ajaran</span>
          <select value={selectedYear?.id || ''} onChange={(e) => setYearId(e.target.value)} className={selectCls}>
            {years.length === 0 && <option value="">Belum ada tahun ajaran</option>}
            {years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
          </select>
        </label>
      </div>
      <ClassFilter value={kelas} onChange={setKelas} options={classOptions} />
      <SummaryCards items={[{ label: 'Data nilai ' + kelas, value: rows.length }, { label: 'Rata-rata nilai', value: avg || '-' }, { label: 'Nilai tertinggi', value: best || '-' }]} />
      <DataTable saving={savingGrades} loading={loadingGrades}
        searchPlaceholder="Cari nama, NIS, atau pelajaran..."
        title="Nilai"
        addLabel="Tambah Nilai"
        fields={[
          { key: 'name', label: 'Nama Siswa', required: true },
          { key: 'nis', label: 'NIS' },
          { key: 'class', label: 'Kelas', type: 'select', options: classOptions, required: true },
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
  const { rows: all, add, update, remove, loading: loadingReportCards, saving: savingReportCards } = useCollection('reportCards', seedReports);
  const { rows: years } = useCollection('academicYears', seedYears);
  const { rows: classes } = useCollection('classes', []);
  const classOptions = useMemo(() => classes.map((c) => c.name).filter(Boolean), [classes]);
  const [selectedKelas, setKelas] = useState('');
  const kelas = classOptions.includes(selectedKelas) ? selectedKelas : (classOptions[0] || '');
  const [yearId, setYearId] = useState('');
  const selectedYear = years.find((y) => y.id === yearId) || years.find((y) => y.status === 'Aktif') || years[0] || null;
  const yearText = selectedYear?.year || '';
  const inSelectedYear = (r) => {
    if (!selectedYear) return true;
    if (r.academicYear) return r.academicYear === yearText;
    return selectedYear.status === 'Aktif';
  };
  const yearFiltered = useMemo(() => all.filter(inSelectedYear), [all, selectedYear, yearText]);
  const rows = useMemo(() => yearFiltered.filter((r) => r.class === kelas), [yearFiltered, kelas]);
  const published = rows.filter((r) => r.status === 'Sudah Terbit').length;
  const avg = rows.length ? Math.round(rows.reduce((n, r) => n + (Number(r.average) || 0), 0) / rows.length) : 0;
  return (
    <div>
      <PageHeader title={'Manajemen Rapor ' + kelas} subtitle="Rapor per kelas dan semester." />
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="block min-w-44">
          <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tahun Ajaran</span>
          <select value={selectedYear?.id || ''} onChange={(e) => setYearId(e.target.value)} className={selectCls}>
            {years.length === 0 && <option value="">Belum ada tahun ajaran</option>}
            {years.map((y) => <option key={y.id} value={y.id}>{y.year}</option>)}
          </select>
        </label>
      </div>
      <ClassFilter value={kelas} onChange={setKelas} options={classOptions} />
      <SummaryCards items={[{ label: 'Rapor ' + kelas, value: rows.length }, { label: 'Sudah terbit', value: published }, { label: 'Rata-rata kelas', value: avg || '-' }]} />
      <DataTable saving={savingReportCards} loading={loadingReportCards}
        searchPlaceholder="Cari nama siswa..."
        title="Rapor"
        addLabel="Tambah Rapor"
        fields={[
          { key: 'name', label: 'Nama Siswa', required: true },
          { key: 'nis', label: 'NIS' },
          { key: 'class', label: 'Kelas', type: 'select', options: classOptions, required: true },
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

