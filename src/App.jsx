import { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, CalendarDays, Loader2, Lock, LogIn, LogOut, Mail, Pencil, ShieldCheck } from 'lucide-react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import {
  AcademicYearsPage, ParentsPage, StudentsPage, TeachersPage,
} from './pages/Master';
import {
  CalendarPage, GradesPage, HomeroomPage, ReportCardsPage, SchedulePage,
  StudentAttendancePage, TeacherAttendancePage, TeachingAssignmentsPage,
} from './pages/Akademik';
import {
  AlumniPage, BillsPage, LettersPage, PaymentHistoryPage, PpdbPage, SppPage,
} from './pages/Administrasi';
import {
  ActivitiesPage, AnnouncementsPage, NewsPage, NotificationsPage, ParentInfoPage,
} from './pages/Komunikasi';
import { AbsensiGuruPage, AbsensiSiswaPage } from './pages/Absensi';
import { RolesPage, UsersPage } from './pages/Pengguna';
import ReportsPage from './pages/Laporan';
import SettingsPage from './pages/Pengaturan';
import { school } from './data/dummy';
import { useCollection } from './lib/crud';
import { activeYearRange, attendanceNotices, dispOf, yearEndInfo } from './lib/attendance';
import { archiveAcademicYear } from './lib/crud';
import { store, crudApi } from './app/store';
import { showNotice } from './app/popupSlice';
import { supabase, supabaseSiap } from './lib/supabase';

const ROLE_LABEL = {
  admin: 'Admin', kepala_sekolah: 'Kepala Sekolah', guru: 'Guru',
  wali_kelas: 'Wali Kelas', orang_tua: 'Orang Tua', siswa: 'Siswa',
};

function ConfigNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f9ff] px-4">
      <div className="w-full max-w-lg rounded-md border border-[#e0f2fe] bg-white p-6 shadow-xl sm:rounded-lg">
        <AlertTriangle className="text-amber-500" size={30} />
        <h1 className="mt-3 text-xl font-semibold text-[#0c4a6e]">Supabase belum diatur</h1>
        <p className="mt-2 text-sm leading-6 text-[#57707f]">
          File <b>.env</b> belum berisi <b>VITE_SUPABASE_URL</b> dan <b>VITE_SUPABASE_ANON_KEY</b>.
          Salin <b>.env.example</b> menjadi <b>.env</b>, isi dari Supabase Dashboard, lalu jalankan ulang aplikasi.
        </p>
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f0f9ff] px-4">
      <div className="flex flex-col items-center gap-3 text-center">
        <Loader2 className="animate-spin text-[#0ea5e9]" size={34} />
        <p className="text-sm font-semibold text-[#0369a1]">Memuat data...</p>
      </div>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    const showLoginError = (message) => {
      setError(message);
      store.dispatch(showNotice({ kind: 'warning', title: 'Gagal Masuk', message }));
    };
    if (email.trim().length < 3 || password.length < 4) {
      showLoginError('Isi email dan kata sandi terlebih dahulu.');
      return;
    }
    setBusy(true);
    const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (authError) showLoginError('Email atau kata sandi salah.');
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#e0f2fe] via-[#f0f9ff] to-white px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-md border border-[#e0f2fe] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(20,83,45,0.45)] sm:rounded-lg md:p-8">
          <div className="mb-6 text-center">
            <img src="/logo-tk.png" alt="Logo TK Kober Yaspimiyah" className="school-logo mx-auto h-24 w-24 border border-[#e0f2fe] bg-white object-contain p-2" />
            <h1 className="mt-4 text-2xl font-semibold text-[#0c4a6e]">Dashboard {school.name}</h1>
            <p className="mt-1 text-sm font-semibold text-[#6b7f8c]">Sistem Informasi Manajemen Sekolah</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e0f2fe] px-3 py-1 text-[11px] font-semibold text-[#0369a1]">
              <ShieldCheck size={13} /> Terhubung database
            </span>
          </div>
          <form onSubmit={submit} className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Email</span>
              <span className="flex items-center gap-2 rounded border border-[#e0f2fe] bg-[#f0f9ff] px-4 focus-within:border-[#0ea5e9] focus-within:bg-white sm:rounded-md">
                <Mail size={17} className="shrink-0 text-[#0ea5e9]" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-transparent py-3 text-sm font-semibold text-[#0c4a6e] outline-none" placeholder="admin@wali.tkkober-yaspimiyah.sch.id" autoComplete="username" />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Kata Sandi</span>
              <span className="flex items-center gap-2 rounded border border-[#e0f2fe] bg-[#f0f9ff] px-4 focus-within:border-[#0ea5e9] focus-within:bg-white sm:rounded-md">
                <Lock size={17} className="shrink-0 text-[#0ea5e9]" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent py-3 text-sm font-semibold text-[#0c4a6e] outline-none" placeholder="Kata sandi akun" autoComplete="current-password" />
              </span>
            </label>
            {error && <p className="rounded-md bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0ea5e9] py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-[#0284c7] disabled:opacity-60">
              {busy ? <Loader2 size={17} className="animate-spin" /> : <LogIn size={17} />} Masuk ke Dashboard
            </button>
          </form>
        </div>
        <p className="mt-4 text-center text-xs font-semibold text-[#6b7f8c]">{school.foundation}</p>
      </div>
    </div>
  );
}

function GateModal({ icon, title, children, actions }) {
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0c4a6e]/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" className="animate-rise w-full max-w-md rounded-lg bg-white p-6 shadow-2xl">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">{icon}</span>
          <h2 className="text-lg font-semibold text-[#0c4a6e]">{title}</h2>
        </div>
        <div className="mt-3 text-sm leading-6 text-[#57707f]">{children}</div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">{actions}</div>
      </div>
    </div>
  );
}

