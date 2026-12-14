import { useState } from 'react';
import { useCollection } from '../lib/crud';
import { roles as seedRoles, users as seedUsers } from '../data/dummy';
import { Badge, Card, CrudModal, DataTable, PageHeader } from '../components/ui';

export function UsersPage() {
  const { rows, add, update, remove, reset } = useCollection('users', seedUsers);
  return (
    <div>
      <PageHeader title="Manajemen Akun Pengguna" subtitle="Akun pengguna sistem beserta peran dan status aktifnya. Login saat ini masih contoh. Perubahan akun tersimpan di browser ini." />
      <DataTable
        searchPlaceholder="Cari nama, username, email, atau peran…"
        title="Akun Pengguna"
        addLabel="Tambah Akun"
        fields={[
          { key: 'name', label: 'Nama Lengkap', required: true },
          { key: 'username', label: 'Username', required: true },
          { key: 'role', label: 'Role', type: 'select', options: ['Admin', 'Kepala Sekolah', 'Guru', 'Siswa', 'Orang Tua'] },
          { key: 'email', label: 'Email', required: true },
          { key: 'status', label: 'Status', type: 'select', options: ['Aktif', 'Nonaktif'] },
          { key: 'lastLogin', label: 'Login Terakhir' },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'name', label: 'Nama' }, { key: 'username', label: 'Username', render: (v) => <Badge tone="blue">{v}</Badge> },
          { key: 'role', label: 'Role', render: (v) => <Badge>{v}</Badge> }, { key: 'email', label: 'Email' },
          { key: 'lastLogin', label: 'Login Terakhir' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function RolesPage() {
  const { rows, add, update, remove, reset } = useCollection('roles', seedRoles);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'id', label: 'Kode Role', required: true, placeholder: 'R-GURU' },
    { key: 'name', label: 'Nama Role', required: true },
    { key: 'users', label: 'Jumlah Pengguna', type: 'number' },
    { key: 'description', label: 'Keterangan', type: 'textarea', full: true },
    { key: 'permissions', label: 'Hak Akses', full: true },
  ];
  return (
    <div>
      <PageHeader title="Role dan Hak Akses" subtitle="Peran pengguna di sistem: Admin, Kepala Sekolah, Guru, Siswa, dan Orang Tua, beserta batas aksesnya." actionLabel="Tambah Role" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => { if (window.confirm('Kembalikan data contoh awal? Perubahan Anda akan hilang.')) reset(); }} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Contoh awal</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
        {rows.map((role) => (
          <Card key={role.id}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-[#0c4a6e]">{role.name}</h3>
              <Badge>{role.users} pengguna</Badge>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-[#57707f]">{role.description}</p>
            <div className="mt-3 rounded-2xl bg-[#f0f9ff] p-3 text-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0ea5e9]">Hak akses</p>
              <p className="mt-1 font-semibold text-[#0c4a6e]">{role.permissions}</p>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setModal({ mode: 'edit', row: role })} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200">Edit</button>
              <button type="button" onClick={() => { if (window.confirm('Hapus role "' + role.name + '"?')) remove(role.id); }} className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200">Hapus</button>
            </div>
          </Card>
        ))}
        {rows.length === 0 && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada role. Tekan Tambah Role untuk membuat role baru.</Card>}
      </div>
      {modal && (
        <CrudModal title={(modal.mode === 'add' ? 'Tambah' : 'Edit') + ' Role'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={(v) => { if (modal.mode === 'add') add(v); else update(modal.row.id, v); setModal(null); }} />
      )}
    </div>
  );
}
