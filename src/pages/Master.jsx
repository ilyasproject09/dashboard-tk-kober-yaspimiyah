import { useMemo, useState } from 'react';
import { useCollection } from '../lib/crud';
import {
  academicYears as seedYears, classes as seedClasses, gradeLevels, parents as seedParents,
  semesters as seedSemesters, students as seedStudents, teachers as seedTeachers,
} from '../data/dummy';
import { Eye, EyeOff } from 'lucide-react';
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

function ClassFilter({ value, onChange, options = gradeLevels }) {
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

const genderLabel = (v) => (v === 'L' ? 'Laki-laki' : 'Perempuan');
const statusOptions = ['Aktif', 'Nonaktif', 'Lulus', 'Selesai'];

const studentFields = [
  { key: 'name', label: 'Nama Siswa', required: true },
  { key: 'nis', label: 'NIS', required: true },
  { key: 'nisn', label: 'NISN' },
  { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels, required: true },
  { key: 'gender', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan'], required: true },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birth', label: 'Tanggal Lahir', type: 'dateScroll' },
  { key: 'address', label: 'Alamat', full: true, required: true },
  { key: 'parent', label: 'Nama Orang Tua / Wali', required: true },
  { key: 'parentPhone', label: 'No. Telepon Wali', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
  { key: 'status', label: 'Status', type: 'select', options: statusOptions },
];

const normStudent = (r) => ({ ...r, gender: r.gender === 'Laki-laki' ? 'L' : r.gender === 'Perempuan' ? 'P' : (r.gender || 'L') });

export function StudentsPage() {
  const { rows: allStudents, add, update, remove, loadingStudents, savingStudents } = useCollection('students', seedStudents);
  const { rows: allClasses, loadingClasses, savingClasses } = useCollection('classes', seedClasses);
  const classOptions = useMemo(
    () => (allClasses.length ? allClasses.map((c) => c.name) : [...gradeLevels]),
    [allClasses]
  );
  const hasNoClass = allStudents.some((st) => !st.class);
  const classNames = useMemo(
    () => (hasNoClass ? [...classOptions, 'Tanpa Kelas'] : classOptions),
    [classOptions, hasNoClass]
  );
  const [kelas, setKelas] = useState('TK');
  const [selected, setSelected] = useState(null);
  const [gender, setGender] = useState('Semua');
  const activeKelas = classNames.includes(kelas) ? kelas : (classNames[0] || kelas);
  const classInfo = allClasses.find((c) => c.name === activeKelas) || {};
  const fields = useMemo(
    () => studentFields.map((f) => (f.key === 'class' ? { ...f, options: classOptions } : f)),
    [classOptions]
  );
  const rows = useMemo(
    () => allStudents.filter((st) => (activeKelas === 'Tanpa Kelas' ? !st.class : st.class === activeKelas) && (gender === 'Semua' || (gender === 'Laki-laki' ? st.gender === 'L' : st.gender === 'P'))),
    [allStudents, activeKelas, gender]
  );
  const male = rows.filter((r) => r.gender === 'L').length;
  const female = rows.filter((r) => r.gender === 'P').length;

  return (
    <div>
            <PageHeader title={'Data Siswa ' + activeKelas} subtitle={'Siswa ' + activeKelas + ' · 2026/2027'} actionLabel="Tambah Siswa" onAction={() => document.getElementById('btn-students-add')?.click()} />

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
        onAdd={(v) => add(normStudent({ ...v, class: v.class || activeKelas }))}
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
  const { rows, add, update, remove, loadingTeachers, savingTeachers } = useCollection('teachers', seedTeachers);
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
          { key: 'homeroom', label: 'Wali Kelas', type: 'select', options: [...gradeLevels, '-'] },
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

export function ParentsPage() {
  const { rows, loadingParents } = useCollection('parents', seedParents);
  return (
    <div>
      <PageHeader title="Orang Tua / Wali" subtitle="Otomatis dari data siswa." />
      <DataTable saving={false} loading={loadingParents}
        searchPlaceholder="Cari nama orang tua atau siswa…"
        title="Orang Tua / Wali"
        columns={[
          { key: 'name', label: 'Nama Orang Tua / Wali' }, { key: 'student', label: 'Siswa' },
          { key: 'phone', label: 'No. Telepon Wali' }, { key: 'address', label: 'Alamat' },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function AcademicYearsPage() {
  const { rows, add, update, remove, loadingYears, savingAcademicYears } = useCollection('academicYears', seedYears);
  return (
    <div>
      <PageHeader title="Tahun Ajaran" subtitle="Tahun ajaran aktif dan lampau." />
      <DataTable saving={savingAcademicYears} loading={loadingYears}
        searchPlaceholder="Cari tahun ajaran…"
        title="Tahun Ajaran"
        addLabel="Tambah Tahun Ajaran"
        fields={[
          { key: 'year', label: 'Tahun Ajaran', required: true, placeholder: '2026/2027' },
          { key: 'semester', label: 'Semester' },
          { key: 'start', label: 'Mulai' },
          { key: 'end', label: 'Selesai' },
          { key: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Selesai', 'Nonaktif'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'year', label: 'Tahun Ajaran', render: (v) => <Badge>{v}</Badge> }, { key: 'semester', label: 'Semester Tahunan' },
          { key: 'start', label: 'Mulai' }, { key: 'end', label: 'Selesai' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function SemestersPage() {
  const { rows, add, update, remove, loadingSemesters, savingSemesters } = useCollection('semesters', seedSemesters);
  return (
    <div>
      <PageHeader title="Semester" subtitle="Semester ganjil dan genap." />
      <DataTable saving={savingSemesters} loading={loadingSemesters}
        searchPlaceholder="Cari semester…"
        title="Semester"
        addLabel="Tambah Semester"
        fields={[
          { key: 'name', label: 'Semester', required: true },
          { key: 'year', label: 'Tahun Ajaran' },
          { key: 'start', label: 'Mulai' },
          { key: 'end', label: 'Selesai' },
          { key: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif', 'Selesai'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'name', label: 'Semester', render: (v) => <Badge>{v}</Badge> }, { key: 'year', label: 'Tahun Ajaran' },
          { key: 'start', label: 'Mulai' }, { key: 'end', label: 'Selesai' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}
