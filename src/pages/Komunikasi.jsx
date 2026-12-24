import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Eye } from 'lucide-react';
import { useCollection } from '../lib/crud';
import {
  activities as seedActivities, announcements as seedAnnouncements, news as seedNews,
  notifications as seedNotifications, parentInfo as seedParentInfo,
  studentAttendance as seedStudentAttendance, teacherAttendance as seedTeacherAttendance,
} from '../data/dummy';
import { activeYearRange, missingAttendanceDates } from '../lib/attendance';
import { Badge, Card, CrudModal, DataTable, InfoList, PageHeader, SkeletonList } from '../components/ui';
import { store } from '../app/store';
import { confirmWithStore } from '../app/popupSlice';

const confirmHapus = async (pesan) => {
  const ok = await confirmWithStore(store, { title: 'Hapus Data', message: pesan, confirmLabel: 'Ya, Hapus' });
  return ok;
};

export function AnnouncementsPage() {
  const { rows, add, update, remove, loading: loadingAnnouncements, saving: savingAnnouncements } = useCollection('announcements', seedAnnouncements);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Pengumuman', required: true, full: true },
    { key: 'date', label: 'Tanggal' },
    { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'PPDB', 'Ujian', 'Umum', 'Kegiatan'] },
    { key: 'excerpt', label: 'Isi Pengumuman', type: 'textarea', full: true },
  ];
  return (
    <div>
      <PageHeader title="Pengumuman Sekolah" subtitle="Pengumuman resmi sekolah." actionLabel="Buat Pengumuman" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
      </div>
      <Card>
        <InfoList saving={savingAnnouncements} loading={loadingAnnouncements} items={rows} fields={fields} title="Pengumuman" onEdit={update} onDelete={remove} />
      </Card>
      {modal && (
        <CrudModal saving={savingAnnouncements} title="Buat Pengumuman" fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={async (v) => { const ok = await add(v); if (ok !== false) setModal(null); }} />
      )}
    </div>
  );
}

export function NewsPage() {
  const { rows, add, update, remove, loading: loadingNews, saving: savingNews } = useCollection('news', seedNews);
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
      <PageHeader title="Berita Sekolah" subtitle="Berita dan prestasi sekolah." actionLabel="Tulis Berita" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
      </div>
      {loadingNews ? <SkeletonList rows={3} /> : (<div className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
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
              <button type="button" onClick={async () => { if (await confirmHapus('Hapus berita ini? Tindakan ini tidak bisa dibatalkan.')) remove(n.id); }} className="rounded-full bg-red-100 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-200">Hapus</button>
            </div>
          </Card>
        ))}
        {rows.length === 0 && !loadingNews && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada berita. Tekan Tulis Berita untuk membuat berita baru.</Card>}
      </div>)}
      {modal && (
        <CrudModal saving={savingNews} title={(modal.mode === 'add' ? 'Tulis' : 'Edit') + ' Berita'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={async (v) => { const ok = modal.mode === 'add' ? await add(v) : await update(modal.row.id, v); if (ok !== false) setModal(null); }} />
      )}
    </div>
  );
}

