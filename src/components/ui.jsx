import { useEffect, useMemo, useRef, useState } from 'react';
import { Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { isoDateValue } from '../lib/crud';

export function Card({ children, className = '' }) {
  return <section className={`rounded-3xl border border-[#e0f2fe] bg-white p-3 shadow-[0_10px_30px_-18px_rgba(20,83,45,0.35)] sm:p-5 ${className}`}>{children}</section>;
}

export function PageHeader({ title, subtitle, actionLabel, onAction }) {
  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-2 sm:mb-5 sm:gap-3">
      <div>
        <h1 className="text-lg font-semibold tracking-tight text-[#0c4a6e] md:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 max-w-2xl text-[13px] leading-5 text-[#6b7f8c]">{subtitle}</p>}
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

const inputCls = 'w-full rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2.5 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white';
const labelCls = 'mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]';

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
      <input aria-label={labelKelompok} value={teksKetik ?? String(options.find((o) => String(o.value) === String(value))?.label ?? '')} onChange={(e) => pilihDariKetik(e.target.value)} onBlur={() => setTeksKetik(null)} className="mb-1 w-full rounded-xl border border-[#bae6fd] bg-white px-2 py-1.5 text-center text-[13px] font-bold text-[#0c4a6e] outline-none focus:border-[#0ea5e9]" placeholder={labelKelompok} />
      <div className="relative">
        <div ref={ref} aria-label={labelKelompok} className="relative h-[108px] flex-1 snap-y snap-mandatory overflow-y-auto rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] [-webkit-overflow-scrolling:touch]">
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

function DateScrollInput({ value, onChange }) {
  const iso = isoDateValue(value);
  const parts = iso ? iso.split('-') : [];
  const tahun = parts[0] ? Number(parts[0]) : new Date().getFullYear();
  const bulan = parts[1] ? Number(parts[1]) : 1;
  const hari = parts[2] ? Number(parts[2]) : 1;
  const tahunKeys = useMemo(() => Array.from({ length: 51 }, (_, i) => new Date().getFullYear() - i), []);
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

export function CrudModal({ title, fields, initial = {}, onClose, onSave }) {
  const [values, setValues] = useState(initial);
  const set = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

  const submit = (e) => {
    e.preventDefault();
    onSave({ ...initial, ...values });
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-[#0c4a6e]/50" onClick={onClose} />
      <form onSubmit={submit} className="relative max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0c4a6e]">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full bg-[#f0f9ff] p-2 text-[#0c4a6e]" aria-label="Tutup"><X size={17} /></button>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
          {fields.map((f) => (
            <label key={f.key} className={`block ${f.full ? 'col-span-2' : ''}`}>
              <span className={labelCls}>{f.label}</span>
              {f.type === 'select' ? (
                <select required={f.required} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className={inputCls}>
                  <option value="">Pilih {f.label}</option>
                  {(f.options || []).map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
                            ) : f.type === 'dateScroll' ? (
                <DateScrollInput value={values[f.key] ?? ''} onChange={(v) => set(f.key, v)} />
              ) : f.type === 'textarea' ? (
                <textarea rows={3} value={values[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} className={inputCls} placeholder={f.placeholder || ''} />
              ) : (
                <input required={f.required} type={f.type === 'number' ? 'number' : f.type === 'date' ? 'date' : 'text'} value={f.type === 'date' ? isoDateValue(values[f.key]) : (values[f.key] ?? '')} onChange={(e) => set(f.key, f.type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} className={inputCls} placeholder={f.placeholder || ''} />
              )}
            </label>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Batal</button>
          <button className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7]"><Plus size={16} /> Simpan</button>
        </div>
      </form>
    </div>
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

export function DataTable({ columns, rows, searchPlaceholder, onAdd, onEdit, onDelete, addLabel = 'Tambah', fields = null, title = 'Data', addButtonId = undefined }) {
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) => Object.values(row).join(' ').toLowerCase().includes(q));
  }, [query, rows]);

  const canCrud = Boolean(onAdd && onEdit && onDelete && fields);
  const openAdd = () => setModal({ mode: 'add', row: {} });
  const openEdit = (row) => setModal({ mode: 'edit', row });
  const save = (values) => {
    if (modal.mode === 'add') onAdd(values);
    else onEdit(modal.row.id, values);
    setModal(null);
  };
  const askDelete = (row) => {
    const name = row.name || row.title || row.student || row.class || row.id;
    if (window.confirm('Hapus data "' + name + '"? Tindakan ini tidak bisa dibatalkan.')) onDelete(row.id);
  };

  return (
    <Card className="overflow-hidden !p-0">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0f2fe] p-3 sm:gap-3 sm:p-4">
        <SearchBox value={query} onChange={setQuery} placeholder={searchPlaceholder} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#6b7f8c]">{filtered.length} data ditampilkan</span>
          {canCrud && <button id={addButtonId} type="button" onClick={openAdd} className="inline-flex items-center gap-1.5 rounded-full bg-[#0ea5e9] px-3.5 py-1.5 text-xs font-semibold text-white shadow hover:bg-[#0284c7]"><Plus size={14} /> {addLabel}</button>}
        </div>
      </div>
      <div className="overflow-x-auto [-webkit-overflow-scrolling:touch]">
        <table className="w-full min-w-[560px] table-auto text-left text-[13px] sm:min-w-[680px]">
          <thead>
            <tr className="bg-[#f0f9ff] text-[10px] uppercase tracking-wide text-[#0369a1]">
              {columns.map((col) => <th key={col.key} className="px-3 py-2.5 font-semibold whitespace-nowrap">{col.label}</th>)}
              {canCrud && <th className="px-3 py-2.5 font-semibold whitespace-nowrap">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((row, i) => (
              <tr key={row.id || i} className="border-t border-[#f0f9ff] transition hover:bg-[#f0f9ff]">
                {columns.map((col) => (
                  <td key={col.key} className="max-w-44 px-3 py-2 align-middle text-[13px] leading-5 text-[#33523f]">
                    {col.render ? col.render(row[col.key], row) : (col.badge ? <Badge tone={statusTone(row[col.key])}>{row[col.key]}</Badge> : <span title={String(row[col.key] ?? '')} className="block truncate font-medium">{row[col.key] ?? '—'}</span>)}
                  </td>
                ))}
                {canCrud && (
                  <td className="px-3 py-2 align-middle whitespace-nowrap">
                    <span className="inline-flex gap-1.5">
                      <button type="button" onClick={() => openEdit(row)} className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-200"><Pencil size={12} /> Edit</button>
                      <button type="button" onClick={() => askDelete(row)} className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-200"><Trash2 size={12} /> Hapus</button>
                    </span>
                  </td>
                )}
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={columns.length + (canCrud ? 1 : 0)} className="px-4 py-10 text-center text-sm font-semibold text-[#6b7f8c]">Tidak ada data yang cocok. Coba kata pencarian lain.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {modal && (
        <CrudModal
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

export function InfoList({ items, onEdit, onDelete, fields = null, title = 'Info' }) {
  const [modal, setModal] = useState(null);
  const canCrud = Boolean(onEdit && onDelete && fields);
  const save = (values) => { onEdit(modal.id, values); setModal(null); };
  const askDelete = (item) => {
    if (window.confirm('Hapus "' + (item.title || item.id) + '"?')) onDelete(item.id);
  };
  return (
    <div className="space-y-3">
      {items.map((item) => (
        <article key={item.id || item.title} className="rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] p-4">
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
      {items.length === 0 && <p className="rounded-2xl border border-dashed border-[#e0f2fe] bg-white p-6 text-center text-sm font-medium text-[#6b7f8c]">Belum ada data. Tekan tombol tambah untuk membuat data baru.</p>}
      {modal && <CrudModal title={'Edit ' + title} fields={fields} initial={modal} onClose={() => setModal(null)} onSave={save} />}
    </div>
  );
}
