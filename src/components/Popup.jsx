import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, CheckCircle2, Loader2, X } from 'lucide-react';
import { hideNotice, showNextNotice, resolveConfirm } from '../app/popupSlice';

export function LoadingPopup() {
  const loading = useSelector((s) => s.popup?.loading);
  const label = useSelector((s) => s.popup?.loadingLabel) || 'Memuat data...';
  if (!loading) return null;
  return (
    <div className="animate-fade fixed inset-0 z-[100] flex items-center justify-center bg-[#0c4a6e]/45 px-4" role="status" aria-live="polite">
      <div className="animate-pop flex flex-col items-center gap-3 rounded-md bg-white px-8 py-6 shadow-2xl">
        <Loader2 className="animate-spin text-[#0ea5e9]" size={36} />
        <p className="text-sm font-semibold text-[#0369a1]">{label}</p>
      </div>
    </div>
  );
}

export function NoticePopup() {
  const notice = useSelector((s) => s.popup?.notice);
  const dispatch = useDispatch();

  const close = (value) => {
    if (notice?.kind === 'confirm') resolveConfirm(value);
    dispatch(showNextNotice());
  };

  useEffect(() => {
    if (!notice) return;
    const onKey = (e) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice]);

  if (!notice) return null;

  const isConfirm = notice.kind === 'confirm';
  const isWarning = notice.kind === 'warning';
  const isSuccess = notice.kind === 'success';
  const title = notice.title || (isSuccess ? 'Berhasil' : isConfirm ? 'Konfirmasi' : isWarning ? 'Peringatan' : 'Terjadi Kesalahan');
  const Icon = isSuccess ? CheckCircle2 : isWarning || isConfirm ? AlertTriangle : AlertTriangle;
  const iconCls = isSuccess ? 'text-emerald-500' : isWarning || isConfirm ? 'text-amber-500' : 'text-red-500';

  return (
    <div className="animate-fade fixed inset-0 z-[110] flex items-end justify-center p-3 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-[#0c4a6e]/50" onClick={() => close(false)} />
      <div role="alertdialog" aria-modal="true" aria-label={title} className="animate-pop relative w-full max-w-md rounded-md bg-white p-5 shadow-2xl sm:rounded-lg">
        <div className="flex items-start gap-3">
          <Icon className={`mt-0.5 shrink-0 ${iconCls}`} size={26} />
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-semibold text-[#0c4a6e]">{title}</h2>
            {notice.message && <p className="mt-1 whitespace-pre-line text-sm leading-6 text-[#57707f]">{notice.message}</p>}
          </div>
          <button type="button" onClick={() => close(false)} className="shrink-0 rounded-full bg-[#f0f9ff] p-1.5 text-[#0c4a6e]" aria-label="Tutup">
            <X size={16} />
          </button>
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {isConfirm ? (
            <>
              <button type="button" onClick={() => close(false)} className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">Batal</button>
              <button type="button" onClick={() => close(true)} className="rounded-full bg-red-500 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-red-600">{notice.confirmLabel || 'Ya, Hapus'}</button>
            </>
          ) : (
            <button type="button" onClick={() => close(false)} autoFocus className="rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7]">Tutup</button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function GlobalPopup() {
  return (
    <>
      <LoadingPopup />
      <NoticePopup />
    </>
  );
}
