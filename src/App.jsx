import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import {
  AcademicYearsPage, ClassesPage, ParentsPage, SemestersPage, StudentsPage, SubjectsPage, TeachersPage,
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
import { RolesPage, UsersPage } from './pages/Pengguna';
import ReportsPage from './pages/Laporan';
import SettingsPage from './pages/Pengaturan';
import { school } from './data/dummy';
import { useCollection } from './lib/crud';

function Login({ onLogin }) {
  const [email, setEmail] = useState('admin@tkkober-yaspimiyah.sch.id');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (email.trim().length < 3 || password.trim().length < 4) {
      setError('Isi email dan kata sandi contoh terlebih dahulu.');
      return;
    }
    onLogin({ name: 'Admin Sekolah', role: 'Admin', email: email.trim() });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#e0f2fe] via-[#f0f9ff] to-white px-4 py-10">
      <div className="w-full max-w-md">
        <div className="rounded-[2rem] border border-[#e0f2fe] bg-white p-6 shadow-[0_24px_60px_-24px_rgba(20,83,45,0.45)] md:p-8">
          <div className="mb-6 text-center">
            <img src="/logo-tk.png" alt="Logo TK Kober Yaspimiyah" className="mx-auto h-24 w-24 rounded-3xl border border-[#e0f2fe] bg-white object-contain p-2" />
            <h1 className="mt-4 text-2xl font-semibold text-[#0c4a6e]">Dashboard {school.name}</h1>
            <p className="mt-1 text-sm font-semibold text-[#6b7f8c]">Sistem Informasi Manajemen Sekolah</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#e0f2fe] px-3 py-1 text-[11px] font-semibold text-[#0369a1]">
              <ShieldCheck size={13} /> Login contoh — belum terhubung database
            </span>
          </div>
          <form onSubmit={submit} className="space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Email</span>
              <span className="flex items-center gap-2 rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] px-4 focus-within:border-[#0ea5e9] focus-within:bg-white">
                <Mail size={17} className="shrink-0 text-[#0ea5e9]" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-transparent py-3 text-sm font-semibold text-[#0c4a6e] outline-none" placeholder="admin@tkkober-yaspimiyah.sch.id" />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#0369a1]">Kata Sandi</span>
              <span className="flex items-center gap-2 rounded-2xl border border-[#e0f2fe] bg-[#f0f9ff] px-4 focus-within:border-[#0ea5e9] focus-within:bg-white">
                <Lock size={17} className="shrink-0 text-[#0ea5e9]" />
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-transparent py-3 text-sm font-semibold text-[#0c4a6e] outline-none" placeholder="Kata sandi contoh" />
              </span>
            </label>
            {error && <p className="rounded-2xl bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-600">{error}</p>}
            <button className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0ea5e9] py-3 text-sm font-semibold text-white shadow-lg shadow-sky-600/25 transition hover:bg-[#0284c7]">
              <LogIn size={17} /> Masuk ke Dashboard
            </button>
          </form>
          <p className="mt-4 rounded-2xl bg-[#f0f9ff] p-3 text-center text-xs font-semibold leading-5 text-[#57707f]">
            Contoh login: email dan kata sandi sudah terisi. Tekan tombol masuk untuk melihat dashboard.
          </p>
        </div>
        <p className="mt-4 text-center text-xs font-semibold text-[#6b7f8c]">{school.foundation}</p>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('tk-user') || 'null'); } catch { return null; }
  });

  useEffect(() => {
    if (user) localStorage.setItem('tk-user', JSON.stringify(user));
    else localStorage.removeItem('tk-user');
  }, [user]);

  const { rows: notifications } = useCollection('notifications', []);

  if (!user) return <Login onLogin={setUser} />;

  const unread = notifications.filter((n) => !n.read).length;

  return (
    <Routes>
      <Route element={<Layout user={user} unread={unread} onLogout={() => setUser(null)} />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/master/siswa" element={<StudentsPage />} />
        <Route path="/master/guru" element={<TeachersPage />} />
        <Route path="/master/kelas" element={<ClassesPage />} />
        <Route path="/master/mata-pelajaran" element={<SubjectsPage />} />
        <Route path="/master/orang-tua" element={<ParentsPage />} />
        <Route path="/master/tahun-ajaran" element={<AcademicYearsPage />} />
        <Route path="/master/semester" element={<SemestersPage />} />
        <Route path="/akademik/jadwal" element={<SchedulePage />} />
        <Route path="/akademik/absensi-siswa" element={<StudentAttendancePage />} />
        <Route path="/akademik/absensi-guru" element={<TeacherAttendancePage />} />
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
  );
}