function AuthedRoutes({ user, onLogout }) {
  const { rows: notifications } = useCollection('notifications', []);
  const { rows: studentAttendance } = useCollection('studentAttendance', []);
  const { rows: teacherAttendance } = useCollection('teacherAttendance', []);
  const { rows: years, loading: yearsLoading } = useCollection('academicYears', []);
  const navigate = useNavigate();
  const location = useLocation();
  const [endedDismissed, setEndedDismissed] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const unread = notifications.filter((n) => !n.read).length + attendanceNotices({ studentAttendance, teacherAttendance, range: activeYearRange(years) }).length;

  // Tahun ajaran aktif = status Aktif dan belum dipatenkan.
  const activeYear = years.find((y) => y.status === 'Aktif' && !y.archived) || null;
  const needsSetup = !yearsLoading && !activeYear;
  const onYearPage = location.pathname === '/master/tahun-ajaran';
  const showSetupPopup = needsSetup && !onYearPage;
  const endInfo = activeYear ? yearEndInfo(activeYear) : null;
  const showEndDialog = Boolean(activeYear && endInfo?.ended && !endedDismissed);

  const archiveNow = async () => {
    if (!activeYear || archiving) return;
    setArchiving(true);
    try {
      const res = await archiveAcademicYear(activeYear.id);
      store.dispatch(showNotice({
        kind: 'success', title: 'Tahun Ajaran Dipatenkan',
        message: `${res.year} tersimpan permanen: ${res.studentAttendance} absensi siswa, ${res.teacherAttendance} absensi guru, ${res.grades} nilai, ${res.reportCards} rapor.`,
      }));
      store.dispatch(crudApi.util.invalidateTags([{ type: 'Collection', id: 'academicYears' }]));
      setEndedDismissed(true);
      navigate('/master/tahun-ajaran');
    } catch (e) {
      store.dispatch(showNotice({ kind: 'error', title: 'Gagal Mematenkan', message: String(e.message || e) }));
    } finally {
      setArchiving(false);
    }
  };

  return (
    <>
    <Routes>
      <Route element={<Layout user={user} unread={unread} onLogout={onLogout} />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/master/siswa" element={<StudentsPage />} />
        <Route path="/master/guru" element={<TeachersPage />} />
        <Route path="/master/orang-tua" element={<ParentsPage />} />
        <Route path="/master/tahun-ajaran" element={<AcademicYearsPage />} />
        <Route path="/akademik/jadwal" element={<SchedulePage />} />
        <Route path="/akademik/absensi-siswa" element={<AbsensiSiswaPage />} />
        <Route path="/akademik/riwayat-absensi-siswa" element={<StudentAttendancePage />} />
        <Route path="/akademik/absensi-guru" element={<AbsensiGuruPage />} />
        <Route path="/akademik/riwayat-absensi-guru" element={<TeacherAttendancePage />} />
        <Route path="/akademik/nilai" element={<GradesPage />} />
        <Route path="/akademik/rapor" element={<ReportCardsPage />} />
        <Route path="/akademik/kalender" element={<CalendarPage />} />
        <Route path="/akademik/wali-kelas" element={<HomeroomPage />} />
        <Route path="/akademik/guru-pengampu" element={<TeachingAssignmentsPage />} />
        <Route path="/administrasi/ppdb" element={<PpdbPage />} />
        <Route path="/administrasi/alumni" element={<AlumniPage />} />
        <Route path="/administrasi/spp" element={<SppPage />} />
        <Route path="/administrasi/tagihan" element={<BillsPage />} />
        <Route path="/administrasi/riwayat-pembayaran" element={<PaymentHistoryPage />} />
        <Route path="/administrasi/surat" element={<LettersPage />} />
        <Route path="/komunikasi/pengumuman" element={<AnnouncementsPage />} />
        <Route path="/komunikasi/berita" element={<NewsPage />} />
        <Route path="/komunikasi/kegiatan" element={<ActivitiesPage />} />
        <Route path="/komunikasi/notifikasi" element={<NotificationsPage />} />
        <Route path="/komunikasi/info-orang-tua" element={<ParentInfoPage />} />
        <Route path="/pengguna/akun" element={<UsersPage />} />
        <Route path="/pengguna/role" element={<RolesPage />} />
        <Route path="/laporan" element={<ReportsPage />} />
        <Route path="/pengaturan" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
    {showSetupPopup && (
      <GateModal
        icon={<CalendarDays size={22} />}
        title="Tahun Ajaran Belum Diatur"
        actions={(
          <button type="button" onClick={() => navigate('/master/tahun-ajaran')} className="inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 hover:bg-[#0284c7]">
            <CalendarDays size={16} /> Isi Tahun Ajaran
          </button>
        )}
      >
        Semua fitur belum bisa dipakai. Admin harus mengisi tahun ajaran beserta tanggal semester Ganjil dan Genap terlebih dahulu.
      </GateModal>
    )}
    {showEndDialog && (
      <GateModal
        icon={<AlertTriangle size={22} />}
        title={`Tahun Ajaran ${activeYear.year} Telah Berakhir`}
        actions={(
          <>
            <button type="button" disabled={archiving} onClick={() => { setEndedDismissed(true); navigate('/master/tahun-ajaran'); }} className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-[#f0f9ff] disabled:opacity-60">
              <Pencil size={15} /> Edit Data Dulu
            </button>
            <button type="button" disabled={archiving} onClick={archiveNow} className="inline-flex items-center gap-2 rounded-full bg-[#075985] px-5 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#0c4a6e] disabled:opacity-60">
              {archiving ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />} {archiving ? 'Memproses...' : 'Patenkan Sekarang'}
            </button>
          </>
        )}
      >
        Tanggal selesai semester Genap adalah {dispOf(endInfo.end)}. Sebelum data dipatenkan, periksa dan edit dulu absensi, nilai, dan rapor bila masih ada yang perlu diperbaiki. Setelah dipatenkan, seluruh data tahun ajaran {activeYear.year} tersimpan permanen di database dan tidak bisa diubah.
      </GateModal>
    )}
    </>
  );
}

export default function App() {
  const [session, setSession] = useState(undefined);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    if (!supabaseSiap) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session ?? null));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session) {
      setProfile(null);
      setProfileError('');
      return;
    }
    let active = true;
    setProfileLoading((prev) => prev || !profile);
    setProfileError('');
    supabase.from('profiles')
      .select('id, username, full_name, role, is_active')
      .eq('id', session.user.id)
      .single()
      .then(({ data, error }) => {
        if (!active) return;
        setProfileLoading(false);
        if (error || !data) {
          if (profile) return;
          setProfileError('Profil akun tidak ditemukan: ' + (error?.message || 'tidak ada data'));
          return;
        }
        setProfile({ ...data, email: session.user.email || '' });
      });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const logout = async () => {
    await supabase.auth.signOut();
    setProfile(null);
    setProfileError('');
    setSession(null);
  };

  if (!supabaseSiap) return <ConfigNotice />;
  if (session === undefined) return <LoadingScreen />;
  if (!session) return <Login />;
  if (profileLoading || (!profile && !profileError)) return <LoadingScreen />;

  if (profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f0f9ff] px-4">
        <div className="w-full max-w-md rounded-md border border-[#e0f2fe] bg-white p-6 text-center shadow-xl sm:rounded-lg">
          <ShieldCheck className="mx-auto text-red-500" size={34} />
          <h1 className="mt-3 text-lg font-semibold text-[#0c4a6e]">Akses ditolak</h1>
          <p className="mt-2 text-sm leading-6 text-[#57707f]">{profileError}</p>
          <button onClick={logout} className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#0ea5e9] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#0284c7]">
            <LogOut size={16} /> Kembali ke Login
          </button>
        </div>
      </div>
    );
  }

  const user = { name: profile.full_name || profile.username || 'Admin', role: ROLE_LABEL[profile.role] || profile.role, email: profile.email };
  return <AuthedRoutes user={user} onLogout={logout} />;
}
