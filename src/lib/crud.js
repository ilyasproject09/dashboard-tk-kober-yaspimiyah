import { useEffect, useState } from 'react';

const PREFIX = 'tk-v2-';

// Data awal sengaja dikosongkan. Data contoh di src/data/dummy.js tetap ada
// dan bisa ditampilkan lewat tombol "Contoh awal" (reset) di tiap halaman.
export const PAKAI_DATA_DUMMY = false;

function load(key, seed) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* abaikan, pakai data awal */ }
  return PAKAI_DATA_DUMMY ? (seed || []) : [];
}

export function useCollection(key, seed) {
  const [rows, setRows] = useState(() => load(key, seed));

  useEffect(() => {
    try { localStorage.setItem(PREFIX + key, JSON.stringify(rows)); } catch { /* penyimpanan penuh */ }
  }, [key, rows]);

  const add = (row) => {
    const id = row.id || `${key}-${Date.now()}`;
    setRows((prev) => [{ ...row, id }, ...prev]);
    return id;
  };

  const update = (id, patch) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const remove = (id) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  };

  const reset = () => setRows(seed || []);

  return { rows, setRows, add, update, remove, reset };
}

export function readCollection(key, seed) {
  return load(key, seed);
}

export function downloadText(filename, text, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function rowsToCsv(rows, columns) {
  const esc = (v) => {
    const s = v === undefined || v === null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
  };
  const head = columns.map((c) => esc(c.label)).join(',');
  const body = rows.map((r) => columns.map((c) => esc(r[c.key])).join(',')).join('\n');
  return '\uFEFF' + head + '\n' + body;
}
