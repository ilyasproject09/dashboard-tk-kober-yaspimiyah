import { useMemo, useRef, useState } from 'react';
import { useCollection } from '../lib/crud';
import {
  academicYears as seedYears, classes as seedClasses,
  students as seedStudents, teachers as seedTeachers,
} from '../data/dummy';
import { dateInRange, isoOf, yearEndInfo } from '../lib/attendance';
import { archiveAcademicYear, importStudents } from '../lib/crud';
import { downloadStudentTemplate, parseStudentExcel } from '../lib/studentExcel';
import { store, crudApi, withGlobalLoading } from '../app/store';
import { confirmWithStore, showNotice } from '../app/popupSlice';
import { Download, Eye, EyeOff, Loader2, Lock, Upload } from 'lucide-react';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';

function PasswordCell({ password }) {
  const [shown, setShown] = useState(false);
  if (!password) return <>—</>;
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="font-mono text-[13px] text-[#0c4a6e]">{shown ? password : '••••••••'}</span>
      <button
        type="button"
        onClick={() => setShown((s) => !s)}
        title={shown ? 'Sembunyikan password' : 'Lihat password'}
        aria-label={shown ? 'Sembunyikan password' : 'Lihat password'}
        className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#e0f2fe] px-2 py-1 text-[11px] font-semibold text-[#0c4a6e] transition hover:bg-[#bae6fd]"
      >
        {shown ? <EyeOff size={14} /> : <Eye size={14} />} {shown ? 'Sembunyikan' : 'Lihat'}
      </button>
    </span>
  );
}

