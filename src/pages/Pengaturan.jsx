import { useEffect, useMemo, useRef, useState } from 'react';
import { DatabaseBackup, RotateCcw, Save, Upload } from 'lucide-react';
import { downloadText, useCollection, resetAllData, getDevMode, setDevMode, exportBackupData, restoreBackupData } from '../lib/crud';
import { academicYears as seedYears } from '../data/dummy';
import { Badge, Card, PageHeader, SkeletonBox } from '../components/ui';
import { store, crudApi, withGlobalLoading } from '../app/store';
import { confirmWithStore, showNotice } from '../app/popupSlice';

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
  const [resetting, setResetting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const fileInputRef = useRef(null);
  const { rows: years, loadingYears } = useCollection('academicYears', seedYears);

  useEffect(() => {
    getDevMode().then((v) => setValues((prev) => ({ ...prev, devMode: v ? 'Aktif' : 'Mati' }))).catch(() => {});
  }, []);

  const defaults = useMemo(() => ({
    schoolName: '', npsn: '', address: '', phone: '', email: '',
    headmaster: '', activeYear: '', activeSemester: '',
    backupAuto: 'Mati', maintenance: 'Mati', allowPpdb: 'Mati', devMode: 'Mati',
  }), []);

  const [values, setValues] = useState(() => ({ ...defaults, ...loadSettings() }));
  const set = (key, v) => { setValues((prev) => ({ ...prev, [key]: v })); setSaved(false); };

  const save = async (e) => {
    e.preventDefault();
    try { localStorage.setItem(KEY, JSON.stringify(values)); } catch { /* abaikan */ }
    try {
      await withGlobalLoading('Menyimpan pengaturan...', () => setDevMode(values.devMode === 'Aktif'));
    } catch (err) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Gagal menyimpan mode pengembangan.\nAlasan: ' + (err.message || err) }));
      return;
    }
    setSaved(true);
  };

  const backup = async () => {
    try {
      const data = await withGlobalLoading('Menyiapkan backup...', () => exportBackupData());
      // Pengaturan di browser ikut disimpan agar bisa dipulihkan juga.
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tk-') && !(k in data)) {
          try { data[k] = JSON.parse(localStorage.getItem(k)); } catch { data[k] = localStorage.getItem(k); }
        }
      }
      downloadText('backup-tk-' + new Date().toISOString().slice(0, 10) + '.json', JSON.stringify({ tanggal: new Date().toISOString(), data }, null, 2), 'application/json;charset=utf-8');
      store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'File backup berhasil diunduh.' }));
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Gagal membuat backup.\nAlasan: ' + (e.message || e) }));
    }
  };

  const restoreBackup = async (file) => {
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const data = parsed && typeof parsed === 'object' ? (parsed.data || parsed) : null;
      if (!data || typeof data !== 'object') throw new Error('Format file backup tidak dikenali.');
      const keys = Object.keys(data).filter((k) => k.startsWith('tk-') && (Array.isArray(data[k]) ? data[k].length > 0 : Boolean(data[k])));
      if (keys.length === 0) throw new Error('File backup tidak berisi data yang bisa dipulihkan.');
      const ok = await confirmWithStore(store, {
        title: 'Pulihkan Data Backup',
        message: `Pulihkan data dari ${keys.length} bagian file backup ke database? Data dengan ID sama akan ditimpa.`,
        confirmLabel: 'Ya, Pulihkan',
      });
      if (!ok) return;
      const restored = await withGlobalLoading('Memulihkan backup...', () => restoreBackupData(data));
      if (data[KEY]) {
        try {
          localStorage.setItem(KEY, typeof data[KEY] === 'string' ? data[KEY] : JSON.stringify(data[KEY]));
          setValues({ ...defaults, ...JSON.parse(localStorage.getItem(KEY)) });
        } catch { /* abaikan */ }
      }
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection' }]));
      store.dispatch(showNotice({
        kind: 'success',
        title: 'Berhasil',
        message: restored > 0 ? `Data backup berhasil dipulihkan (${restored} baris).` : 'Data backup berhasil dipulihkan.',
      }));
      setSaved(false);
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Gagal memulihkan backup.\nAlasan: ' + (e.message || e) }));
    } finally {
      setRestoring(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const resetAll = async () => {
    const ok = await confirmWithStore(store, {
      title: 'Reset Data Database',
      message: 'Hapus SEMUA data di database? Tahun ajaran, absensi, nilai, rapor, siswa, guru, dan data lain ikut terhapus. Data kelas ikut terhapus (kelas dibuat otomatis saat siswa ditambahkan); akun login tidak ikut terhapus. Tindakan ini tidak bisa dibatalkan.',
      confirmLabel: 'Ya, Reset Data',
    });
    if (!ok) return;
    setResetting(true);
    try {
      await withGlobalLoading('Mereset data...', () => resetAllData());
      Object.keys(localStorage).filter((k) => k.startsWith('tk-') && k !== KEY).forEach((k) => localStorage.removeItem(k));
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection' }]));
      store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Semua data database sudah dikosongkan.' }));
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Gagal mereset data.\nAlasan: ' + (e.message || e) }));
    } finally {
      setResetting(false);
    }
  };

  const tabs = ['Profil Sekolah', 'Tahun Aktif', 'Identitas', 'Backup', 'Sistem'];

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
          {tab === 'Tahun Aktif' && loadingYears ? (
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
              <p className="max-w-xl text-sm leading-6 text-[#57707f]">Unduh data sebagai JSON cadangan. Tombol Reset Data Database mengosongkan semua tabel data termasuk tahun ajaran dan isinya, termasuk data kelas; akun login tidak ikut terhapus.</p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" onClick={backup} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#0284c7]"><DatabaseBackup size={16} /> Unduh Backup</button>
                <button type="button" onClick={() => fileInputRef.current?.click()} disabled={restoring} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff] disabled:cursor-not-allowed disabled:opacity-60"><Upload size={16} /> {restoring ? 'Memulihkan...' : 'Unggah Backup'}</button>
                <button type="button" onClick={resetAll} disabled={resetting} className="inline-flex items-center gap-2 rounded-full bg-red-100 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-60"><RotateCcw size={16} /> {resetting ? 'Mereset Data...' : 'Reset Data Database'}</button>
              </div>
              <input ref={fileInputRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => restoreBackup(e.target.files?.[0])} />
            </div>
          )}

          {tab === 'Sistem' && (
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
              {[
                ['backupAuto', 'Cadangan Otomatis'], ['allowPpdb', 'Pendaftaran PPDB Dibuka'], ['maintenance', 'Mode Perawatan'],
                ['devMode', 'Mode Pengembangan'],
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
