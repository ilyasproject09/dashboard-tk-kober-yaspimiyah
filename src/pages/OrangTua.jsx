import { useMemo } from 'react';
import { useCollection } from '../lib/crud';
import { Badge, DataTable, PageHeader } from '../components/ui';

// Daftar orang tua/wali diambil langsung dari data siswa, jadi selalu sinkron.
export default function ParentsPage() {
  const { rows: students, loading } = useCollection('students', []);

  const rows = useMemo(
    () => students
      .filter((s) => s.parent || s.parentPhone)
      .map((s) => ({
        id: s.id,
        parent: s.parent || '—',
        studentName: s.name || '—',
        class: s.class || '—',
        parentPhone: s.parentPhone || s.phone || '—',
        address: s.address || '—',
      })),
    [students]
  );

  return (
    <div>
      <PageHeader title="Data Orang Tua" subtitle="Daftar wali siswa yang tersinkron dengan data murid." />
      <DataTable
        loading={loading}
        title="Orang Tua"
        searchPlaceholder="Cari nama wali, siswa, telepon, atau alamat…"
        rows={rows}
        columns={[
          { key: 'parent', label: 'Nama Wali' },
          {
            key: 'studentName',
            label: 'Mewakili Siswa',
            render: (v, row) => (
              <span className="inline-flex flex-wrap items-center gap-1.5">
                <span className="font-medium">{v}</span>
                {row.class !== '—' && <Badge>{row.class}</Badge>}
              </span>
            ),
          },
          { key: 'parentPhone', label: 'No. Telepon' },
          { key: 'address', label: 'Alamat' },
        ]}
      />
    </div>
  );
}
