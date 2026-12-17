import { createPortal } from 'react-dom';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { isoDateValue } from '../lib/crud';
import { store } from '../app/store';
import { confirmWithStore } from '../app/popupSlice';

export function Card({ children, className = '' }) {
  return <section className={`animate-rise rounded border border-[#e0f2fe] bg-white p-3 shadow-[0_10px_30px_-18px_rgba(20,83,45,0.35)] transition hover:shadow-[0_14px_36px_-18px_rgba(20,83,45,0.45)] sm:rounded-lg sm:p-5 ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 sm:mb-5 sm:gap-3">
      <div className="min-w-0">
        <h1 className="truncate text-lg font-semibold tracking-tight text-[#0c4a6e] md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-0.5 hidden max-w-2xl truncate text-[13px] text-[#6b7f8c] sm:block">{subtitle}</p>}
      </div>
      {actionLabel && (
        <button onClick={onAction} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-[#0284c7]">
          <Plus size={17} /> {actionLabel}
        </button>
      )}
    </div>
  );
}

export function Badge({ children, tone = 'green' }) {
  const tones = {
    green: 'bg-[#e0f2fe] text-[#0369a1]',
    yellow: 'bg-amber-100 text-amber-800',
    red: 'bg-red-100 text-red-700',
    blue: 'bg-sky-100 text-sky-700',
    gray: 'bg-slate-100 text-slate-600',
  };
  return <span className={`inline-flex max-w-full items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] leading-4 font-semibold ${tones[tone] || tones.green}`}>{children}</span>;
}

export function statusTone(status) {
  if (!status) return 'gray';
  const s = String(status).toLowerCase();
  if (String(status) === 'Hadir') return 'green';
  if (s.includes('lunas') || s.includes('aktif') || s.includes('terbit') || s.includes('berhasil') || s.includes('diterima') || s.includes('selesai') || s.includes('terdaftar')) return 'green';
  if (s.includes('belum') || s.includes('proses') || s.includes('verifikasi') || s.includes('seleksi') || s.includes('sakit')) return 'yellow';
  if (s.includes('tempo') || s.includes('izin') || s.includes('nonaktif') || s.includes('alpa')) return 'red';
  return 'blue';
}

export function SearchBox({ value, onChange, placeholder = 'Cari data…' }) {
  return (
    <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-[#e0f2fe] bg-[#f0f9ff] px-4 py-2.5 md:max-w-sm">
      <Search size={17} className="shrink-0 text-[#0ea5e9]" />
      <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="w-full bg-transparent text-[13px] font-medium text-[#0c4a6e] outline-none placeholder:text-[#8aa396]" />
    </label>
  );
}

const inputCls = 'w-full rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2.5 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white sm:rounded-md';
const inputErrCls = 'border-red-400 bg-red-50 focus:border-red-500';
const labelCls = 'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]';

const isEmptyVal = (v) => v === undefined || v === null || (typeof v === 'string' && v.trim() === '');

function validateField(f, raw) {
  const v = typeof raw === 'string' ? raw.trim() : raw;
  if (isEmptyVal(v)) return f.required ? `${f.label} wajib diisi.` : '';
  const keyLabel = `${f.key || ''} ${f.label || ''}`;
  if (f.type === 'tel' || /phone|telepon/i.test(keyLabel)) {
    const digits = String(v).replace(/[^0-9]/g, '');
    if (!/^[+0-9][0-9\s\-().]*$/.test(String(v)) || digits.length < 9 || digits.length > 15) {
      return 'Nomor telepon tidak valid. Isi 9-15 digit angka.';
    }
  }
  if (f.type === 'email' || f.key === 'email' || /^email$/i.test(f.label || '')) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v))) return 'Alamat email tidak valid.';
  }
  if (f.type === 'number') {
    const n = Number(v);
    if (!Number.isFinite(n)) return `${f.label} harus berupa angka.`;
    if (/percent|%/i.test(keyLabel) && (n < 0 || n > 100)) return `${f.label} harus 0-100.`;
    if (n < 0) return `${f.label} tidak boleh kurang dari 0.`;
  }
  if (f.key === 'amount') {
    const n = Number(String(v).replace(/[^0-9]/g, ''));
    if (!n || n <= 0) return `${f.label} harus lebih dari 0.`;
  }
  if (f.type === 'date' && Number.isNaN(new Date(`${v}T00:00:00`).getTime())) return `${f.label} tidak valid.`;
  if (f.key === 'graduated' && !/^\d{4}$/.test(String(v))) return 'Tahun lulus harus 4 digit angka.';
  return '';
}

function inferInputType(f) {
  if (['number', 'date', 'tel', 'email', 'password'].includes(f.type)) return f.type;
  if (f.key === 'email' || /^email$/i.test(f.label || '')) return 'email';
  if (/phone|telepon/i.test(`${f.key || ''} ${f.label || ''}`)) return 'tel';
  return 'text';
}

function inferInputMode(f) {
  const t = inferInputType(f);
  if (t === 'tel') return 'tel';
  if (t === 'email') return 'email';
  if (f.type === 'number' || /percent|%/i.test(`${f.key} ${f.label}`)) return 'decimal';
  if (/^(nis|nisn|nik|year|graduated)$/i.test(f.key || '') || /amount/i.test(f.key || '')) return 'numeric';
  return undefined;
}

function ScrollList({ options, value, onChange, labelKelompok }) {
  const ref = useRef(null);
  const itemPx = 36;
  const [teksKetik, setTeksKetik] = useState(null);
  useEffect(() => { setTeksKetik(null); }, [value]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const idx = options.findIndex((o) => String(o.value) === String(value));
    el.scrollTo({ top: Math.max(0, idx * itemPx - itemPx), behavior: 'instant' });
  }, [options, value]);

  const pilihDariKetik = (teks) => {
    setTeksKetik(teks);
    const k = teks.trim().toLowerCase();
    if (!k) return;
    const hit = options.find((o) => String(o.label).toLowerCase().startsWith(k) || String(o.value) === k);
    if (hit) onChange(hit.value);
  };

  return (
    <div>
      <input aria-label={labelKelompok} value={teksKetik ?? String(options.find((o) => String(o.value) === String(value))?.label ?? '')} onChange={(e) => pilihDariKetik(e.target.value)} onBlur={() => setTeksKetik(null)} className="mb-1 w-full rounded border border-[#bae6fd] bg-white px-2 py-1.5 text-center text-[13px] font-bold text-[#0c4a6e] outline-none focus:border-[#0ea5e9]" placeholder={labelKelompok} />
      <div className="relative">
        <div ref={ref} aria-label={labelKelompok} className="relative h-[108px] flex-1 snap-y snap-mandatory overflow-y-auto rounded-md border border-[#e0f2fe] bg-[#f0f9ff] [-webkit-overflow-scrolling:touch]">
          <div className="pointer-events-none sticky top-0 z-10 border-t-2 border-b-2 border-[#0284c7] bg-[#e0f2fe]/30 h-9 -mb-9" />
          <div className="py-9">
            {options.map((o) => (
              <button key={o.value} type="button" onClick={() => onChange(o.value)} className={`block h-9 w-full snap-center px-1 text-center text-[13px] ${String(o.value) === String(value) ? 'font-bold text-[#0c4a6e] bg-sky-100' : 'font-medium text-[#57707f]'}`}>{o.label}</button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function YearRangeInput({ value, onChange }) {
  const m = String(value || '').match(/^(\d{4})\s*\/\s*(\d{4})$/);
  const now = new Date().getFullYear();
  const awal = m ? Number(m[1]) : now;
  const akhir = m ? Number(m[2]) : now + 1;
  const yearOptions = useMemo(() => {
    const list = [];
    for (let y = now + 30; y >= now - 30; y--) list.push({ value: y, label: String(y) });
    if (!list.some((o) => o.value === awal)) list.push({ value: awal, label: String(awal) });
    if (!list.some((o) => o.value === akhir)) list.push({ value: akhir, label: String(akhir) });
    return list.sort((a, b) => b.value - a.value);
  }, [now, awal, akhir]);
  // Jika kolom kosong, isi otomatis dengan pilihan yang tampil agar lolos validasi wajib.
  useEffect(() => {
    if (!m) onChange(`${awal}/${akhir}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="grid grid-cols-2 gap-1.5">
      <ScrollList labelKelompok="Tahun Awal" options={yearOptions} value={awal} onChange={(y) => onChange(`${y}/${akhir}`)} />
      <ScrollList labelKelompok="Tahun Akhir" options={yearOptions} value={akhir} onChange={(y) => onChange(`${awal}/${y}`)} />
    </div>
  );
}