function ClassFilter({ value, onChange, options = [] }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Pilih Kelas</span>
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

const genderLabel = (v) => (v === 'L' ? 'Laki-laki' : v === 'P' ? 'Perempuan' : '-');
const statusOptions = ['Aktif', 'Nonaktif', 'Lulus', 'Selesai'];

const studentFields = [
  { key: 'name', label: 'Nama Siswa', required: true },
  { key: 'nis', label: 'NIS' },
  { key: 'nisn', label: 'NISN' },
  { key: 'class', label: 'Kelas', placeholder: 'Tulis nama kelas, contoh: Kelompok A - Utsman' },
  { key: 'gender', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'] },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birth', label: 'Tanggal Lahir', type: 'dateScroll' },
  { key: 'address', label: 'Alamat', full: true },
  { key: 'parent', label: 'Nama Orang Tua / Wali' },
  { key: 'parentPhone', label: 'No. Telepon Wali', type: 'tel', placeholder: '08xxxxxxxxxx' },
  { key: 'status', label: 'Status', type: 'select', options: statusOptions },
];

const normStudent = (r) => ({ ...r, gender: r.gender === 'Laki-laki' ? 'L' : r.gender === 'Perempuan' ? 'P' : (r.gender || '') });

export function StudentsPage() {
  const { rows: allStudents, add, update, remove, loading: loadingStudents, saving: savingStudents } = useCollection('students', seedStudents);
  const { rows: allClasses, loading: loadingClasses, saving: savingClasses } = useCollection('classes', seedClasses);
  const classOptions = useMemo(() => allClasses.map((c) => c.name).filter(Boolean), [allClasses]);
  const hasNoClass = allStudents.some((st) => !st.class);
  const classNames = useMemo(() => {
    const list = [...classOptions];
    if (hasNoClass || list.length === 0) list.push('Tanpa Kelas');
    return list;
  }, [classOptions, hasNoClass]);
  const [selectedKelas, setKelas] = useState('');
  const [selected, setSelected] = useState(null);
  const [gender, setGender] = useState('Semua');
  const activeKelas = classNames.includes(selectedKelas) ? selectedKelas : (classNames[0] || 'Tanpa Kelas');
  const classInfo = allClasses.find((c) => c.name === activeKelas) || {};
  const fields = studentFields;
  const rows = useMemo(
    () => allStudents.filter((st) => (activeKelas === 'Tanpa Kelas' ? !st.class : st.class === activeKelas) && (gender === 'Semua' || (gender === 'Laki-laki' ? st.gender === 'L' : st.gender === 'P'))),
    [allStudents, activeKelas, gender]
  );
  const male = rows.filter((r) => r.gender === 'L').length;
  const female = rows.filter((r) => r.gender === 'P').length;
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);

  const importExcel = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let parsed;
    try {
      parsed = await parseStudentExcel(file);
    } catch (err) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal Membaca File', message: String(err.message || err) }));
      return;
    }
    const ok = await confirmWithStore(store, {
      title: 'Import Data Siswa',
      message: `Import ${parsed.rows.length} siswa dari file "${file.name}" ke kelas yang tertulis di file?`,
      confirmLabel: 'Ya, Import',
    });
    if (!ok) return;
    setImporting(true);
    try {
      const res = await importStudents(parsed.rows);
      const allErrors = [...parsed.errors, ...res.errors].slice(0, 5);
      const more = parsed.errors.length + res.errors.length - allErrors.length;
      const lines = [`${res.saved} siswa berhasil diimport.`];
      if (parsed.errors.length + res.errors.length > 0) {
        lines.push(`${parsed.errors.length + res.errors.length} baris dilewati:`);
        lines.push(...allErrors);
        if (more > 0) lines.push(`... dan ${more} baris lain.`);
      }
      store.dispatch(showNotice({
        kind: res.saved > 0 ? 'success' : 'error',
        title: res.saved > 0 ? 'Import Selesai' : 'Import Gagal',
        message: lines.join('\n'),
      }));
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection', id: 'students' }]));
    } catch (err) {
      store.dispatch(showNotice({ kind: 'error', title: 'Import Gagal', message: String(err.message || err) }));
    } finally {
      setImporting(false);
    }
  };

  return (
    <div>
            <PageHeader title={'Data Siswa ' + activeKelas} subtitle={'Siswa ' + activeKelas + ' · 2026/2027'} actionLabel="Tambah Siswa" onAction={() => document.getElementById('btn-students-add')?.click()} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button type="button" disabled={importing} onClick={() => downloadStudentTemplate(classOptions[0] || '')} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff] disabled:opacity-60">
          <Download size={15} /> Unduh Template Excel
        </button>
        <button type="button" disabled={importing} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-full bg-[#0c4a6e] px-4 py-2 text-sm font-semibold text-white hover:bg-[#075985] disabled:opacity-60">
          {importing ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />} {importing ? 'Mengimport...' : 'Upload Excel'}
        </button>
        <input ref={fileRef} type="file" accept=".xlsx,.xls" className="hidden" onChange={importExcel} />
      </div>
      <ClassFilter value={activeKelas} options={classNames} onChange={(g) => { setKelas(g); setSelected(null); }} />
      <SummaryCards items={[
        { label: 'Jumlah siswa ' + activeKelas, value: rows.length + ' siswa' },
        { label: 'Laki-laki / Perempuan', value: male + ' / ' + female },
        { label: 'Wali kelas ' + activeKelas, value: classInfo.homeroom || '-' },
      ]} />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Jenis Kelamin</span>
        {['Semua', 'Laki-laki', 'Perempuan'].map((g) => (
          <button key={g} type="button" onClick={() => setGender(g)} className={gender === g ? 'rounded-full bg-[#0c4a6e] px-4 py-2 text-sm font-semibold text-white' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>
            {g}
          </button>
        ))}
      </div>

      <DataTable saving={savingStudents} loading={loadingStudents}
        searchPlaceholder="Cari nama, NIS, atau NISN siswa..."
        title="Siswa"
        addLabel="Tambah Siswa"
        addButtonId="btn-students-add"
        fields={fields}
        onAdd={(v) => add(normStudent({ ...v, class: v.class || (activeKelas === 'Tanpa Kelas' ? '' : activeKelas) }))}
        onEdit={(id, v) => update(id, normStudent(v))}
        onDelete={remove}
        columns={[
          { key: 'name', label: 'Nama Siswa', render: (v, row) => <button type="button" onClick={() => setSelected(row)} className="font-semibold text-[#0369a1] underline-offset-2 hover:underline">{v}</button> },
          { key: 'nis', label: 'NIS' },
          { key: 'nisn', label: 'NISN' },
          { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'gender', label: 'Jenis Kelamin', render: (v) => genderLabel(v) },
          { key: 'birth', label: 'Tanggal Lahir' },
          { key: 'parent', label: 'Orang Tua / Wali' },
          { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />

      {selected && (
        <Card className="mt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-[#0c4a6e]">{selected.name}</h2>
              <p className="mt-1 text-sm text-[#6b7f8c]">{selected.class} · {genderLabel(selected.gender)} · Lahir {selected.birthPlace}, {selected.birth}</p>
            </div>
            <Badge tone="green">{selected.status}</Badge>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:mt-4 sm:gap-3 lg:grid-cols-3">
            {[
              ['NIS', selected.nis], ['NISN', selected.nisn], ['Kelas', selected.class],
              ['Tanggal lahir', selected.birth], ['Tempat lahir', selected.birthPlace], ['Alamat', selected.address],
              ['Wali / Orang tua', selected.parent], ['Telepon orang tua', selected.parentPhone || selected.phone],
            ].map(([label, value]) => (
              <div key={label} className="rounded-md bg-[#f0f9ff] p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">{label}</p>
                <p className="mt-1 text-sm font-semibold text-[#0c4a6e]">{value || '-'}</p>
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setSelected(null)} className="mt-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Tutup detail</button>
        </Card>
      )}
    </div>
  );
}

export function TeachersPage() {
  const { rows, add, update, remove, loading: loadingTeachers, saving: savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: classes } = useCollection('classes', []);
  const classNames = classes.map((c) => c.name).filter(Boolean);
  return (
    <div>
      <PageHeader title="Data Guru" subtitle="Guru dan tenaga pendidik." />
      <DataTable saving={savingTeachers} loading={loadingTeachers}
        searchPlaceholder="Cari nama, NIK, atau wali kelas…"
        title="Guru"
        addLabel="Tambah Guru"
        fields={[
          { key: 'name', label: 'Nama Guru', required: true },
          { key: 'nik', label: 'NIK', required: true },
          { key: 'homeroom', label: 'Wali Kelas', type: 'select', options: [...classNames, '-'] },
          { key: 'phone', label: 'No. Telepon', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'password', label: 'Password', type: 'password', required: true, placeholder: 'Isi password guru' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'name', label: 'Nama Guru' }, { key: 'nik', label: 'NIK' },
          { key: 'homeroom', label: 'Wali Kelas', render: (v) => v === '-' ? '—' : <Badge>{v}</Badge> },
          { key: 'phone', label: 'No. Telepon' },
          { key: 'password', label: 'Password', render: (v) => <PasswordCell password={v} /> },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function AcademicYearsPage() {
  const { rows, add, update, remove, loading: loadingYears, saving: savingAcademicYears } = useCollection('academicYears', seedYears);
  const { rows: studentDetails } = useCollection('studentAttendanceDetail', []);
  const { rows: teacherAttendance } = useCollection('teacherAttendance', []);
  const { rows: grades } = useCollection('grades', []);
  const [archivingId, setArchivingId] = useState('');

  // Data absensi tersinkron lewat tanggal (dalam rentang tahun ajaran) atau
  // kolom academicYear. Nilai dan rapor tersinkron lewat kolom academicYear.
  const attendanceCount = (list, row) => list.filter((r) =>
    r.academicYear === row.year || dateInRange(r.date, isoOf(row.start), isoOf(row.end))
  ).length;
  const gradeCount = (row) => grades.filter((g) => (g.academicYear ? g.academicYear === row.year : row.status === 'Aktif')).length;

  const archiveRow = async (row) => {
    const ok = await confirmWithStore(store, {
      title: 'Patenkan Tahun Ajaran',
      message: `Patenkan tahun ajaran ${row.year}? Pastikan absensi, nilai, dan rapor sudah diedit bila perlu. Setelah dipatenkan, seluruh data tahun ajaran ini tersimpan permanen di database dan tidak bisa diubah.`,
      confirmLabel: 'Ya, Patenkan',
    });
    if (!ok) return;
    setArchivingId(row.id);
    try {
      const res = await withGlobalLoading('Mematenkan tahun ajaran...', () => archiveAcademicYear(row.id));
      store.dispatch(showNotice({
        kind: 'success', title: 'Tahun Ajaran Dipatenkan',
        message: `${res.year} tersimpan permanen: ${res.studentAttendance} absensi siswa, ${res.teacherAttendance} absensi guru, ${res.grades} nilai, ${res.reportCards} rapor.`,
      }));
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection', id: 'academicYears' }]));
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal Mematenkan', message: String(e.message || e) }));
    } finally {
      setArchivingId('');
    }
  };

  return (
    <div>
      <PageHeader title="Tahun Ajaran" subtitle="Satu tahun ajaran berisi semester Ganjil dan Genap. Data tahun ajaran yang berakhir dipatenkan secara permanen." />
      <DataTable saving={savingAcademicYears} loading={loadingYears}
        deleteMessage="Hapus tahun ajaran ini? Semua absensi siswa, absensi guru, nilai, dan rapor pada periode ini ikut terhapus. Tindakan ini tidak bisa dibatalkan."
        searchPlaceholder="Cari tahun ajaran…"
        title="Tahun Ajaran"
        addLabel="Tambah Tahun Ajaran"
        fields={[
          { key: 'year', label: 'Tahun Ajaran', type: 'yearRange', required: true, full: true },
          { key: 'ganjilStart', label: 'Semester Ganjil — Tanggal Mulai', type: 'dateScroll', required: true, full: true },
          { key: 'ganjilEnd', label: 'Semester Ganjil — Tanggal Selesai', type: 'dateScroll', required: true, full: true },
          { key: 'genapStart', label: 'Semester Genap — Tanggal Mulai', type: 'dateScroll', required: true, full: true },
          { key: 'genapEnd', label: 'Semester Genap — Tanggal Selesai', type: 'dateScroll', required: true, full: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Selesai'], required: true, full: true },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'year', label: 'Tahun Ajaran', render: (v) => <Badge>{v}</Badge> },
          { key: 'ganjil', label: 'Semester Ganjil', render: (v, row) => row.ganjilStart && row.ganjilEnd ? `${row.ganjilStart} s.d. ${row.ganjilEnd}` : '—' },
          { key: 'genap', label: 'Semester Genap', render: (v, row) => row.genapStart && row.genapEnd ? `${row.genapStart} s.d. ${row.genapEnd}` : '—' },
          { key: 'status', label: 'Status', render: (v, row) => row.archived ? <Badge tone="blue"><Lock size={11} className="mr-0.5" /> Permanen</Badge> : <Badge tone={v === 'Aktif' ? 'green' : 'gray'}>{v}</Badge> },
          { key: 'studentAttendance', label: 'Absensi Siswa', render: (v, row) => attendanceCount(studentDetails, row) },
          { key: 'teacherAttendance', label: 'Absensi Guru', render: (v, row) => attendanceCount(teacherAttendance, row) },
          { key: 'grades', label: 'Nilai', render: (v, row) => gradeCount(row) },
          {
            key: 'archive', label: 'Arsip',
            render: (v, row) => {
              if (row.archived) return <span className="text-[11px] font-semibold text-[#0369a1]">Dipatenkan {row.archivedAt || ''}</span>;
              const ended = yearEndInfo(row).ended;
              return (
                <span className="inline-flex flex-col items-start gap-1">
                  <button type="button" disabled={!ended || archivingId === row.id} title={ended ? undefined : 'Aktif setelah tahun ajaran berakhir'} onClick={() => archiveRow(row)} className="inline-flex items-center gap-1 rounded-full bg-[#075985] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0c4a6e] disabled:cursor-not-allowed disabled:opacity-50">
                    <Lock size={11} /> {archivingId === row.id ? 'Memproses...' : 'Patenkan'}
                  </button>
                  {!ended && <span className="text-[10px] font-semibold text-[#6b7f8c]">Belum berakhir</span>}
                </span>
              );
            },
          },
        ]}
        rows={rows}
      />
    </div>
  );
}
