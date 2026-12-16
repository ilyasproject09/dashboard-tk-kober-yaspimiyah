import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, BookOpen, CalendarDays, ClipboardList, FileBarChart, FileText,
  GraduationCap, LayoutDashboard, LogOut, Mail, Megaphone, Menu, Settings,
  ShieldCheck, Users, Wallet, X,
} from 'lucide-react';
import { useCollection } from '../lib/crud';
import { dispOf, yearEndInfo } from '../lib/attendance';
import { AlertTriangle } from 'lucide-react';

export const menuGroups = [
  {
    title: 'Utama',
    items: [{ to: '/', label: 'Dashboard Utama', icon: LayoutDashboard, color: 'text-sky-300' }],
  },
  {
    title: 'Data Master',
    items: [
      { to: '/master/siswa', label: 'Data Siswa', icon: GraduationCap, color: 'text-sky-300' },
      { to: '/master/guru', label: 'Data Guru', icon: Users, color: 'text-teal-300' },
      { to: '/master/orang-tua', label: 'Orang Tua / Wali', icon: Users, color: 'text-rose-300' },
      { to: '/master/tahun-ajaran', label: 'Tahun Ajaran', icon: CalendarDays, color: 'text-cyan-300' },
    ],
  },
  {
    title: 'Akademik',
    items: [
      { to: '/akademik/jadwal', label: 'Jadwal Pelajaran', icon: CalendarDays, color: 'text-sky-300' },
      { to: '/akademik/absensi-siswa', label: 'Absensi Siswa', icon: ClipboardList, color: 'text-sky-300' },
      { to: '/akademik/absensi-guru', label: 'Absensi Guru', icon: ClipboardList, color: 'text-teal-300' },
      { to: '/akademik/riwayat-absensi-siswa', label: 'Riwayat Absensi Siswa', icon: ClipboardList, color: 'text-sky-300' },
      { to: '/akademik/riwayat-absensi-guru', label: 'Riwayat Absensi Guru', icon: ClipboardList, color: 'text-cyan-300' },
      { to: '/akademik/nilai', label: 'Nilai Siswa', icon: FileText, color: 'text-amber-300' },
      { to: '/akademik/rapor', label: 'Manajemen Rapor', icon: FileText, color: 'text-violet-300' },
      { to: '/akademik/kalender', label: 'Kalender Akademik', icon: CalendarDays, color: 'text-rose-300' },
      { to: '/akademik/wali-kelas', label: 'Wali Kelas', icon: Users, color: 'text-cyan-300' },
      { to: '/akademik/guru-pengampu', label: 'Guru Pengampu', icon: BookOpen, color: 'text-lime-300' },
    ],
  },
  {
    title: 'Administrasi',
    items: [
      { to: '/administrasi/ppdb', label: 'PPDB Siswa Baru', icon: GraduationCap, color: 'text-amber-300' },
      { to: '/administrasi/alumni', label: 'Data Alumni', icon: GraduationCap, color: 'text-sky-300' },
      { to: '/administrasi/spp', label: 'Pembayaran SPP', icon: Wallet, color: 'text-sky-300' },
      { to: '/administrasi/tagihan', label: 'Tagihan Siswa', icon: Wallet, color: 'text-rose-300' },
      { to: '/administrasi/riwayat-pembayaran', label: 'Riwayat Pembayaran', icon: Wallet, color: 'text-teal-300' },
      { to: '/administrasi/surat', label: 'Pengelolaan Surat', icon: Mail, color: 'text-violet-300' },
    ],
  },
  {
    title: 'Komunikasi & Informasi',
    items: [
      { to: '/komunikasi/pengumuman', label: 'Pengumuman Sekolah', icon: Megaphone, color: 'text-amber-300' },
      { to: '/komunikasi/berita', label: 'Berita Sekolah', icon: FileText, color: 'text-sky-300' },
      { to: '/komunikasi/kegiatan', label: 'Kegiatan Sekolah', icon: CalendarDays, color: 'text-rose-300' },
      { to: '/komunikasi/notifikasi', label: 'Notifikasi', icon: Bell, color: 'text-cyan-300' },
      { to: '/komunikasi/info-orang-tua', label: 'Info untuk Orang Tua', icon: Users, color: 'text-lime-300' },
    ],
  },
  {
    title: 'Pengguna & Hak Akses',
    items: [
      { to: '/pengguna/akun', label: 'Akun Pengguna', icon: ShieldCheck, color: 'text-rose-300' },
      { to: '/pengguna/role', label: 'Role & Hak Akses', icon: ShieldCheck, color: 'text-violet-300' },
    ],
  },
  {
    title: 'Laporan',
    items: [{ to: '/laporan', label: 'Laporan & Rekapitulasi', icon: FileBarChart, color: 'text-amber-300' }],
  },
  {
    title: 'Sistem',
    items: [{ to: '/pengaturan', label: 'Pengaturan Sistem', icon: Settings, color: 'text-slate-200' }],
  },
];

