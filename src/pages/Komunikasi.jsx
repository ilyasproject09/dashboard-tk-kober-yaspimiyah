import { useState } from 'react';
import { Eye } from 'lucide-react';
import { useCollection } from '../lib/crud';
import {
  activities as seedActivities, announcements as seedAnnouncements, news as seedNews,
  notifications as seedNotifications, parentInfo as seedParentInfo,
} from '../data/dummy';
import { Badge, Card, CrudModal, DataTable, InfoList, PageHeader } from '../components/ui';

export function AnnouncementsPage() {
  const { rows, add, update, remove, reset } = useCollection('announcements', seedAnnouncements);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Pengumuman', required: true, full: true },
    { key: 'date', label: 'Tanggal' },
    { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'PPDB', 'Ujian', 'Umum', 'Kegiatan'] },
    { key: 'excerpt', label: 'Isi Pengumuman', type: 'textarea', full: true },
  ];
  return (
    <div>
      <PageHeader title="Pengumuman Sekolah" subtitle="Pengumuman resmi sekolah untuk siswa, guru, dan orang tua. Perubahan tersimpan di browser ini." actionLabel="Buat Pengumuman" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => { if (window.confirm('Kembalikan data contoh awal? Perubahan Anda akan hilang.')) reset(); }} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Contoh awal</button>
      </div>
      <Card>
        <InfoList items={rows} fields={fields} title="Pengumuman" onEdit={update} onDelete={remove} />
      </Card>
      {modal && (
        <CrudModal title="Buat Pengumuman" fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={(v) => { add(v); setModal(null); }} />
      )}
    </div>
  );
}

export function NewsPage() {
  const { rows, add, update, remove, reset } = useCollection('news', seedNews);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Berita', required: true, full: true },
    { key: 'date', label: 'Tanggal' },
    { key: 'category', label: 'Kategori', type: 'select', options: ['Prestasi', 'Kegiatan', 'Keagamaan', 'Akademik', 'Umum'] },
    { key: 'views', label: 'Dilihat', type: 'number' },
    { key: 'excerpt', label: 'Isi Berita', type: 'textarea', full: true },
  ];
  return (
    <div>
      <PageHeader title="Berita Sekolah" subtitle="Berita dan prestasi terbaru TK Kober Yaspimiyah." actionLabel="Tulis Berita" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => { if (window.confirm('Kembalikan data contoh awal? Perubahan Anda akan hilang.')) reset(); }} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Contoh awal</button>
      </div>
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {rows.map((n) => (
          <Card key={n.id} className="flex flex-col">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Badge>{n.category}</Badge>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6b7f8c]"><Eye size={14} /> {n.views || 0}</span>
            </div>
            <h3 className="font-semibold leading-snug text-[#0c4a6e]">{n.title}</h3>
            <p className="mt-2 flex-1 text-[13px] leading-5 text-[#57707f]">{n.excerpt}</p>
            <p className="mt-3 text-xs font-semibold text-[#0ea5e9]">{n.date}</p>
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => setModal({ mode: 'edit', row: n })} className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-200">Edit</button>
              <button type="button" onClick={() => { if (window.confirm('Hapus berita ini?')) remove(n.id); }} className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200">Hapus</button>
            </div>
          </Card>
        ))}
        {rows.length === 0 && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada berita. Tekan Tulis Berita untuk membuat berita baru.</Card>}
      </div>
      {modal && (
        <CrudModal title={(modal.mode === 'add' ? 'Tulis' : 'Edit') + ' Berita'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={(v) => { if (modal.mode === 'add') add(v); else update(modal.row.id, v); setModal(null); }} />
      )}
    </div>
  );
}

