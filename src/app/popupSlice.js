import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  loading: false,
  loadingLabel: 'Memuat data...',
  notice: null,
  queue: [], // { kind: 'error'|'warning'|'confirm', title, message, confirmLabel?, onConfirm? (tidak disimpan di redux) }
};

const popupSlice = createSlice({
  name: 'popup',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = Boolean(action.payload);
      if (action.payload && typeof action.payload === 'object') {
        state.loadingLabel = action.payload.label || 'Memuat data...';
      }
    },
    showNotice: (state, action) => {
      if (!state.notice) {
        state.notice = action.payload;
      } else {
        // Confirm tidak didedup: tiap confirm harus tampil agar Promise-nya selesai.
        const isConfirm = action.payload.kind === 'confirm';
        const dup = !isConfirm && state.notice.title === action.payload.title && state.notice.message === action.payload.message;
        const queuedDup = !isConfirm && (state.queue || []).some((q) => q.title === action.payload.title && q.message === action.payload.message);
        if (!dup && !queuedDup) state.queue.push(action.payload);
      }
      state.queue = state.queue || [];
    },
    showNextNotice: (state) => {
      state.notice = (state.queue && state.queue.shift()) || null;
    },
    hideNotice: (state) => {
      state.notice = null;
    },
  },
});

export const { setLoading, showNotice, showNextNotice, hideNotice } = popupSlice.actions;
export default popupSlice.reducer;

// Helper sederhana untuk dipakai di luar komponen React (mis. crud.js).
// Confirm memakai Promise agar kode lama tetap mudah: await confirmPopup(...).
// Antrean resolver sejajar dengan antrean notice: confirm ditutup berurutan.
const confirmResolvers = [];

export function resolveConfirm(value) {
  const fn = confirmResolvers.shift();
  if (fn) fn(Boolean(value));
}

// Dipakai crud.js agar tampilkan modal tanpa import React.
export function dispatchPopup(dispatch, action) {
  dispatch(action);
}

export function confirmWithStore(store, payload) {
  return new Promise((resolve) => {
    confirmResolvers.push(resolve);
    store.dispatch(showNotice({ kind: 'confirm', ...payload }));
  });
}

export function showErrorWithStore(store, message, title = 'Terjadi Kesalahan') {
  store.dispatch(showNotice({ kind: 'error', title, message: String(message || 'Gagal memuat data.') }));
}
