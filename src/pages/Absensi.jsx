import { useEffect, useMemo, useState } from 'react';
import { Bell, CheckCircle2, Loader2, Save, Trash2 } from 'lucide-react';
import { useCollection } from '../lib/crud';
import { useSaveAttendanceMutation, useDeleteAttendanceMutation } from '../app/store';
import { store } from '../app/store';
import { confirmWithStore, showNotice } from '../app/popupSlice';
import {
  students as seedStudents, studentAttendance as seedStudentAttendance,
  studentAttendanceDetail as seedStudentDetail, teachers as seedTeachers,
  teacherAttendance as seedTeacherAttendance,
} from '../data/dummy';
import { Card, LoadingData, PageHeader } from '../components/ui';
import { dispOf, isoOf, missingAttendanceDates, todayIso } from '../lib/attendance';

const STATUS_OPTIONS = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
const statusTone = {
  Hadir: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  Sakit: 'border-amber-200 bg-amber-50 text-amber-700',
  Izin: 'border-sky-200 bg-sky-50 text-sky-700',
  Alpa: 'border-red-200 bg-red-50 text-red-700',
};

const inputCls = 'w-full rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e] outline-none focus:border-[#0ea5e9] focus:bg-white';

function useAttendanceSaver() {
  const [save, state] = useSaveAttendanceMutation();
  const [remove, removeState] = useDeleteAttendanceMutation();
  const saving = Boolean(state.isLoading || removeState.isLoading);
  const run = async (payload) => {
    const res = await save(payload);
    if (res.error) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: res.error.data || 'Absensi gagal disimpan.' }));
      return false;
    }
    store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Absensi berhasil disimpan.' }));
    return true;
  };
  const hapus = async (payload) => {
    const res = await remove(payload);
    if (res.error) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: res.error.data || 'Absensi gagal dihapus.' }));
      return false;
    }
    store.dispatch(showNotice({ kind: 'success', title: 'Berhasil', message: 'Absensi berhasil dihapus. Tanggal ini kembali belum diabsen.' }));
    return true;
  };
  return { saving, run, hapus };
}

function ClassFilter({ value, onChange, options = [] }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Kelas</span>
      {options.length === 0 && <span className="text-xs font-semibold text-[#6b7f8c]">Belum ada kelas. Tambahkan siswa dengan kelas terlebih dahulu.</span>}
      {options.map((g) => (
        <button key={g} type="button" onClick={() => onChange(g)} className={value === g ? 'rounded-full bg-[#0ea5e9] px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25' : 'rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]'}>
          {g}
        </button>
      ))}
    </div>
  );
}

function AttendanceNotification({ items, onPick }) {
  return (
    <Card>
      <h2 className="flex items-center gap-2 font-semibold text-[#0c4a6e]"><Bell size={18} className="text-[#0ea5e9]" /> Notifikasi</h2>
      <p className="mt-1 text-xs text-[#6b7f8c]">Tanggal yang belum diabsen dalam 7 hari terakhir.</p>
      <div className="mt-3 max-h-[320px] space-y-2 overflow-y-auto pr-1 [-webkit-overflow-scrolling:touch]">
        {items.map((it) => (
          <button key={it.date} type="button" onClick={() => onPick(it)} className="block w-full rounded-md bg-[#f0f9ff] p-3 text-left transition hover:bg-[#e0f2fe]">
            <p className="text-[13px] font-semibold text-[#0c4a6e]">{it.label}</p>
            <p className="mt-1 text-[11px] font-semibold text-amber-700">{it.missing.map((m) => m.label).join(', ')} belum diabsen</p>
          </button>
        ))}
        {items.length === 0 && <p className="rounded-md border border-dashed border-[#e0f2fe] p-4 text-center text-xs font-medium text-[#6b7f8c]">Semua absensi 7 hari terakhir sudah terisi.</p>}
      </div>
    </Card>
  );
}

