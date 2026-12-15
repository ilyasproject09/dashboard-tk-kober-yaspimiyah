import { useMemo, useState } from 'react';
import { useCollection } from '../lib/crud';
import {
  academicYears as seedYears, classes as seedClasses, gradeLevels, parents as seedParents,
  semesters as seedSemesters, students as seedStudents, subjects as seedSubjects, teachers as seedTeachers,
} from '../data/dummy';
import { Badge, Card, DataTable, PageHeader } from '../components/ui';

function ClassFilter({ value, onChange, options = gradeLevels }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Pilih Kelompok</span>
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
  { key: 'gender', label: 'Jenis Kelamin', type: 'select', options: ['Laki-laki', 'Perempuan', 'L', 'P'] },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birth', label: 'Tanggal Lahir' },
  { key: 'religion', label: 'Agama' },
  { key: 'prevSchool', label: 'Sekolah Asal' },
  { key: 'address', label: 'Alamat', full: true },
  { key: 'father', label: 'Ayah' },
  { key: 'mother', label: 'Ibu' },
  { key: 'parent', label: 'Orang Tua / Wali' },
  { key: 'parentPhone', label: 'Telepon Orang Tua' },
  { key: 'status', label: 'Status', type: 'select', options: statusOptions },
];

const normStudent = (r) => ({ ...r, gender: r.gender === 'Laki-laki' ? 'L' : r.gender === 'Perempuan' ? 'P' : (r.gender || 'L') });

