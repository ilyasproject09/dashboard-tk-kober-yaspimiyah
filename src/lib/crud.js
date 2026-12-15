import { useDeleteCollectionMutation, useCollectionQuery, useSaveCollectionMutation, markCrudResultHandled } from '../app/store';
import { store } from '../app/store';
import { showNotice } from '../app/popupSlice';
export * from './crudApi';

export function useCollection(key, seed) {
  void seed;
  const { data, isLoading, error: queryError } = useCollectionQuery(key);
  const [saveRowMut, saveState] = useSaveCollectionMutation();
  const [deleteRowMut, deleteState] = useDeleteCollectionMutation();
  const rows = data || [];
  const error = queryError ? (queryError.data || queryError.error || 'Gagal memuat data.') : '';
  const loading = Boolean(isLoading);
  const saving = Boolean(saveState.isLoading || deleteState.isLoading);

  const wrap = async (fn, pesanGagal, pesanBerhasil) => {
    try {
      const res = await fn();
      if (res.error) throw new Error(res.error.data || pesanGagal);
      store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: pesanBerhasil }));
      return true;
    } catch (e) {
      const text = String(e.message || e);
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: `${pesanGagal}.\nAlasan: ${text}` }));
      return false;
    }
  };
  void markCrudResultHandled;
  const add = (row) => wrap(() => saveRowMut({ key, id: null, values: row }), 'Data gagal ditambahkan', 'Data berhasil ditambahkan.');
  const update = (id, patch) => wrap(() => saveRowMut({ key, id, values: patch }), 'Perubahan gagal disimpan', 'Perubahan berhasil disimpan.');
  const remove = (id) => wrap(() => deleteRowMut({ key, id }), 'Data gagal dihapus', 'Data berhasil dihapus.');

  return { rows, setRows: () => {}, add, update, remove, loading, saving, error };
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