function Logo({ compact = false }) {
  const [broken, setBroken] = useState(false);
  if (broken) {
    return (
      <div className="flex items-center gap-3">
        <div className="school-logo flex h-11 w-11 shrink-0 items-center justify-center bg-white text-xs font-semibold text-[#0284c7]">TK<br />IT</div>
        {!compact && <div><p className="font-semibold leading-tight text-white">TK Kober</p><p className="text-[11px] font-semibold text-[#e0f2fe]">YASPIMIYAH</p></div>}
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3">
      <img src="/logo-tk.png" alt="Logo TK Kober Yaspimiyah" onError={() => setBroken(true)} className="school-logo h-12 w-12 shrink-0 border border-[#e0f2fe] bg-white object-contain p-1" />
      {!compact && <div><p className="font-semibold leading-tight text-white">TK Kober Yaspimiyah</p><p className="text-[11px] font-semibold tracking-wide text-[#e0f2fe]">SISTEM INFORMASI SEKOLAH</p></div>}
    </div>
  );
}

export default function Layout({ user, onLogout, unread = 2 }) {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { rows: years } = useCollection('academicYears', []);
  const activeRow = years.find((y) => y.status === 'Aktif' && !y.archived) || years.find((y) => y.status === 'Aktif') || years[0];
  const activeYear = activeRow?.year;
  const endInfo = activeRow && !activeRow.archived ? yearEndInfo(activeRow) : null;
  const yearWarning = endInfo?.endingSoon
    ? `Tahun ajaran ${activeYear} akan berakhir ${endInfo.daysLeft === 0 ? 'hari ini' : `dalam ${endInfo.daysLeft} hari`} (${dispOf(endInfo.end)}). Lengkapi absensi, nilai, dan rapor sebelum data dipatenkan.`
    : endInfo?.ended ? `Tahun ajaran ${activeYear} telah berakhir (${dispOf(endInfo.end)}). Patenkan data di menu Tahun Ajaran setelah selesai mengedit.` : '';
  const current = menuGroups.flatMap((g) => g.items).find((i) => i.to === location.pathname)?.label || 'Dashboard Utama';

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/20 p-4"><Logo /></div>
      <nav className="flex-1 space-y-5 overflow-y-auto p-3">
        {menuGroups.map((group) => (
          <div key={group.title}>
            <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#bae6fd]">{group.title}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = location.pathname === item.to;
                return (
                  <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded px-3 py-2.5 text-sm font-semibold transition ${isActive ? 'bg-white text-[#0c4a6e] shadow-lg shadow-sky-950/30' : 'text-sky-50 hover:bg-white/10 hover:text-white'}`}>
                    <span className={`inline-flex shrink-0 ${active ? 'text-[#0369a1]' : (item.color || 'text-sky-300')}`}><Icon size={18} /></span> {item.label}
                  </NavLink>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-white/20 p-3">
        <div className="rounded bg-white p-3">
          <p className="text-sm font-semibold text-[#0c4a6e]">{user?.name}</p>
          <p className="text-xs font-semibold text-[#0ea5e9]">{user?.role}</p>
          <button onClick={onLogout} className="mt-3 inline-flex items-center gap-2 rounded-full bg-white px-3 py-2 text-xs font-semibold text-red-600 ring-1 ring-red-100 transition hover:bg-red-50"><LogOut size={15} /> Keluar</button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f0f9ff]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[280px] border-r border-sky-900 bg-[#075985] lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="animate-fade absolute inset-0 bg-[#0c4a6e]/40" onClick={() => setOpen(false)} />
          <aside className="animate-slide absolute inset-y-0 left-0 w-[85vw] max-w-[280px] bg-[#075985] shadow-2xl">{sidebar}</aside>
        </div>
      )}
      <div className="lg:pl-[280px]">
        <header className="fixed left-0 right-0 top-0 z-30 border-b border-[#e0f2fe] bg-white/90 backdrop-blur lg:left-[280px]">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-3 sm:px-4 md:px-6">
            <div className="flex items-center gap-3">
              <button onClick={() => setOpen(true)} className="rounded bg-[#e0f2fe] p-2 text-[#0c4a6e] lg:hidden" aria-label="Buka menu"><Menu size={20} /></button>
              <div>
                <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[#0ea5e9] sm:text-[11px]">{activeYear ? `Tahun Ajaran ${activeYear}` : 'Sistem Informasi Sekolah'}</p>
                <p className="truncate font-semibold text-[#0c4a6e]">{current}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => navigate('/komunikasi/notifikasi')} className="relative rounded-full bg-[#e0f2fe] p-2.5 text-[#0c4a6e]" aria-label="Notifikasi">
                <Bell size={19} />
                {unread > 0 && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#0ea5e9] text-[10px] font-semibold text-white">{unread}</span>}
              </button>
              <div className="hidden text-right sm:block">
                <p className="text-sm font-semibold leading-tight text-[#0c4a6e]">{user?.name}</p>
                <p className="text-[11px] font-semibold text-[#6b7f8c]">{user?.role}</p>
              </div>
            </div>
          </div>
        </header>
        <main key={location.pathname} className="page-transition mx-auto w-full max-w-7xl px-2.5 pt-20 pb-4 sm:px-4 sm:pb-6 md:px-6">
          {yearWarning && (
            <div role="alert" className={`mb-3 flex items-start gap-2 rounded-md border px-3 py-2.5 text-[13px] font-semibold ${endInfo.ended ? 'border-red-200 bg-red-50 text-red-700' : 'border-amber-200 bg-amber-50 text-amber-800'}`}>
              <AlertTriangle size={17} className="mt-0.5 shrink-0" />
              <span>{yearWarning}</span>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