export function AbsensiSiswaPage() {
  const { rows: students, loading: loadingStudents } = useCollection('students', seedStudents);
  const { rows: summaries, loading: loadingSummary } = useCollection('studentAttendance', seedStudentAttendance);
  const { rows: details, loading: loadingDetail } = useCollection('studentAttendanceDetail', seedStudentDetail);
  const { rows: classes } = useCollection('classes', []);
  const { saving, run } = useAttendanceSaver();
  const classOptions = useMemo(() => classes.map((c) => c.name).filter(Boolean), [classes]);
  const [selectedKelas, setKelas] = useState('');
  const kelas = classOptions.includes(selectedKelas) ? selectedKelas : (classOptions[0] || '');
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState({});

  const loading = loadingStudents || loadingSummary || loadingDetail;
  const classStudents = useMemo(() => students.filter((s) => s.class === kelas), [students, kelas]);
  const existingDetails = useMemo(() => details.filter((d) => isoOf(d.date) === date && d.class === kelas), [details, date, kelas]);
  const hasSummary = useMemo(() => summaries.some((r) => isoOf(r.date) === date && r.class === kelas), [summaries, date, kelas]);
  const alreadyRecorded = hasSummary || existingDetails.length > 0;

  useEffect(() => {
    const byName = Object.fromEntries(existingDetails.map((d) => [d.name, d]));
    const next = {};
    classStudents.forEach((s) => {
      const ex = byName[s.name];
      // Siswa yang belum terabsen default berstatus Alpa.
      next[s.id] = { status: ex?.status || 'Alpa', note: ex?.note && ex.note !== '-' ? ex.note : '' };
    });
    setMarks(next);
  }, [classStudents, existingDetails]);

  const missing = useMemo(
    () => missingAttendanceDates({ studentAttendance: summaries, teacherAttendance: [], classes })
      .filter((it) => it.missing.some((m) => m.kind === 'student'))
      .map((it) => ({ ...it, missing: it.missing.filter((m) => m.kind === 'student') })),
    [summaries, classes],
  );

  const setMark = (id, patch) => setMarks((prev) => ({ ...prev, [id]: { ...(prev[id] || { status: 'Alpa', note: '' }), ...patch } }));
  const countBy = (st) => classStudents.filter((s) => (marks[s.id]?.status || 'Alpa') === st).length;

  const markAllPresent = () => setMarks((prev) => {
    const next = {};
    classStudents.forEach((s) => { next[s.id] = { ...(prev[s.id] || { note: '' }), status: 'Hadir' }; });
    return next;
  });

  const simpan = async () => {
    if (classStudents.length === 0) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Belum ada siswa di kelas ini.' }));
      return;
    }
    const rows = classStudents.map((s) => ({ name: s.name, nis: s.nis, status: marks[s.id]?.status || 'Alpa', note: marks[s.id]?.note || '' }));
    await run({ kind: 'student', date, className: kelas, rows, tags: ['studentAttendance', 'studentAttendanceDetail'] });
  };

  const pickDate = (it) => {
    setDate(it.date);
    const missingClasses = it.missing.filter((m) => m.kind === 'student').map((m) => m.class);
    if (missingClasses.length && !missingClasses.includes(kelas)) setKelas(missingClasses[0]);
  };

  return (
    <div>
      <PageHeader title="Absensi Siswa" subtitle="Isi kehadiran siswa per kelas dan tanggal." />
      <div className="grid items-start gap-2.5 sm:gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-2.5 sm:space-y-4 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <ClassFilter value={kelas} onChange={setKelas} options={classOptions} />
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tanggal</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </label>
            </div>
            {alreadyRecorded && (
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                Absensi {kelas} tanggal {dispOf(date)} sudah tercatat. Simpan untuk memperbarui data yang ada; data tidak akan digandakan.
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((st) => (
                <div key={st} className={`rounded-md border p-3 ${statusTone[st]}`}>
                  <p className="text-xs font-semibold">{st}</p>
                  <p className="mt-1 text-xl font-semibold">{countBy(st)}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={markAllPresent} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">
                <CheckCircle2 size={16} /> Tandai Semua Hadir
              </button>
              <button type="button" disabled={saving || loading} onClick={simpan} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-[#0284c7] disabled:opacity-60">
                {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {saving ? 'Menyimpan...' : alreadyRecorded ? 'Perbarui Absensi' : 'Simpan Absensi'}
              </button>
            </div>
          </Card>

          <Card className="!p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0f2fe] p-3 sm:p-4">
              <h2 className="font-semibold text-[#0c4a6e]">Daftar Siswa {kelas} · {dispOf(date)}</h2>
              <span className="text-xs font-semibold text-[#6b7f8c]">{classStudents.length} siswa</span>
            </div>
            {loading ? (
              <div className="p-4"><LoadingData label="Memuat siswa..." /></div>
            ) : (
              <div className="max-h-[420px] overflow-auto [-webkit-overflow-scrolling:touch]">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#f0f9ff] text-[10px] uppercase tracking-wide text-[#0369a1]">
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">No</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Nama Siswa</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">NIS</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Kehadiran</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map((s, i) => {
                      const m = marks[s.id] || { status: 'Alpa', note: '' };
                      return (
                        <tr key={s.id} className="border-t border-[#f0f9ff]">
                          <td className="px-3 py-2 text-[#6b7f8c]">{i + 1}</td>
                          <td className="px-3 py-2 font-medium text-[#0c4a6e]">{s.name}</td>
                          <td className="px-3 py-2 text-[#57707f]">{s.nis}</td>
                          <td className="px-3 py-2">
                            <select value={m.status} onChange={(e) => setMark(s.id, { status: e.target.value })} className={`${inputCls} !w-28 !py-1.5 font-semibold ${statusTone[m.status] || ''}`}>
                              {STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                          <td className="px-3 py-2">
                            <input value={m.note} onChange={(e) => setMark(s.id, { note: e.target.value })} placeholder={m.status === 'Hadir' ? 'Opsional' : 'Tulis keterangan...'} className={`${inputCls} !py-1.5`} />
                          </td>
                        </tr>
                      );
                    })}
                    {classStudents.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-sm font-semibold text-[#6b7f8c]">Belum ada siswa di kelas {kelas}.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
        <AttendanceNotification items={missing} onPick={pickDate} />
      </div>
    </div>
  );
}

export function AbsensiGuruPage() {
  const { rows: teachers, loading: loadingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: attendance, loading: loadingAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: classes } = useCollection('classes', []);
  const { saving, run, hapus } = useAttendanceSaver();
  const [date, setDate] = useState(todayIso());
  const [marks, setMarks] = useState({});

  const loading = loadingTeachers || loadingAttendance;
  const existing = useMemo(() => attendance.filter((r) => isoOf(r.date) === date), [attendance, date]);
  const alreadyRecorded = existing.length > 0;

  useEffect(() => {
    const byName = Object.fromEntries(existing.map((r) => [r.name, r]));
    const next = {};
    teachers.forEach((t) => {
      const ex = byName[t.name];
      next[t.name] = {
        status: ex?.status || 'Hadir',
        in: ex?.in && ex.in !== '—' ? ex.in : '',
        out: ex?.out && ex.out !== '—' ? ex.out : '',
      };
    });
    setMarks(next);
  }, [teachers, existing]);

  const missing = useMemo(
    () => missingAttendanceDates({ studentAttendance: [], teacherAttendance: attendance, classes })
      .filter((it) => it.missing.some((m) => m.kind === 'teacher'))
      .map((it) => ({ ...it, missing: it.missing.filter((m) => m.kind === 'teacher') })),
    [attendance, classes],
  );

  const setMark = (name, patch) => setMarks((prev) => ({ ...prev, [name]: { ...(prev[name] || { status: 'Hadir', in: '', out: '' }), ...patch } }));
  const countBy = (st) => teachers.filter((t) => (marks[t.name]?.status || 'Hadir') === st).length;

  const markAllPresent = () => setMarks((prev) => {
    const next = {};
    teachers.forEach((t) => { next[t.name] = { ...(prev[t.name] || { in: '', out: '' }), status: 'Hadir' }; });
    return next;
  });

  const simpan = async () => {
    if (teachers.length === 0) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal', message: 'Belum ada data guru.' }));
      return;
    }
    const rows = teachers.map((t) => {
      const m = marks[t.name] || { status: 'Hadir', in: '', out: '' };
      return { name: t.name, in: m.in || '', out: m.out || '', status: m.status || 'Hadir' };
    });
    await run({ kind: 'teacher', date, rows, tags: ['teacherAttendance'] });
  };

  const hapusAbsensi = async () => {
    const ok = await confirmWithStore(store, {
      title: 'Hapus Absensi Guru',
      message: `Hapus absensi guru tanggal ${dispOf(date)}? Tanggal ini akan kembali berstatus belum diabsen.`,
      confirmLabel: 'Ya, Hapus',
    });
    if (!ok) return;
    await hapus({ kind: 'teacher', date, tags: ['teacherAttendance'] });
  };

  return (
    <div>
      <PageHeader title="Absensi Guru" subtitle="Isi kehadiran guru per tanggal." />
      <div className="grid items-start gap-2.5 sm:gap-4 lg:grid-cols-3">
        <div className="min-w-0 space-y-2.5 sm:space-y-4 lg:col-span-2">
          <Card>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-[#0369a1]">Tanggal</span>
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={markAllPresent} className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff]">
                  <CheckCircle2 size={16} /> Tandai Semua Hadir
                </button>
                <button type="button" disabled={saving || loading} onClick={simpan} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-[#0284c7] disabled:opacity-60">
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />} {saving ? 'Menyimpan...' : alreadyRecorded ? 'Perbarui Absensi' : 'Simpan Absensi'}
                </button>
                {alreadyRecorded && (
                  <button type="button" disabled={saving || loading} onClick={hapusAbsensi} className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 ring-1 ring-red-200 transition hover:bg-red-100 disabled:opacity-60">
                    <Trash2 size={16} /> Hapus Absensi
                  </button>
                )}
              </div>
            </div>
            {alreadyRecorded && (
              <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                Absensi guru tanggal {dispOf(date)} sudah tercatat. Simpan untuk memperbarui data yang ada; data tidak akan digandakan.
              </p>
            )}
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_OPTIONS.map((st) => (
                <div key={st} className={`rounded-md border p-3 ${statusTone[st]}`}>
                  <p className="text-xs font-semibold">{st}</p>
                  <p className="mt-1 text-xl font-semibold">{countBy(st)}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="!p-0 overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e0f2fe] p-3 sm:p-4">
              <h2 className="font-semibold text-[#0c4a6e]">Daftar Guru · {dispOf(date)}</h2>
              <span className="text-xs font-semibold text-[#6b7f8c]">{teachers.length} guru</span>
            </div>
            {loading ? (
              <div className="p-4"><LoadingData label="Memuat guru..." /></div>
            ) : (
              <div className="max-h-[420px] overflow-auto [-webkit-overflow-scrolling:touch]">
                <table className="w-full min-w-[640px] text-left text-[13px]">
                  <thead className="sticky top-0 z-10">
                    <tr className="bg-[#f0f9ff] text-[10px] uppercase tracking-wide text-[#0369a1]">
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">No</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Nama Guru</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">NIK</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Masuk</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Pulang</th>
                      <th className="bg-[#f0f9ff] px-3 py-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {teachers.map((t, i) => {
                      const m = marks[t.name] || { status: 'Hadir', in: '', out: '' };
                      return (
                        <tr key={t.id} className="border-t border-[#f0f9ff]">
                          <td className="px-3 py-2 text-[#6b7f8c]">{i + 1}</td>
                          <td className="px-3 py-2 font-medium text-[#0c4a6e]">{t.name}</td>
                          <td className="px-3 py-2 text-[#57707f]">{t.nik || '—'}</td>
                          <td className="px-3 py-2"><input value={m.in} onChange={(e) => setMark(t.name, { in: e.target.value })} placeholder="07.00" className={`${inputCls} !w-24 !py-1.5`} /></td>
                          <td className="px-3 py-2"><input value={m.out} onChange={(e) => setMark(t.name, { out: e.target.value })} placeholder="14.00" className={`${inputCls} !w-24 !py-1.5`} /></td>
                          <td className="px-3 py-2">
                            <select value={m.status} onChange={(e) => setMark(t.name, { status: e.target.value })} className={`${inputCls} !w-28 !py-1.5 font-semibold ${statusTone[m.status] || ''}`}>
                              {STATUS_OPTIONS.map((st) => <option key={st} value={st}>{st}</option>)}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                    {teachers.length === 0 && (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-sm font-semibold text-[#6b7f8c]">Belum ada data guru.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
        <AttendanceNotification items={missing} onPick={(it) => setDate(it.date)} />
      </div>
    </div>
  );
}
