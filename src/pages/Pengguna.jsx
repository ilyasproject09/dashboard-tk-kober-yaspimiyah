import { useState } from 'react';
import { useCollection } from '../lib/crud';
import { roles as seedRoles, users as seedUsers } from '../data/dummy';
import { Badge, Card, CrudModal, DataTable, PageHeader, SkeletonBox } from '../components/ui';
import { store } from '../app/store';
import { confirmWithStore } from '../app/popupSlice';

export function UsersPage() {
  const { rows, add, update, remove, loadingUsers, savingUsers } = useCollection('users', seedUsers);
  return (
    <div>
      <PageHeader title="Akun Pengguna" subtitle="Akun dan peran pengguna." />
      <DataTable saving={savingUsers} loading={loadingUsers}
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
        onAdd={add} onEdit={update} onDelete={remove}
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
  const { rows, add, update, remove, loadingRoles, savingRoles } = useCollection('roles', seedRoles);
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
      <PageHeader title="Role dan Hak Akses" subtitle="Peran dan batas aksesnya." actionLabel="Tambah Role" onAction={() => setModal({ mode: 'add', row: {} })} />
      {loadingRoles ? (<div role="status" aria-label="Memuat data..." className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3"><span className="sr-only">Memuat data...</span>{[0,1,2].map((i)=>(<div key={i} className="rounded border border-[#e0f2fe] bg-white p-4 sm:rounded-lg"><div className="flex justify-between gap-2"><SkeletonBox className="h-4 w-1/2" /><SkeletonBox className="h-5 w-16 rounded-full" /></div><SkeletonBox className="mt-3 h-3 w-full opacity-60" /><SkeletonBox className="mt-3 h-14 w-full" /><SkeletonBox className="mt-3 h-7 w-24" /></div>))}</div>) : (<>
      <div className="mb-3 flex justify-end">
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-3">
        {rows.map((role) => (
          <Card key={role.id}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-semibold text-[#0c4a6e]">{role.name}</h3>
              <Badge>{role.users} pengguna</Badge>
            </div>
            <p className="mt-2 text-[13px] leading-5 text-[#57707f]">{role.description}</p>
            <div className="mt-3 rounded-md bg-[#f0f9ff] p-3 text-sm">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0ea5e9]">Hak akses</p>
              <p className="mt-1 font-semibold text-[#0c4a6e]">{role.permissions}</p>
            </div>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setModal({ mode: 'edit', row: role })} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200">Edit</button>
              <button type="button" onClick={async () => { if (await confirmWithStore(store, { title: 'Hapus Data', message: 'Hapus role "' + role.name + '"? Tindakan ini tidak bisa dibatalkan.', confirmLabel: 'Ya, Hapus' })) remove(role.id); }} className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200">Hapus</button>
            </div>
          </Card>
        ))}
        {rows.length === 0 && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada role. Tekan Tambah Role untuk membuat role baru.</Card>}
      </div></>)}
      {modal && (
        <CrudModal saving={savingRoles} title={(modal.mode === 'add' ? 'Tambah' : 'Edit') + ' Role'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={async (v) => { const ok = modal.mode === 'add' ? await add(v) : await update(modal.row.id, v); if (ok !== false) setModal(null); }} />
      )}
    </div>
  );
}
