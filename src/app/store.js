import { configureStore } from '@reduxjs/toolkit';

// API cache generik. Setiap koleksi memakai satu endpoint yang sama
// dengan argumen berupa nama koleksi, misalnya 'students' atau 'teachers'.
// Data hasil query disimpan RTK Query, jadi pindah halaman tidak memuat ulang.
import { createApi } from '@reduxjs/toolkit/query/react';
import { loadRows, saveRow, deleteRow, saveStudentAttendance, saveTeacherAttendance, deleteStudentAttendance, deleteTeacherAttendance, updateStudentAttendanceDetail, updateTeacherAttendanceRow } from '../lib/crudApi';
import popupReducer, { setLoading, showNotice } from './popupSlice';

export const crudApi = createApi({
  reducerPath: 'crudApi',
  keepUnusedDataFor: 300,
  endpoints: (build) => ({
    collection: build.query({
      async queryFn(key) {
        try {
          return { data: await loadRows(key) };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal memuat data.' } };
        }
      },
      providesTags: (result, error, key) => [{ type: 'Collection', id: key }],
    }),
    saveCollection: build.mutation({
      queryFn: async ({ key, id, values }) => {
        try {
          await saveRow(key, id, values);
          return { data: { ok: true } };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal menyimpan data.' } };
        }
      },
      invalidatesTags: (result, error, arg) => {
        const tags = [{ type: 'Collection', id: arg.key }];
        if (arg.key === 'students') tags.push({ type: 'Collection', id: 'parents' }, { type: 'Collection', id: 'classes' });
        return tags;
      },
    }),
    saveAttendance: build.mutation({
      queryFn: async (arg) => {
        try {
          if (arg.kind === 'student') await saveStudentAttendance(arg);
          else await saveTeacherAttendance(arg);
          return { data: { ok: true } };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal menyimpan absensi.' } };
        }
      },
      invalidatesTags: (result, error, arg) => (arg.tags || []).map((id) => ({ type: 'Collection', id })),
    }),
    deleteAttendance: build.mutation({
      queryFn: async (arg) => {
        try {
          if (arg.kind === 'student') await deleteStudentAttendance(arg);
          else await deleteTeacherAttendance(arg);
          return { data: { ok: true } };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal menghapus absensi.' } };
        }
      },
      invalidatesTags: (result, error, arg) => (arg.tags || []).map((id) => ({ type: 'Collection', id })),
    }),
    editAttendance: build.mutation({
      queryFn: async (arg) => {
        try {
          if (arg.kind === 'studentDetail') await updateStudentAttendanceDetail(arg);
          else await updateTeacherAttendanceRow(arg);
          return { data: { ok: true } };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal menyimpan perubahan absensi.' } };
        }
      },
      invalidatesTags: (result, error, arg) => (arg.tags || []).map((id) => ({ type: 'Collection', id })),
    }),
    deleteCollection: build.mutation({
      queryFn: async ({ key, id }) => {
        try {
          await deleteRow(key, id);
          return { data: { ok: true } };
        } catch (e) {
          return { error: { status: 'FETCH_ERROR', data: e.message || 'Gagal menghapus data.' } };
        }
      },
      invalidatesTags: (result, error, arg) => {
        const tags = [{ type: 'Collection', id: arg.key }];
        if (arg.key === 'students') tags.push({ type: 'Collection', id: 'parents' }, { type: 'Collection', id: 'classes' });
        return tags;
      },
    }),
  }),
});

export const { useCollectionQuery, useSaveCollectionMutation, useDeleteCollectionMutation, useSaveAttendanceMutation, useDeleteAttendanceMutation, useEditAttendanceMutation } = crudApi;

// Semua proses yang berjalan ke database dicatat di sini, supaya overlay
// loading tampil selama masih ada proses yang belum selesai.
const seenErrors = new Set();
const activeOps = new Map(); // id -> label loading

function currentLabel() {
  let label = 'Memuat data...';
  for (const value of activeOps.values()) label = value;
  return label;
}

function patchLoading(storeApi) {
  const show = activeOps.size > 0;
  storeApi.dispatch(setLoading(show ? { label: currentLabel() } : false));
}

