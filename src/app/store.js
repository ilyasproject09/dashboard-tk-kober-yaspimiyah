import { configureStore } from '@reduxjs/toolkit';

// API cache generik. Setiap koleksi memakai satu endpoint yang sama
// dengan argumen berupa nama koleksi, misalnya 'students' atau 'teachers'.
// Data hasil query disimpan RTK Query, jadi pindah halaman tidak memuat ulang.
import { createApi } from '@reduxjs/toolkit/query/react';
import { loadRows, saveRow, deleteRow, saveStudentAttendance, saveTeacherAttendance, deleteStudentAttendance, deleteTeacherAttendance } from '../lib/crudApi';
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
        if (arg.key === 'students') tags.push({ type: 'Collection', id: 'parents' });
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
        if (arg.key === 'students') tags.push({ type: 'Collection', id: 'parents' });
        return tags;
      },
    }),
  }),
});

export const { useCollectionQuery, useSaveCollectionMutation, useDeleteCollectionMutation, useSaveAttendanceMutation, useDeleteAttendanceMutation } = crudApi;

// Popup loading hanya untuk refetch (bukan ambil pertama) dan mutation.
// Error query/mutation tampil sebagai modal. Error tidak diulang untuk pesan sama.
const seenErrors = new Set();
const activeRefetchKeys = new Set();
const activeMutationKeys = new Set();

function patchLoading(store) {
  const show = activeRefetchKeys.size > 0 || activeMutationKeys.size > 0;
  store.dispatch(setLoading(show ? { label: 'Memuat data...' } : false));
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

const popupMiddleware = (storeApi) => (next) => (action) => {
  const result = next(action);
  try {
    // Ambil pertama: tidak tampilkan popup. Refetch: tampilkan popup.
    // Query yang sama dan masih berjalan tidak dihitung dua kali.
    if (crudApi.endpoints.collection.matchPending.match(action)) {
      const key = action.meta?.arg?.originalArgs && `collection(${JSON.stringify(action.meta.arg.originalArgs)})`;
      const state = storeApi.getState();
      const hasData = Boolean(key && state?.[crudApi.reducerPath]?.queries?.[key]?.data);
      if (hasData && key) {
        activeRefetchKeys.add(key);
        patchLoading(storeApi);
      }
    }
    if (crudApi.endpoints.collection.matchFulfilled.match(action) || crudApi.endpoints.collection.matchRejected.match(action)) {
      const key = action.meta?.arg?.originalArgs && `collection(${JSON.stringify(action.meta.arg.originalArgs)})`;
      if (key) activeRefetchKeys.delete(key);
    }
    if (crudApi.endpoints.collection.matchFulfilled.match(action)) patchLoading(storeApi);
    if (crudApi.endpoints.collection.matchRejected.match(action)) {
      patchLoading(storeApi);
      showErrorOnce(storeApi, action.payload?.data || action.payload?.error || action.error?.message || 'Gagal memuat data.');
    }
    if (crudApi.endpoints.saveCollection.matchPending.match(action) || crudApi.endpoints.deleteCollection.matchPending.match(action)) {
      if (action.meta?.requestId) activeMutationKeys.add(action.meta.requestId);
      patchLoading(storeApi);
    }
    if (crudApi.endpoints.saveCollection.matchFulfilled.match(action) || crudApi.endpoints.deleteCollection.matchFulfilled.match(action)) {
      if (action.meta?.requestId) activeMutationKeys.delete(action.meta.requestId);
      patchLoading(storeApi);
    }
    if (crudApi.endpoints.saveCollection.matchRejected.match(action) || crudApi.endpoints.deleteCollection.matchRejected.match(action)) {
      if (action.meta?.requestId) activeMutationKeys.delete(action.meta.requestId);
      patchLoading(storeApi);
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
