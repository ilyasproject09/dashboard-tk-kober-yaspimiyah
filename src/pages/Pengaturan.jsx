import { useMemo, useState } from 'react';
import { DatabaseBackup, RotateCcw, Save } from 'lucide-react';
import { downloadText, useCollection } from '../lib/crud';
import { academicYears as seedYears, semesters as seedSemesters } from '../data/dummy';
import { Badge, Card, PageHeader, SkeletonBox } from '../components/ui';
import { store } from '../app/store';
import { confirmWithStore } from '../app/popupSlice';

const KEY = 'tk-settings';

function loadSettings() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* pakai bawaan */ }
  return {};
}

const inputCls = 'w-full rounded-md border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2.5 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white';
const labelCls = 'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]';

function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className={labelCls}>{label}</span>
      <input {...props} className={inputCls} />
    </label>
  );
}

export default function Pengaturan() {
  const [tab, setTab] = useState('Profil Sekolah');
  const [saved, setSaved] = useState(false);
  const { rows: years, loadingYears, savingAcademicYears } = useCollection('academicYears', seedYears);
  const { rows: semesters, loadingSemesters, savingSemesters } = useCollection('semesters', seedSemesters);

  const defaults = useMemo(() => ({
    schoolName: '', npsn: '', address: '', phone: '', email: '',
    headmaster: '', activeYear: '', activeSemester: '',
    backupAuto: 'Mati', maintenance: 'Mati', allowPpdb: 'Mati',
  }), []);

  const [values, setValues] = useState(() => ({ ...defaults, ...loadSettings() }));
  const set = (key, v) => { setValues((prev) => ({ ...prev, [key]: v })); setSaved(false); };

  const save = (e) => {
    e.preventDefault();
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* abaikan */ }
    setSaved(true);
  };

  const backup = () => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('tk-')) {
        try { data[k] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); }
      }
    }
    if (Object.keys(data).length <= 1) data.catatan = 'Belum ada data hasil ubahan. Data contoh dipakai.';
    downloadText('backup-tk-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ tanggal: new Date().toISOString(), data }, null, 2), 'application/json;charset=utf-8');
  };

  const resetAll = async () => {
    const ok = await confirmWithStore(store, { title: 'Hapus Semua Data', message: 'Hapus semua data di browser ini? Tindakan ini tidak bisa dibatalkan.', confirmLabel: 'Ya, Hapus Semua' });
    if (!ok) return;
    Object.keys(localStorage).filter((k) => k.startsWith('tk-')).forEach((k) => localStorage.removeItem(k));
    window.location.reload();
  };

  const tabs = ['Profil Sekolah', 'Tahun Aktif', 'Semester Aktif', 'Identitas', 'Backup', 'Sistem'];

  return (
    <div>
      <PageHeader title="Pengaturan Sistem" subtitle="Profil, periode aktif, dan sistem." />

      <div className="mb-4 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} type="button" onClick={() => setTab(t)} className={tab === t ? 'rounded-full bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>
            {t}
          </button>
        ))}
      </div>

      <form onSubmit={save}>
        <Card>
          {(tab === 'Tahun Aktif' && loadingYears) || (tab === 'Semester Aktif' && loadingSemesters) ? (
            <div role="status" aria-label="Memuat data..." className="grid grid-cols-2 gap-2.5 sm:gap-4"><span className="sr-only">Memuat data...</span><SkeletonBox className="h-11 w-full" /><SkeletonBox className="h-20 w-full" /></div>
          ) : (<>
          {tab === 'Profil Sekolah' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <Field label="Nama Sekolah" value={values.schoolName} onChange={(e) => set('schoolName', e.target.value)} />
              <Field label="NPSN" value={values.npsn} onChange={(e) => set('npsn', e.target.value)} />
              <Field label="Alamat" value={values.address} onChange={(e) => set('address', e.target.value)} />
              <Field label="Telepon" value={values.phone} onChange={(e) => set('phone', e.target.value)} />
              <Field label="Email" type="email" value={values.email} onChange={(e) => set('email', e.target.value)} />
              <Field label="Kepala Sekolah" value={values.headmaster} onChange={(e) => set('headmaster', e.target.value)} />
            </div>
          )}

          {tab === 'Tahun Aktif' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <label className="block">
                <span className={labelCls}>Tahun Ajaran Aktif</span>
                <select value={values.activeYear} onChange={(e) => set('activeYear', e.target.value)} className={inputCls}>
                  {years.map((y) => <option key={y.id} value={y.year}>{y.year}</option>)}
                </select>
              </label>
              <div className="rounded-md bg-[#f0f9ff] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Saat ini dipakai</p>
                <p className="mt-1 font-semibold text-[#0c4a6e]">Tahun ajaran {values.activeYear}</p>
                <p className="text-sm text-[#57707f]">Atur di Data Master.</p>
              </div>
            </div>
          )}

          {tab === 'Semester Aktif' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <label className="block">
                <span className={labelCls}>Semester Aktif</span>
                <select value={values.activeSemester} onChange={(e) => set('activeSemester', e.target.value)} className={inputCls}>
                  <option value="">Pilih semester</option>
                  {semesters.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </label>
              <div className="rounded-md bg-[#f0f9ff] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Saat ini dipakai</p>
                <p className="mt-1 font-semibold text-[#0c4a6e]">Semester {values.activeSemester} · {values.activeYear}</p>
                <p className="text-sm text-[#57707f]">Judul memakai periode ini.</p>
              </div>
            </div>
          )}

          {tab === 'Identitas' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              <Field label="Nama Resmi" value={values.schoolName} onChange={(e) => set('schoolName', e.target.value)} />
              <Field label="NPSN" value={values.npsn} onChange={(e) => set('npsn', e.target.value)} />
              <Field label="Alamat Resmi" value={values.address} onChange={(e) => set('address', e.target.value)} />
              <div className="rounded-md bg-[#f0f9ff] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Logo</p>
                <p className="mt-1 flex items-center gap-2 font-semibold text-[#0c4a6e]"><img src="/logo-tk.png" alt="Logo" className="school-logo h-9 w-9 bg-white object-contain p-1" /> Logo TK Kober Yaspimiyah</p>
              </div>
            </div>
          )}

          {tab === 'Backup' && (
            <div>
              <p className="max-w-xl text-sm leading-6 text-[#57707f]">Unduh data sebagai JSON cadangan.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={backup} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#0284c7]"><DatabaseBackup size={16} /> Unduh Backup</button>
                <button type="button" onClick={resetAll} className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-200"><RotateCcw size={16} /> Hapus Semua Data</button>
              </div>
            </div>
          )}

          {tab === 'Sistem' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {[
                ['backupAuto', 'Cadangan Otomatis'], ['allowPpdb', 'Pendaftaran PPDB Dibuka'], ['maintenance', 'Mode Perawatan'],
              ].map(([key, label]) => (
                <label key={key} className="block">
                  <span className={labelCls}>{label}</span>
                  <select value={values[key]} onChange={(e) => set(key, e.target.value)} className={inputCls}>
                    <option>Aktif</option><option>Mati</option>
                  </select>
                </label>
              ))}
              <div className="rounded-md bg-[#f0f9ff] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Status</p>
                <p className="mt-1"><Badge tone={values.maintenance === 'Aktif' ? 'yellow' : 'green'}>{values.maintenance === 'Aktif' ? 'Dalam perawatan' : 'Sistem normal'}</Badge></p>
              </div>
            </div>
          )}

          {tab !== 'Backup' && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7]"><Save size={16} /> Simpan Pengaturan</button>
              {saved && <span className="text-sm font-semibold text-[#0369a1]">Tersimpan di browser ini.</span>}
            </div>
          )}
          {tab === 'Backup' && saved && <p className="mt-3 text-sm font-semibold text-[#0369a1]">Tersimpan di browser ini.</p>}
          </>)}
        </Card>
      </form>
    </div>
  );
}