export function ActivitiesPage() {
  const { rows, add, update, remove, reset } = useCollection('activities', seedActivities);
  return (
    <div>
      <PageHeader title="Informasi Kegiatan Sekolah" subtitle="Agenda kegiatan sekolah yang akan datang untuk seluruh warga sekolah." />
      <DataTable
        searchPlaceholder="Cari kegiatan atau tempat…"
        title="Kegiatan"
        addLabel="Tambah Kegiatan"
        fields={[
          { key: 'title', label: 'Nama Kegiatan', required: true, full: true },
          { key: 'date', label: 'Tanggal' },
          { key: 'place', label: 'Tempat' },
          { key: 'category', label: 'Kategori', type: 'select', options: ['Olahraga', 'Seni', 'Edukasi', 'Keagamaan', 'Akademik'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove} onReset={reset}
        columns={[
          { key: 'title', label: 'Kegiatan' }, { key: 'date', label: 'Tanggal' }, { key: 'place', label: 'Tempat' },
          { key: 'category', label: 'Kategori', render: (v) => <Badge>{v}</Badge> },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function NotificationsPage() {
  const { rows, add, update, remove, reset } = useCollection('notifications', seedNotifications);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Notifikasi', required: true, full: true },
    { key: 'message', label: 'Isi Pesan', type: 'textarea', full: true },
    { key: 'time', label: 'Waktu', placeholder: 'Baru saja' },
    { key: 'target', label: 'Untuk', type: 'select', options: ['Umum', 'Orang Tua', 'Siswa', 'Guru', 'Admin'] },
  ];
  const markAllRead = () => rows.forEach((n) => update(n.id, { read: true }));
  return (
    <div>
      <PageHeader title="Notifikasi" subtitle="Pemberitahuan sistem untuk admin, guru, siswa, dan orang tua." actionLabel="Tandai Semua Dibaca" onAction={markAllRead} />
      <div className="mb-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => setModal({ mode: 'add', row: {} })} className="rounded-full bg-[#0ea5e9] px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#0284c7]">Tambah Notifikasi</button>
        <button type="button" onClick={() => { if (window.confirm('Kembalikan data contoh awal? Perubahan Anda akan hilang.')) reset(); }} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Contoh awal</button>
      </div>
      <div className="space-y-3">
        {rows.map((n) => (
          <Card key={n.id} className={`flex gap-3 ${n.read ? '' : 'border-[#6ee7b7] bg-[#f0f9ff]'}`}>
            <span className={`mt-1 h-3 w-3 shrink-0 rounded-full ${n.read ? 'bg-slate-300' : 'bg-[#0ea5e9]'}`} />
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-[#0c4a6e]">{n.title}</h3>
                <span className="inline-flex items-center gap-2">
                  <Badge>{n.target}</Badge>
                  {!n.read && <button type="button" onClick={() => update(n.id, { read: true })} className="rounded-full bg-[#0ea5e9] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#0284c7]">Tandai dibaca</button>}
                  <button type="button" onClick={() => setModal({ mode: 'edit', row: n })} className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200">Edit</button>
                  <button type="button" onClick={() => { if (window.confirm('Hapus notifikasi ini?')) remove(n.id); }} className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200">Hapus</button>
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-5 text-[#57707f]">{n.message}</p>
              <p className="mt-1 text-xs font-semibold text-[#0ea5e9]">{n.time} {n.read ? '· Sudah dibaca' : '· Belum dibaca'}</p>
            </div>
          </Card>
        ))}
        {rows.length === 0 && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada notifikasi.</Card>}
      </div>
      {modal && (
        <CrudModal title={(modal.mode === 'add' ? 'Tambah' : 'Edit') + ' Notifikasi'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={(v) => { if (modal.mode === 'add') { add({ ...v, read: false }); } else update(modal.row.id, v); setModal(null); }} />
      )}
    </div>
  );
}

export function ParentInfoPage() {
  const { rows, add, update, remove, reset } = useCollection('parentInfo', seedParentInfo);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Info', required: true, full: true },
    { key: 'date', label: 'Tanggal' },
    { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'Pembayaran', 'Parenting', 'Kegiatan', 'Umum'] },
    { key: 'excerpt', label: 'Isi Info', type: 'textarea', full: true },
  ];
  return (
    <div>
      <PageHeader title="Informasi untuk Orang Tua" subtitle="Informasi khusus orang tua dan wali siswa: hasil belajar, pembayaran, dan pembinaan anak di rumah." actionLabel="Buat Info Orang Tua" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
        <button type="button" onClick={() => { if (window.confirm('Kembalikan data contoh awal? Perubahan Anda akan hilang.')) reset(); }} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Contoh awal</button>
      </div>
      <Card><InfoList items={rows} fields={fields} title="Info Orang Tua" onEdit={update} onDelete={remove} /></Card>
      {modal && (
        <CrudModal title="Buat Info Orang Tua" fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={(v) => { add(v); setModal(null); }} />
      )}
    </div>
  );
}
