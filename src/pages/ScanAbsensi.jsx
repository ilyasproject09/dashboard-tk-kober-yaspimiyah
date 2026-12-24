import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Keyboard, Loader2, QrCode, ScanLine, Trash2 } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';
import { useCollection } from '../lib/crud';
import { scanStudentAttendance, scanTeacherAttendance } from '../lib/crudApi';
import { store, crudApi } from '../app/store';
import { showNotice } from '../app/popupSlice';
import { Card, LoadingData, PageHeader } from '../components/ui';
import { dispOf, isoOf, missingAttendanceDates, todayIso } from '../lib/attendance';
import { students as seedStudents, teachers as seedTeachers, studentAttendance as seedStudentAttendance, studentAttendanceDetail as seedStudentDetail, teacherAttendance as seedTeacherAttendance } from '../data/dummy';

// Bunyi "tit" singkat saat scan absensi berhasil.
let audioCtxRef = null;
const playSuccessBeep = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtxRef) audioCtxRef = new Ctx();
    const ctx = audioCtxRef;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 1000;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
  } catch {
    // Abaikan jika browser tidak mengizinkan audio.
  }
};

export default function ScanAbsensiPage() {
  const { rows: students, loading: loadingStudents } = useCollection('students', seedStudents);
  const { rows: teachers, loading: loadingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: summaries, loading: loadingSummary } = useCollection('studentAttendance', seedStudentAttendance);
  const { rows: details, loading: loadingDetail } = useCollection('studentAttendanceDetail', seedStudentDetail);
  const { rows: teacherAttendance, loading: loadingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: classes } = useCollection('classes', []);
  const classOptions = useMemo(() => classes.map((c) => c.name).filter(Boolean), [classes]);

  const [target, setTarget] = useState('siswa'); // siswa | guru
  const [selectedKelas, setKelas] = useState('');
  const kelas = classOptions.includes(selectedKelas) ? selectedKelas : (classOptions[0] || '');
  const [date, setDate] = useState(todayIso());
  const [deviceId, setDeviceId] = useState('');
  const [mode, setMode] = useState('camera'); // camera | usb | manual
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  const [cameraOn, setCameraOn] = useState(false);
  const scannerRef = useRef(null);
  const hiddenInputRef = useRef(null);
  const lastScanRef = useRef({ code: '', time: 0 });

  const loading = loadingStudents || loadingTeachers || loadingSummary || loadingDetail || loadingTeacherAttendance;

  const missing = useMemo(() => {
    if (target === 'siswa') {
      return missingAttendanceDates({ studentAttendance: summaries, teacherAttendance: [], classes })
        .filter((it) => it.missing.some((m) => m.kind === 'student'))
        .map((it) => ({ ...it, missing: it.missing.filter((m) => m.kind === 'student') }));
    }
    return missingAttendanceDates({ studentAttendance: [], teacherAttendance, classes })
      .filter((it) => it.missing.some((m) => m.kind === 'teacher'))
      .map((it) => ({ ...it, missing: it.missing.filter((m) => m.kind === 'teacher') }));
  }, [summaries, teacherAttendance, classes, target]);

  const warning7 = useMemo(() => {
    const d = new Date(date + 'T00:00:00');
    const today = new Date();
    const diff = (today - d) / (1000 * 60 * 60 * 24);
    if (diff < 0 || diff > 7) return '';
    const recorded = target === 'siswa'
      ? summaries.some((r) => isoOf(r.date) === date && (kelas === '' || r.class === kelas))
      : teacherAttendance.some((r) => isoOf(r.date) === date);
    if (recorded) return '';
    return `Absensi ${target === 'siswa' ? 'kelas ' + kelas : 'guru'} tanggal ${dispOf(date)} dalam 7 hari terakhir belum tercatat. Harap isi.`;
  }, [date, target, kelas, summaries, teacherAttendance]);

  const processCode = async (raw) => {
    const c = String(raw || '').trim();
    if (!c) return;
    // Anti duplikat scan cepat (debounce 2 detik per kode yang sama).
    const now = Date.now();
    if (lastScanRef.current.code === c && now - lastScanRef.current.time < 2000) return;
    lastScanRef.current = { code: c, time: now };
    setBusy(true);
    try {
      if (target === 'siswa') {
        const res = await scanStudentAttendance({ code: c, date, deviceId: deviceId || null });
        if (res.duplicate) {
          // Siswa sudah terabsen pada tanggal tersebut: tolak dan jangan masuk hasil scan real-time.
          store.dispatch(showNotice({ kind: 'warning', title: 'Sudah Terabsen', message: res.message }));
        } else {
          setResults((prev) => [{ time: new Date().toLocaleTimeString('id-ID'), name: res.name, className: res.className, status: 'Hadir', msg: res.message }, ...prev].slice(0, 50));
          playSuccessBeep();
          store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: res.message }));
        }
      } else {
        const res = await scanTeacherAttendance({ code: c, date, deviceId: deviceId || null });
        if (res.duplicate) {
          // Guru sudah terabsen pada tanggal tersebut: tolak dan jangan masuk hasil scan real-time.
          store.dispatch(showNotice({ kind: 'warning', title: 'Sudah Terabsen', message: res.message }));
        } else {
          setResults((prev) => [{ time: new Date().toLocaleTimeString('id-ID'), name: res.name, className: '-', status: 'Hadir', msg: res.message }, ...prev].slice(0, 50));
          playSuccessBeep();
          store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: res.message }));
        }
      }
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection', id: 'studentAttendance' }, { type: 'Collection', id: 'studentAttendanceDetail' }, { type: 'Collection', id: 'teacherAttendance' }]));
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: String(e.message || e) }));
    } finally {
      setBusy(false);
      setCode('');
      if (mode === 'usb') hiddenInputRef.current?.focus();
    }
  };

  // Kamera
  useEffect(() => {
    if (mode !== 'camera' || !cameraOn) return;
    let cancelled = false;
    const scanner = new Html5Qrcode('scan-reader');
    scannerRef.current = scanner;
    const startPromise = scanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 } },
      (decoded) => { processCode(decoded); },
      () => {}
    ).catch(() => {
      if (cancelled) return;
      store.dispatch(showNotice({ kind: 'error', title: 'Kamera', message: 'Kamera tidak bisa dibuka. Gunakan mode USB atau input manual.' }));
      setCameraOn(false);
    });
    return () => {
      cancelled = true;
      // Tunggu proses start selesai dulu, baru hentikan dan bersihkan.
      // Memanggil clear() saat kamera masih aktif melempar error yang membuat layar putih.
      (async () => {
        try { await startPromise; } catch { /* abaikan */ }
        try {
          if (scanner.isScanning) await scanner.stop();
        } catch { /* abaikan */ }
        try { scanner.clear(); } catch { /* abaikan */ }
        if (scannerRef.current === scanner) scannerRef.current = null;
      })();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, cameraOn]);

  // USB scanner: hidden input
  useEffect(() => {
    if (mode === 'usb') hiddenInputRef.current?.focus();
  }, [mode]);

  const onUsbKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      processCode(e.target.value);
      e.target.value = '';
    }
  };

  const onManualSubmit = (e) => {
    e.preventDefault();
    processCode(code);
  };

  return (
    <div>
      <PageHeader title="Scan Absensi" subtitle="Scan QR/barcode siswa atau guru. Data muncul real-time." />
      <div className="grid items-start gap-2.5 sm:gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-2.5 sm:space-y-4 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setTarget('siswa')} className={target === 'siswa' ? 'rounded-full bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>Siswa</button>
                <button type="button" onClick={() => setTarget('guru')} className={target === 'guru' ? 'rounded-full bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>Guru</button>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setMode('camera')} className={mode === 'camera' ? 'rounded-full bg-[#075985] px-3 py-2 text-xs font-semibold text-white' : 'rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe]'}><Camera size={14} className="inline" /> Kamera</button>
                <button type="button" onClick={() => setMode('usb')} className={mode === 'usb' ? 'rounded-full bg-[#075985] px-3 py-2 text-xs font-semibold text-white' : 'rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe]'}><ScanLine size={14} className="inline" /> USB</button>
                <button type="button" onClick={() => setMode('manual')} className={mode === 'manual' ? 'rounded-full bg-[#075985] px-3 py-2 text-xs font-semibold text-white' : 'rounded-full bg-white px-3 py-2 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe]'}><Keyboard size={14} className="inline" /> Manual</button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-end gap-3">
              {target === 'siswa' && (
                <label className="block">
                  <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Kelas</span>
                  <select value={kelas} onChange={(e) => setKelas(e.target.value)} className="rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e]">
                    {classOptions.length === 0 && <option value="">Belum ada kelas</option>}
                    {classOptions.map((g) => <option key={g} value={g}>{g}</option>)}
                  </select>
                </label>
              )}
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tanggal</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e]" />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Device ID</span>
                <input value={deviceId} onChange={(e) => setDeviceId(e.target.value)} placeholder="Opsional" className="rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e]" />
              </label>
            </div>

            {warning7 && (
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">{warning7}</p>
            )}

            {mode === 'camera' && (
              <div className="mt-4 space-y-2">
                {!cameraOn ? (
                  <button type="button" onClick={() => setCameraOn(true)} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7]">
                    <Camera size={16} /> Nyalakan Kamera
                  </button>
                ) : (
                  <button type="button" onClick={() => setCameraOn(false)} className="inline-flex items-center gap-2 rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100">
                    Matikan Kamera
                  </button>
                )}
                <div id="scan-reader" className="mx-auto w-full max-w-sm overflow-hidden rounded-md border border-[#e0f2fe] bg-black/5" />
              </div>
            )}

            {mode === 'usb' && (
              <div className="mt-4">
                <p className="mb-2 text-xs text-[#6b7f8c]">Fokuskan kursor ke kotak di bawah, lalu scan dengan scanner USB. Hasil scan otomatis diproses saat Enter.</p>
                <input ref={hiddenInputRef} onKeyDown={onUsbKeyDown} className="w-full rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white" placeholder="Menunggu scan..." autoFocus />
              </div>
            )}

            {mode === 'manual' && (
              <form onSubmit={onManualSubmit} className="mt-4 flex gap-2">
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Ketik kode QR / NIS / NIK" className="flex-1 rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white" />
                <button disabled={busy} type="submit" className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7] disabled:opacity-60">
                  {busy ? <Loader2 size={16} className="animate-spin" /> : <QrCode size={16} />} Proses
                </button>
              </form>
            )}
          </Card>

          <Card className="!p-0 overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#e0f2fe] p-3 sm:p-4">
              <h2 className="font-semibold text-[#0c4a6e]">Hasil Scan (real-time)</h2>
              <button type="button" onClick={() => setResults([])} className="inline-flex items-center gap-1 rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 ring-1 ring-red-200 hover:bg-red-100"><Trash2 size={12} /> Bersihkan</button>
            </div>
            {loading ? (
              <div className="p-4"><LoadingData label="Memuat data..." /></div>
            ) : (
              <div className="max-h-[420px] overflow-auto [-webkit-overflow-scrolling:touch]">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#f0f9ff] text-[10px] uppercase tracking-wide text-[#0369a1]">
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Waktu</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Nama</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Kelas</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r, i) => (
                      <tr key={i} className="border-t border-[#f0f9ff]">
                        <td className="px-3 py-2 text-[#6b7f8c]">{r.time}</td>
                        <td className="px-3 py-2 font-medium text-[#0c4a6e]">{r.name}</td>
                        <td className="px-3 py-2 text-[#57707f]">{r.className}</td>
                        <td className="px-3 py-2"><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.status === 'Duplikat' ? 'bg-amber-100 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{r.status}</span></td>
                      </tr>
                    ))}
                    {results.length === 0 && (
                      <tr><td colSpan={4} className="px-4 py-8 text-center text-sm font-semibold text-[#6b7f8c]">Belum ada hasil scan.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-2.5 sm:space-y-4">
          <Card>
            <h2 className="flex items-center gap-2 font-semibold text-[#0c4a6e]"><QrCode size={18} className="text-[#0ea5e9]" /> Notifikasi 7 Hari</h2>
            <p className="mt-1 text-xs text-[#6b7f8c]">Tanggal yang belum diabsen dalam 7 hari terakhir.</p>
            <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1 [-webkit-overflow-scrolling:touch]">
              {missing.map((it) => (
                <button key={it.date} type="button" onClick={() => setDate(it.date)} className="block w-full rounded-md bg-[#f0f9ff] p-3 text-left transition hover:bg-[#e0f2fe]">
                  <p className="text-[13px] font-semibold text-[#0c4a6e]">{it.label}</p>
                  <p className="mt-1 text-[11px] font-semibold text-amber-700">{it.missing.map((m) => m.label).join(', ')} belum diabsen</p>
                </button>
              ))}
              {missing.length === 0 && <p className="rounded-md border border-dashed border-[#e0f2fe] p-4 text-center text-xs font-medium text-[#6b7f8c]">Semua absensi 7 hari terakhir sudah terisi.</p>}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}