export function ActivitiesPage() {
  const { rows, add, update, remove, loading: loadingActivities, saving: savingActivities } = useCollection('activities', seedActivities);
  return (
    <div>
      <PageHeader title="Kegiatan Sekolah" subtitle="Agenda mendatang." />
      <DataTable saving={savingActivities} loading={loadingActivities}
        searchPlaceholder="Cari kegiatan atau tempat…"
        title="Kegiatan"
        addLabel="Tambah Kegiatan"
        fields={[
          { key: 'title', label: 'Nama Kegiatan', required: true, full: true },
          { key: 'date', label: 'Tanggal', type: 'date' },
          { key: 'place', label: 'Tempat' },
          { key: 'category', label: 'Kategori', type: 'select', options: ['Olahraga', 'Seni', 'Edukasi', 'Keagamaan', 'Akademik'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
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
  const { rows, add, update, remove, loading: loadingNotifications, saving: savingNotifications } = useCollection('notifications', seedNotifications);
  const { rows: studentAttendance } = useCollection('studentAttendance', seedStudentAttendance);
  const { rows: teacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: years } = useCollection('academicYears', []);
  const { rows: classes } = useCollection('classes', []);
  const yearRange = activeYearRange(years);
  const missing = useMemo(() => missingAttendanceDates({ studentAttendance, teacherAttendance, classes, range: yearRange }), [studentAttendance, teacherAttendance, classes, yearRange?.start, yearRange?.end]);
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
      <PageHeader title="Notifikasi" subtitle="Pemberitahuan sistem." actionLabel="Tandai Dibaca" onAction={markAllRead} />
      <div className="mb-3 flex flex-wrap justify-end gap-2">
        <button type="button" onClick={() => setModal({ mode: 'add', row: {} })} className="rounded-full bg-[#0ea5e9] px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#0284c7]">Tambah Notifikasi</button>
      </div>
      {missing.length > 0 && (
        <Card className="mb-3 border-amber-200 bg-amber-50">
          <h2 className="flex items-center gap-2 font-semibold text-amber-800"><Bell size={18} /> Absensi belum diisi</h2>
          <div className="mt-3 space-y-2">
            {missing.map((it) => (
              <div key={it.date} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-white/70 px-3 py-2">
                <p className="text-[13px] font-semibold text-amber-800">{it.label}</p>
                <span className="flex flex-wrap items-center gap-2">
                  {it.missing.map((m) => (
                    <Link key={m.label} to={m.kind === 'teacher' ? '/akademik/absensi-guru' : '/akademik/absensi-siswa'} className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200">{m.label}</Link>
                  ))}
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}
      {loadingNotifications ? <SkeletonList rows={3} /> : (<div className="space-y-3">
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
                  <button type="button" onClick={async () => { if (await confirmHapus('Hapus notifikasi ini? Tindakan ini tidak bisa dibatalkan.')) remove(n.id); }} className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200">Hapus</button>
                </span>
              </div>
              <p className="mt-1 text-[13px] leading-5 text-[#57707f]">{n.message}</p>
              <p className="mt-1 text-xs font-semibold text-[#0ea5e9]">{n.time} {n.read ? '· Sudah dibaca' : '· Belum dibaca'}</p>
            </div>
          </Card>
        ))}
        {rows.length === 0 && !loadingNotifications && <Card className="text-center text-sm font-medium text-[#6b7f8c]">Belum ada notifikasi.</Card>}
      </div>)}
      {modal && (
        <CrudModal saving={savingNotifications} title={(modal.mode === 'add' ? 'Tambah' : 'Edit') + ' Notifikasi'} fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={async (v) => { const ok = modal.mode === 'add' ? await add({ ...v, read: false }) : await update(modal.row.id, v); if (ok !== false) setModal(null); }} />
      )}
    </div>
  );
}

export function ParentInfoPage() {
  const { rows, add, update, remove, loading: loadingParentInfo, saving: savingParentInfo } = useCollection('parentInfo', seedParentInfo);
  const [modal, setModal] = useState(null);
  const fields = [
    { key: 'title', label: 'Judul Info', required: true, full: true },
    { key: 'date', label: 'Tanggal' },
    { key: 'category', label: 'Kategori', type: 'select', options: ['Akademik', 'Pembayaran', 'Parenting', 'Kegiatan', 'Umum'] },
    { key: 'excerpt', label: 'Isi Info', type: 'textarea', full: true },
  ];
  return (
    <div>
      <PageHeader title="Info Orang Tua" subtitle="Info khusus orang tua siswa." actionLabel="Buat Info Orang Tua" onAction={() => setModal({ mode: 'add', row: {} })} />
      <div className="mb-3 flex justify-end">
      </div>
      <Card><InfoList saving={savingParentInfo} loading={loadingParentInfo} items={rows} fields={fields} title="Info Orang Tua" onEdit={update} onDelete={remove} /></Card>
      {modal && (
        <CrudModal saving={savingParentInfo} title="Buat Info Orang Tua" fields={fields} initial={modal.row} onClose={() => setModal(null)} onSave={async (v) => { const ok = await add(v); if (ok !== false) setModal(null); }} />
      )}
    </div>
  );
}