export function StudentsPage() {
  const { rows: allStudents, add, update, remove, reset, error } = useCollection('students', seedStudents);
  const { rows: allClasses, error: classesError } = useCollection('classes', seedClasses);
  const classOptions = useMemo(
    () => (allClasses.length ? allClasses.map((c) => c.name) : [...gradeLevels]),
    [allClasses]
  );
  const hasNoClass = allStudents.some((st) => !st.class);
  const classNames = useMemo(
    () => (hasNoClass ? [...classOptions, 'Tanpa Kelas'] : classOptions),
    [classOptions, hasNoClass]
  );
  const [kelas, setKelas] = useState('Kelompok Bermain');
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
      <PageHeader title={'Data Siswa ' + activeKelas} subtitle={'Daftar siswa ' + activeKelas + ' tahun ajaran 2026/2027. Pilih kelas untuk melihat siswanya sendiri. Klik nama siswa untuk melihat detailnya. Tambah, edit, dan hapus tersimpan di database.'} actionLabel="Tambah Siswa" onAction={() => document.getElementById('btn-students-add')?.click()} />
      {(error || classesError) && (
        <div className="mb-4 rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          Gagal memuat data siswa: {error || classesError}
        </div>
      )}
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

      <DataTable
        searchPlaceholder="Cari nama, NIS, atau NISN siswa..."
        title="Siswa"
        addLabel="Tambah Siswa"
        addButtonId="btn-students-add"
        fields={fields}
        onAdd={(v) => add(normStudent({ ...v, class: v.class || activeKelas }))}
        onEdit={(id, v) => update(id, normStudent(v))}
        onDelete={remove}
        onReset={reset}
        columns={[
          { key: 'name', label: 'Nama Siswa', render: (v, row) => <button type="button" onClick={() => setSelected(row)} className="font-semibold text-[#0369a1] underline-offset-2 hover:underline">{v}</button> },
          { key: 'nis', label: 'NIS' },
          { key: 'nisn', label: 'NISN' },
          { key: 'class', label: 'Kelas', render: (v) => <Badge>{v}</Badge> },
          { key: 'gender', label: 'Jenis Kelamin', render: (v) => genderLabel(v) },
          { key: 'birth', label: 'Tanggal Lahir' },
          { key: 'parent', label: 'Orang Tua / Wali' },
          { key: 'prevSchool', label: 'Sekolah Asal' },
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
              ['Tanggal lahir', selected.birth], ['Tempat lahir', selected.birthPlace], ['Agama', selected.religion],
              ['Sekolah asal', selected.prevSchool], ['Alamat', selected.address],
              ['Ayah', selected.father], ['Ibu', selected.mother], ['Wali / Orang tua', selected.parent], ['Telepon orang tua', selected.parentPhone || selected.phone],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl bg-[#f0f9ff] p-3">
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
  const { rows, add, update, remove, reset } = useCollection('teachers', seedTeachers);
  return (
    <div>
      <PageHeader title="Data Guru" subtitle="Guru dan tenaga pendidik beserta mata pelajaran dan kelas binaannya. Perubahan tersimpan di database." />
      <DataTable
        searchPlaceholder="Cari nama, NIP, atau mata pelajaran…"
        title="Guru"
        addLabel="Tambah Guru"
        fields={[
          { key: 'name', label: 'Nama Guru', required: true },
          { key: 'nip', label: 'NIP', required: true },
          { key: 'subject', label: 'Mata Pelajaran', required: true },
          { key: 'homeroom', label: 'Wali Kelas', type: 'select', options: [...gradeLevels, '-'] },
          { key: 'phone', label: 'Telepon' },
          { key: 'status', label: 'Status', type: 'select', options: statusOptions },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'name', label: 'Nama Guru' }, { key: 'nip', label: 'NIP' }, { key: 'subject', label: 'Mata Pelajaran' },
          { key: 'homeroom', label: 'Wali Kelas', render: (v) => v === '-' ? '—' : <Badge>{v}</Badge> },
          { key: 'phone', label: 'Telepon' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function ClassesPage() {
  const { rows, add, update, remove, reset } = useCollection('classes', seedClasses);
  const { rows: studentRows } = useCollection('students', seedStudents);
  const countOf = (cls, g) => studentRows.filter((s) => s.class === cls && (!g || s.gender === g)).length;
  return (
    <div>
      <PageHeader title="Data Kelas" subtitle="Kelompok Bermain, A, dan B beserta wali kelas, ruangan, dan jumlah siswa laki-laki dan perempuan." />
      <DataTable
        searchPlaceholder="Cari kelas atau wali kelas…"
        title="Kelas"
        addLabel="Tambah Kelas"
        fields={[
          { key: 'name', label: 'Nama Kelas', required: true, placeholder: 'Kelompok Bermain' },
          { key: 'level', label: 'Tingkat' },
          { key: 'homeroom', label: 'Wali Kelas' },
          { key: 'room', label: 'Ruangan' },
          { key: 'capacity', label: 'Kapasitas', type: 'number' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'name', label: 'Kelas', render: (v) => <Badge>{v}</Badge> }, { key: 'level', label: 'Tingkat' },
          { key: 'homeroom', label: 'Wali Kelas' }, { key: 'room', label: 'Ruangan' }, { key: 'capacity', label: 'Kapasitas' },
          { key: 'male', label: 'Laki-laki', render: (_v, row) => countOf(row.name, 'L') }, { key: 'female', label: 'Perempuan', render: (_v, row) => countOf(row.name, 'P') },
          { key: 'name', label: 'Jumlah Siswa', render: (_v, row) => <strong className="text-[#0c4a6e]">{countOf(row.name)} siswa</strong> },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function SubjectsPage() {
  const { rows, add, update, remove, reset } = useCollection('subjects', seedSubjects);
  return (
    <div>
      <PageHeader title="Data Mata Pelajaran" subtitle="Mata pelajaran yang diajarkan tahun ini beserta guru pengampu dan jumlah jam per minggu." />
      <DataTable
        searchPlaceholder="Cari mata pelajaran atau guru…"
        title="Mata Pelajaran"
        addLabel="Tambah Pelajaran"
        fields={[
          { key: 'code', label: 'Kode', required: true },
          { key: 'name', label: 'Mata Pelajaran', required: true },
          { key: 'teacher', label: 'Guru Pengampu' },
          { key: 'hours', label: 'Jam / Minggu', type: 'number' },
          { key: 'level', label: 'Tingkat', type: 'select', options: ['Kelompok Bermain', 'Kelompok A', 'Kelompok B', 'Kelompok Bermain-B'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'code', label: 'Kode', render: (v) => <Badge>{v}</Badge> }, { key: 'name', label: 'Mata Pelajaran' },
          { key: 'teacher', label: 'Guru Pengampu' }, { key: 'hours', label: 'Jam / Minggu', render: (v) => `${v} jam` }, { key: 'level', label: 'Tingkat' },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function ParentsPage() {
  const { rows, add, update, remove, reset } = useCollection('parents', seedParents);
  return (
    <div>
      <PageHeader title="Data Orang Tua / Wali" subtitle="Orang tua atau wali siswa yang terhubung dengan data siswa untuk komunikasi dan tagihan." />
      <DataTable
        searchPlaceholder="Cari nama orang tua atau siswa…"
        title="Orang Tua"
        addLabel="Tambah Orang Tua"
        fields={[
          { key: 'name', label: 'Nama Orang Tua', required: true },
          { key: 'relation', label: 'Hubungan', type: 'select', options: ['Ayah', 'Ibu', 'Wali'] },
          { key: 'student', label: 'Siswa', required: true },
          { key: 'phone', label: 'Telepon' },
          { key: 'address', label: 'Alamat' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'name', label: 'Nama Orang Tua' }, { key: 'relation', label: 'Hubungan' }, { key: 'student', label: 'Siswa' },
          { key: 'phone', label: 'Telepon' }, { key: 'address', label: 'Alamat' },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function AcademicYearsPage() {
  const { rows, add, update, remove, reset } = useCollection('academicYears', seedYears);
  return (
    <div>
      <PageHeader title="Data Tahun Ajaran" subtitle="Tahun ajaran yang pernah dan sedang berjalan di TK Kober Yaspimiyah." />
      <DataTable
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
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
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
  const { rows, add, update, remove, reset } = useCollection('semesters', seedSemesters);
  return (
    <div>
      <PageHeader title="Data Semester" subtitle="Semester ganjil dan genap pada tahun ajaran aktif." />
      <DataTable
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
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'name', label: 'Semester', render: (v) => <Badge>{v}</Badge> }, { key: 'year', label: 'Tahun Ajaran' },
          { key: 'start', label: 'Mulai' }, { key: 'end', label: 'Selesai' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}