// Jalankan proses async di luar RTK Query (mis. reset data, patenkan tahun
// ajaran, login/logout) sambil menampilkan overlay loading global.
export async function withGlobalLoading(label, fn) {
  const id = Symbol(label || 'loading');
  activeOps.set(id, label || 'Memuat data...');
  patchLoading(store);
  try {
    return await fn();
  } finally {
    activeOps.delete(id);
    patchLoading(store);
  }
}

function showErrorOnce(store, message, title = 'Terjadi Kesalahan') {
  const text = String(message || 'Gagal memuat data.');
  const dedupKey = title + '|' + text;
  if (seenErrors.has(dedupKey)) return;
  seenErrors.add(dedupKey);
  store.dispatch(showNotice({ kind: 'error', title, message: text }));
  setTimeout(() => seenErrors.delete(dedupKey), 8000);
}

// Popup hasil CRUD ada di lib/crud.js (sukses/gagal). Di store hanya tangani
// kegagalan yang tidak lewat useCollection, supaya tidak dobel.
const crudResultHandled = new Set();
export function markCrudResultHandled(requestId) {
  if (!requestId) return;
  crudResultHandled.add(requestId);
  setTimeout(() => crudResultHandled.delete(requestId), 10000);
}

// Label loading untuk tiap jenis proses.
const MUTATION_LOADS = [
  [crudApi.endpoints.saveCollection, 'Menyimpan data...'],
  [crudApi.endpoints.deleteCollection, 'Menghapus data...'],
  [crudApi.endpoints.saveAttendance, 'Menyimpan absensi...'],
  [crudApi.endpoints.deleteAttendance, 'Menghapus absensi...'],
  [crudApi.endpoints.editAttendance, 'Menyimpan perubahan absensi...'],
];

const popupMiddleware = (storeApi) => (next) => (action) => {
  const result = next(action);
  try {
    const queryPending = crudApi.endpoints.collection.matchPending.match(action);
    const queryDone = crudApi.endpoints.collection.matchFulfilled.match(action) || crudApi.endpoints.collection.matchRejected.match(action);
    if (queryPending || queryDone) {
      const arg = action.meta?.arg?.originalArgs;
      const key = arg !== undefined ? 'query:' + JSON.stringify(arg) : '';
      if (key) {
        if (queryPending) activeOps.set(key, 'Memuat data...');
        else activeOps.delete(key);
      }
      patchLoading(storeApi);
    }
    if (crudApi.endpoints.collection.matchRejected.match(action)) {
      showErrorOnce(storeApi, action.payload?.data || action.payload?.error || action.error?.message || 'Gagal memuat data.');
    }

    for (const [endpoint, label] of MUTATION_LOADS) {
      const requestId = action.meta?.requestId;
      if (requestId && endpoint.matchPending.match(action)) {
        activeOps.set('mut:' + requestId, label);
        patchLoading(storeApi);
      } else if (requestId && (endpoint.matchFulfilled.match(action) || endpoint.matchRejected.match(action))) {
        activeOps.delete('mut:' + requestId);
        patchLoading(storeApi);
      }
    }

    const saveOrDeleteRejected = crudApi.endpoints.saveCollection.matchRejected.match(action) || crudApi.endpoints.deleteCollection.matchRejected.match(action);
    if (saveOrDeleteRejected) {
      const requestId = action.meta?.requestId;
      if (requestId && crudResultHandled.has(requestId)) {
        crudResultHandled.delete(requestId);
      } else {
        const isDelete = crudApi.endpoints.deleteCollection.matchRejected.match(action);
        const reason = action.payload?.data || action.payload?.error || action.error?.message || 'Tidak diketahui.';
        const orig = action.meta?.arg?.originalArgs;
        const label = isDelete ? 'Data gagal dihapus' : orig?.id ? 'Perubahan gagal disimpan' : 'Data gagal ditambahkan';
        showErrorOnce(storeApi, `${label}.\nAlasan: ${reason}`, 'Gagal');
      }
    }
  } catch { /* abaikan */ }
  return result;
};

export const store = configureStore({
  reducer: {
    [crudApi.reducerPath]: crudApi.reducer,
    popup: popupReducer,
  },
  middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(crudApi.middleware, popupMiddleware),
});

export default store;