function DateScrollInput({ value, onChange }) {
  const iso = isoDateValue(value);
  const parts = iso ? iso.split('-') : [];
  const tahun = parts[0] ? Number(parts[0]) : new Date().getFullYear();
  const bulan = parts[1] ? Number(parts[1]) : 1;
  const hari = parts[2] ? Number(parts[2]) : 1;
  const tahunKeys = useMemo(() => {
    const now = new Date().getFullYear();
    const list = Array.from({ length: 81 }, (_, i) => now + 30 - i);
    if (!list.includes(tahun)) list.push(tahun);
    return list.sort((a, b) => b - a);
  }, [tahun]);
  const bulanKeys = useMemo(() => ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'].map((n,i)=>({value:i+1,label:n})), []);
  const hariKeys = useMemo(() => {
    const maks = new Date(tahun, bulan, 0).getDate() || 31;
    return Array.from({ length: maks }, (_, i) => ({ value: i+1, label: String(i+1) }));
  }, [tahun, bulan]);
  const hariDipilih = Math.min(hari, hariKeys.length);
  return (
    <div className="grid grid-cols-3 gap-1.5">
      <ScrollList labelKelompok="Tanggal" options={hariKeys} value={hariDipilih} onChange={(tgl) => onChange(`${tahun}-${String(bulan).padStart(2,'0')}-${String(tgl).padStart(2,'0')}`)} />
      <ScrollList labelKelompok="Bulan" options={bulanKeys} value={bulan} onChange={(bln) => onChange(`${tahun}-${String(bln).padStart(2,'0')}-${String(hariDipilih).padStart(2,'0')}`)} />
      <ScrollList labelKelompok="Tahun" options={tahunKeys.map((y)=>({value:y,label:String(y)}))} value={tahun} onChange={(thn) => onChange(`${thn}-${String(bulan).padStart(2,'0')}-${String(hariDipilih).padStart(2,'0')}`)} />
    </div>
  );
}

export function CrudModal({ title, fields, initial = {}, onClose, onSave, saving = false }) {
  const [values, setValues] = useState(() => {
    const init = { ...initial };
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    fields.forEach((f) => {
      // Kolom tanggal wajib yang belum diisi mulai dari tanggal hari ini.
      if (f.type === 'dateScroll' && f.required && !init[f.key]) init[f.key] = today;
    });
    return init;
  });
  const touchedRef = useRef({});
  const [submitted, setSubmitted] = useState(false);
  const set = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

  const errors = useMemo(() => {
    const m = {};
    fields.forEach((f) => { m[f.key] = validateField(f, values[f.key]); });
    return m;
  }, [fields, values]);
  const showError = (f) => (submitted || touchedRef.current[f.key]) && errors[f.key] ? errors[f.key] : '';

  const submit = async (e) => {
    e.preventDefault(); if (saving) return;
    setSubmitted(true); fields.forEach((f) => { touchedRef.current[f.key] = true; });
    const firstBad = fields.find((f) => errors[f.key]);
    if (firstBad) { document.getElementById(`field-${firstBad.key}`)?.focus(); return; }
    const out = { ...initial, ...values };
    fields.forEach((f) => {
      let val = out[f.key];
      if (typeof val === 'string') val = val.trim();
      if (f.type === 'number' && val !== '' && val !== undefined && val !== null) { const num = Number(String(val).replace(/[^0-9,.-]/g, '').replace(',', '.')); val = Number.isFinite(num) ? num : val; }
      if (f.key === 'amount' && typeof val === 'string') { const digits = val.replace(/[^0-9]/g, ''); val = digits ? Number(digits) : val; }
      out[f.key] = val;
    });
    await onSave(out);
  };

  return createPortal(
    <div className="animate-fade fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-[#0c4a6e]/50" onClick={saving ? undefined : onClose} />
      <form onSubmit={submit} noValidate className="animate-rise relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-lg bg-white p-5 shadow-2xl sm:rounded-lg">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0c4a6e]">{title}</h2>
          <button type="button" disabled={saving} onClick={onClose} className="rounded-full bg-[#f0f9ff] p-2 text-[#0c4a6e] disabled:opacity-60" aria-label="Tutup"><X size={17} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {fields.map((f) => {
            const err = showError(f);
            const cls = err ? `${inputCls} ${inputErrCls}` : inputCls;
            const common = { id: `field-${f.key}`, 'aria-invalid': err ? true : undefined, 'aria-describedby': err ? `err-${f.key}` : undefined, onBlur: () => { touchedRef.current[f.key] = true; }, onInvalid: (e) => { e.preventDefault(); touchedRef.current[f.key] = true; } };
            const inputType = inferInputType(f);
            const inputMode = inferInputMode(f);
            return (
            <label key={f.key} className={`block min-w-0 ${f.full ? 'col-span-2' : ''}`}>
              <span className={labelCls}>{f.label}{f.required && <span className="text-red-500" aria-hidden="true"> *</span>}</span>
              {f.type === 'select' ? (
                <select {...common} required={f.required} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className={cls}>
                  <option value="">Pilih {f.label}</option>
                  {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                            ) : f.type === 'yearRange' ? (
                <div id={`field-${f.key}`}><YearRangeInput value={values[f.key] ?? ''} onChange={(v) => { set(f.key, v); touchedRef.current[f.key] = true; }} /></div>
                            ) : f.type === 'dateScroll' ? (
                <div id={`field-${f.key}`}><DateScrollInput value={values[f.key] ?? ''} onChange={(v) => { set(f.key, v); touchedRef.current[f.key] = true; }} /></div>
                             ) : f.type === 'textarea' ? (
                <textarea {...common} required={f.required} rows={3} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className={cls} placeholder={f.placeholder || `Tulis ${f.label.toLowerCase()}…`} />
              ) : (
                <input {...common} required={f.required} inputMode={inputMode} autoComplete={inputType === 'email' ? 'email' : inputType === 'tel' ? 'tel' : 'off'} type={inputType} value={f.type === 'date' ? isoDateValue(values[f.key]) : (values[f.key] ?? '')} onChange={(e) => set(f.key, f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} className={cls} placeholder={f.placeholder || `Tulis ${f.label.toLowerCase()}…`} />
              )}
              {err && <span id={`err-${f.key}`} role="alert" className="mt-1 block text-[11px] font-semibold text-red-600">{err}</span>}
            </label>
            );
          })}
        </div>
        <div className="mt-2 text-[11px] text-[#6b7f8c]">Kolom bertanda * wajib diisi.</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" disabled={saving} onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff] disabled:opacity-60">Batal</button>
          <button disabled={saving} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7] disabled:opacity-60">{saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} {saving ? 'Memuat data...' : 'Simpan'}</button>
        </div>
      </form>
    </div>,
    document.body
  );
}

export function useCrudModal() {
  const [editing, setEditing] = useState(null);
  return {
    editing,
    openAdd: () => setEditing({ mode: 'add', row: {} }),
    openEdit: (row) => setEditing({ mode: 'edit', row }),
    close: () => setEditing(null),
  };
}

export function LoadingData({ label = 'Memuat data...' }) {
  return (
    <div role="status" aria-live="polite" className="animate-fade flex items-center gap-2 text-[13px] font-semibold text-[#0369a1]">
      <Loader2 size={15} className="animate-spin" /> {label}
    </div>
  );
}

export function SkeletonBox({ className = '' }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-sm bg-[#e0f2fe] ${className}`} />;
}

export function SkeletonLoading({ label = 'Memuat data...', rows = 5, columns = 3 }) {
  const cols = Math.max(1, columns || 1);
  return (
    <div role="status" aria-label={label} className="animate-fade overflow-hidden rounded border border-[#e0f2fe] bg-white shadow-[0_10px_30px_-18px_rgba(20,83,45,0.35)] sm:rounded-lg">
      <span className="sr-only">{label}</span>
      <div className="flex items-center justify-between gap-3 border-b border-[#e0f2fe] p-3 sm:p-4">
        <SkeletonBox className="h-9 flex-1 sm:max-w-sm" />
        <SkeletonBox className="h-7 w-24 shrink-0" />
      </div>
      <div className="overflow-x-auto [-webkit-overflow-scrolling:touch]">
        <div className="min-w-[560px] space-y-3 p-3 sm:min-w-[680px] sm:p-4">
          <div className="flex gap-3">
            {Array.from({ length: cols }).map((_, i) => <SkeletonBox key={i} className="h-8 flex-1 opacity-60" />)}
          </div>
          {Array.from({ length: rows }).map((_, r) => (
            <div key={r} className="flex items-center gap-3">
              {Array.from({ length: cols }).map((_, i) => <SkeletonBox key={i} className={`h-4 flex-1 ${i % 2 ? 'opacity-60' : ''}`} />)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function SkeletonCards({ count = 4, className = 'grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4' }) {
  return (
    <div role="status" aria-label="Memuat data..." className={`animate-fade ${className}`}>
      <span className="sr-only">Memuat data...</span>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="rounded border border-[#e0f2fe] bg-white p-4 shadow-[0_10px_30px_-18px_rgba(20,83,45,0.35)] sm:rounded-lg">
          <div className="flex items-start justify-between gap-3">
            <div className="flex-1 space-y-2">
              <SkeletonBox className="h-3 w-2/3" />
              <SkeletonBox className="h-7 w-1/2" />
              <SkeletonBox className="h-3 w-3/4 opacity-60" />
            </div>
            <SkeletonBox className="h-10 w-10 shrink-0" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SkeletonList({ rows = 3 }) {
  return (
    <div role="status" aria-label="Memuat data..." className="animate-fade space-y-3">
      <span className="sr-only">Memuat data...</span>
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="rounded-md border border-[#e0f2fe] bg-[#f0f9ff] p-4">
          <div className="flex items-center justify-between gap-2">
            <SkeletonBox className="h-4 w-1/3" />
            <SkeletonBox className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBox className="mt-3 h-3 w-full opacity-60" />
          <SkeletonBox className="mt-2 h-3 w-2/3 opacity-60" />
          <SkeletonBox className="mt-3 h-3 w-1/4" />
        </div>
      ))}
    </div>
  );
}

export function DataTable({ columns, rows, searchPlaceholder, onAdd, onEdit, onDelete, onRowEdit, rowEditLabel = 'Edit', onRowDelete, rowDeleteLabel = 'Hapus', deleteMessage = '', addLabel = 'Tambah', fields = null, title = 'Data', addButtonId = undefined, loading = false, saving = false, scrollable = true, maxHeight = 'max-h-[420px]' }) {
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => Object.values(row).join(' ').toLowerCase().includes(q));
  }, [query, rows]);

  const canCrud = Boolean(onAdd && onEdit && onDelete && fields);
  const hasRowEdit = Boolean(onRowEdit);
  const hasRowDelete = Boolean(onRowDelete);
  const actionCols = (canCrud ? 1 : 0) + (hasRowEdit ? 1 : 0) + (hasRowDelete ? 1 : 0);
  const openAdd = () => setModal({ mode: 'add', row: {} });
  const openEdit = (row) => setModal({ mode: 'edit', row });
  const save = async (values) => {
    let ok = true;
    if (modal.mode === 'add') ok = await onAdd(values);
    else ok = await onEdit(modal.row.id, values);
    if (ok !== false) setModal(null);
  };
  const askDelete = async (row) => {
    const name = row.name || row.title || row.student || row.class || row.id;
    const ok = await confirmWithStore(store, { title: 'Hapus Data', message: deleteMessage || 'Hapus data "' + name + '"? Tindakan ini tidak bisa dibatalkan.', confirmLabel: 'Ya, Hapus' });
    if (ok) await onDelete(row.id);
  };

  if (loading) return <SkeletonLoading label="Memuat data..." rows={6} columns={columns.length + actionCols} />;

  return (
    <Card className="overflow-hidden !p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0f2fe] p-3 sm:gap-3 sm:p-4">
        <SearchBox value={query} onChange={setQuery} placeholder={searchPlaceholder} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6b7f8c]">{filtered.length} data ditampilkan</span>
          {canCrud && <button id={addButtonId} type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-full bg-[#0ea5e9] px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#0284c7]"><Plus size={14} /> {addLabel}</button>}
        </div>
      </div>
      <div className={`overflow-x-auto [-webkit-overflow-scrolling:touch] ${scrollable ? `${maxHeight} overflow-y-auto` : ''}`}>
        <table className="w-full min-w-[560px] table-auto text-left text-[13px] sm:min-w-[680px]">
          <thead className={scrollable ? 'sticky top-0 z-10' : undefined}>
            <tr className="bg-[#f0f9ff] text-[10px] uppercase tracking-wide text-[#0369a1]">
              {columns.map((col) => <th key={col.key} className="bg-[#f0f9ff] px-3 py-2.5 font-semibold whitespace-nowrap">{col.label}</th>)}
              {canCrud && <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold whitespace-nowrap">Aksi</th>}
              {hasRowEdit && <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold whitespace-nowrap">Aksi</th>}
              {hasRowDelete && <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold whitespace-nowrap">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={row.id || i} style={{ animationDelay: `${Math.min(i * 28, 240)}ms` }} className="animate-row border-t border-[#f0f9ff] transition hover:bg-[#f0f9ff]">
                {columns.map((col) => (
                  <td key={col.key} className="max-w-44 px-3 py-2 align-middle text-[13px] leading-5 text-[#33523f]">
                    {col.render ? col.render(row[col.key], row) : (col.badge ? <Badge tone={statusTone(row[col.key])}>{row[col.key]}</Badge> : <span title={String(row[col.key] ?? '')} className="block truncate font-medium">{row[col.key] ?? '—'}</span>)}
                  </td>
                ))}
                {canCrud && (
                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <span className="inline-flex gap-1.5">
                      <button type="button" disabled={saving} onClick={() => openEdit(row)} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200 disabled:opacity-60">{saving ? <Loader2 size={12} className="animate-spin" /> : <Pencil size={12} />} Edit</button>
                      <button type="button" disabled={saving} onClick={() => askDelete(row)} className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200 disabled:opacity-60">{saving ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Hapus</button>
                    </span>
                  </td>
                )}
                {hasRowEdit && (
                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <button type="button" disabled={saving} onClick={() => onRowEdit(row)} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200 disabled:opacity-60"><Pencil size={12} /> {rowEditLabel}</button>
                  </td>
                )}
                {hasRowDelete && (
                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <button type="button" disabled={saving} onClick={() => onRowDelete(row)} className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200 disabled:opacity-60"><Trash2 size={12} /> {rowDeleteLabel}</button>
                  </td>
                )}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={columns.length + actionCols} className="px-4 py-10 text-center text-sm font-semibold text-[#6b7f8c]">Tidak ada data yang cocok. Coba kata pencarian lain.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <CrudModal saving={saving}
          title={(modal.mode === 'add' ? 'Tambah ' : 'Edit ') + title}
          fields={fields}
          initial={modal.row}
          onClose={() => setModal(null)}
          onSave={save}
        />
      )}
    </Card>
  );
}

export function InfoList({ items, onEdit, onDelete, fields = null, title = 'Info', loading = false, saving = false }) {
  const [modal, setModal] = useState(null);
  const canCrud = Boolean(onEdit && onDelete && fields);
  const save = async (values) => { const ok = await onEdit(modal.id, values); if (ok !== false) setModal(null); };
  const askDelete = async (item) => {
    const ok = await confirmWithStore(store, { title: 'Hapus Data', message: 'Hapus "' + (item.title || item.id) + '"? Tindakan ini tidak bisa dibatalkan.', confirmLabel: 'Ya, Hapus' });
    if (ok) await onDelete(item.id);
  };
  if (loading) return <SkeletonList rows={4} />;
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <article key={item.id || item.title} style={{ animationDelay: `${Math.min(items.indexOf(item) * 40, 280)}ms` }} className="animate-row rounded-md border border-[#e0f2fe] bg-[#f0f9ff] p-4 transition hover:shadow-[0_12px_28px_-16px_rgba(20,83,45,0.4)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[#0c4a6e]">{item.title}</h3>
            <span className="inline-flex items-center gap-2">
              {(item.category || item.status) && <Badge tone={statusTone(item.status || item.category)}>{item.status || item.category}</Badge>}
              {canCrud && (
                <>
                  <button type="button" onClick={() => setModal(item)} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"><Pencil size={12} /> Edit</button>
                  <button type="button" onClick={() => askDelete(item)} className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200"><Trash2 size={12} /> Hapus</button>
                </>
              )}
            </span>
          </div>
          {item.message && <p className="mt-1 text-[13px] leading-5 text-[#57707f]">{item.message}</p>}
          {item.excerpt && <p className="mt-1 text-[13px] leading-5 text-[#57707f]">{item.excerpt}</p>}
          <p className="mt-2 text-xs font-semibold text-[#0ea5e9]">{item.date || item.time || ''} {item.place ? `· ${item.place}` : ''} {item.target ? `· ${item.target}` : ''}</p>
        </article>
      ))}
      {items.length === 0 && <p className="rounded-md border border-dashed border-[#e0f2fe] bg-white p-6 text-center text-sm font-medium text-[#6b7f8c]">Belum ada data. Tekan tombol tambah untuk membuat data baru.</p>}
      {modal && <CrudModal saving={saving} title={'Edit ' + title} fields={fields} initial={modal} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
