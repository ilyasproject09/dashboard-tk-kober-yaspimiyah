import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bell, CalendarDays, ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { useCollection } from '../lib/crud';
import {
  activities as seedActivities, announcements as seedAnnouncements, classes as seedClasses,
  notifications as seedNotifications, teachers as seedTeachers,
  students as seedStudents, studentAttendance as seedStudentAttendance,
  teacherAttendance as seedTeacherAttendance,
} from '../data/dummy';
import { activeYearRange, attendanceNotices } from '../lib/attendance';
import { Badge, Card, PageHeader, SkeletonBox, SkeletonCards, SkeletonList } from '../components/ui';

const barColors = ['bg-sky-500', 'bg-violet-500', 'bg-amber-500'];

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export default function Dashboard() {
  const { rows: classes, loading: loadingClasses, saving: savingClasses } = useCollection('classes', seedClasses);
  const { rows: teachers, loading: loadingTeachers, saving: savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: students, loading: loadingStudents, saving: savingStudents } = useCollection('students', seedStudents);
  const { rows: announcements, loading: loadingAnnouncements, saving: savingAnnouncements } = useCollection('announcements', seedAnnouncements);
  const { rows: activities, loading: loadingActivities, saving: savingActivities } = useCollection('activities', seedActivities);
  const { rows: notifications, loading: loadingNotifications, saving: savingNotifications } = useCollection('notifications', seedNotifications);
  const { rows: studentAttendance, loading: loadingStudentAttendance } = useCollection('studentAttendance', seedStudentAttendance);
  const { rows: teacherAttendance, loading: loadingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: years } = useCollection('academicYears', []);

  const perClass = classes.map((c) => { const list = students.filter((s) => s.class === c.name); return { name: c.name, total: list.length, male: list.filter((s) => s.gender === 'L').length, female: list.filter((s) => s.gender === 'P').length }; });
  const totalStudents = students.length;
  const maxStudents = Math.max(1, ...perClass.map((c) => c.total));
  const unread = notifications.filter((n) => !n.read).length;
  const yearRange = activeYearRange(years);
  const attendanceItems = useMemo(() => attendanceNotices({ studentAttendance, teacherAttendance, classes, range: yearRange }), [studentAttendance, teacherAttendance, classes, yearRange?.start, yearRange?.end]);
  const totalUnread = unread + attendanceItems.length;
  const loadingFeed = loadingNotifications || loadingStudentAttendance || loadingTeacherAttendance;
  const toIso = (v) => { const m = String(v || '').match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(v || ''); };
  const sortedActivities = [...activities].sort((a, b) => toIso(a.date).localeCompare(toIso(b.date)));
  const cards = [
    { label: 'Total Siswa', value: totalStudents, note: 'Siswa terdaftar', bg: 'bg-sky-500', icon: UserRound, to: '/master/siswa' },
    { label: 'Guru dan Staf', value: teachers.length, note: 'Tenaga pendidik aktif', bg: 'bg-teal-500', icon: BarChart3, to: '/master/guru' },
    { label: 'Jumlah Kelas', value: classes.length, note: 'Kelas tahun ini', bg: 'bg-violet-500', icon: CalendarDays, to: '/master/siswa' },
    { label: 'Notif Belum Dibaca', value: totalUnread, note: totalUnread > 0 ? 'Ada notifikasi baru' : 'Semua sudah dibaca', bg: totalUnread > 0 ? 'bg-red-500' : 'bg-amber-500', valueColor: totalUnread > 0 ? 'text-red-600' : '', icon: Bell, to: '/komunikasi/notifikasi' },
  ];

  return (
    <div>
      <PageHeader title="Dashboard Utama" subtitle="Tahun ajaran 2026/2027" />

      {(loadingClasses || loadingTeachers || loadingStudents) ? <SkeletonCards count={4} /> : (
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4 xl:grid-cols-4">
        {cards.map((c) => (
          <Link key={c.label} to={c.to} className="block h-full rounded-md transition hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0ea5e9]" aria-label={`Buka ${c.label}`}>
            <Card className="h-full !p-3 sm:!p-4">
              <div className="flex h-full items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] text-[#6b7f8c]" title={c.label}>{c.label}</p>
                  <p className={`mt-1 text-2xl font-semibold sm:text-3xl ${c.valueColor || 'text-[#0c4a6e]'}`}>{c.value}</p>
                  <p className="mt-1 truncate text-xs text-[#6b7f8c]" title={c.note}>{c.note}</p>
                </div>
                <span className={`shrink-0 rounded-md ${c.bg} p-2 text-white shadow-lg sm:p-3`}><c.icon size={20} /></span>
              </div>
            </Card>
          </Link>
        ))}
      </div>)}

      <div className="mt-2.5 grid items-start gap-2.5 sm:mt-4 sm:gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-2.5 sm:gap-4 lg:col-span-2">
        <Card>
          <h2 className="font-semibold text-[#0c4a6e]">Siswa per kelas</h2>
          <div className="mt-5 space-y-4 sm:space-y-5">
            {(loadingClasses || loadingStudents) ? (
              <div role="status" aria-label="Memuat data..." className="space-y-4"><span className="sr-only">Memuat data...</span>{[0,1].map((i)=>(<div key={i} className="grid grid-cols-[64px_1fr_72px] items-center gap-3 sm:grid-cols-[80px_1fr_88px]"><SkeletonBox className="h-3" /><SkeletonBox className="h-3 rounded-full" /><SkeletonBox className="h-3" /></div>))}</div>
            ) : (<>
            {perClass.map((c, i) => {
              const total = c.total;
              const pct = maxStudents ? Math.max(8, Math.round((total / maxStudents) * 100)) : 0;
              return (
                <div key={c.name} className="grid grid-cols-[64px_1fr_72px] items-center gap-3 sm:grid-cols-[80px_1fr_88px]">
                  <span className="text-[13px] font-semibold text-[#0c4a6e]">{c.name}</span>
                  <div className="flex h-2.5 items-center overflow-hidden rounded-full bg-[#f0f9ff] sm:h-3">
                    <div className={`h-full rounded-full ${barColors[i % barColors.length]}`} style={{ width: pct + '%' }} />
                  </div>
                  <span className="text-right text-[13px] font-semibold whitespace-nowrap text-[#0c4a6e]">{total} siswa</span>
                </div>
              );
            })}
            {perClass.length === 0 && !loadingClasses && !loadingStudents && <p className="text-sm text-[#6b7f8c]">Belum ada data kelas.</p>}
            </>)}
          </div>
          <p className="mt-3 text-xs text-[#6b7f8c]">Ikuti Data Siswa.</p>
        </Card>

        <Card>
          <h2 className="font-semibold text-[#0c4a6e]">Kegiatan mendatang</h2>
          <div className="mt-3 space-y-3">
            {loadingActivities ? <SkeletonList rows={3} /> : (<>
            {sortedActivities.slice(0, 3).map((a) => (
              <article key={a.id} className="flex items-center justify-between gap-3 rounded-md bg-[#f0f9ff] p-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#0c4a6e]">{a.title}</h3>
                  <p className="text-xs text-[#57707f]">{a.place}</p>
                </div>
                <div className="text-right">
                  <Badge>{a.category}</Badge>
                  <p className="mt-1 text-[11px] font-semibold text-[#0ea5e9]">{a.date}</p>
                </div>
              </article>
            ))}
            {activities.length === 0 && !loadingActivities && <p className="text-sm text-[#6b7f8c]">Belum ada kegiatan.</p>}
            </>)}
          </div>
        </Card>
        </div>

        <Card>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-semibold text-[#0c4a6e]"><Bell size={18} className="text-[#0ea5e9]" /> Notifikasi terbaru</h2>
            <Badge tone={totalUnread > 0 ? 'green' : undefined}>{totalUnread} belum dibaca</Badge>
          </div>
          <div className="mt-3 space-y-3">
            {loadingFeed ? <SkeletonList rows={3} /> : (<>
            {attendanceItems.map((n) => (
              <Link key={n.id} to={n.to} className="block rounded-md border border-amber-200 bg-amber-50 p-3 transition hover:bg-amber-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[13px] font-semibold text-amber-800">{n.title}</p>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">Absensi</span>
                </div>
                <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-amber-800">{n.message}</p>
                <p className="mt-1 text-[11px] font-semibold text-amber-700">{n.time}</p>
              </Link>
            ))}
            {notifications.slice(0, Math.max(1, 4 - attendanceItems.length)).map((n) => (
              <Link key={n.id} to="/komunikasi/notifikasi" className="block rounded-md bg-[#f0f9ff] p-3 transition hover:bg-[#e0f2fe]">
                <p className="text-[13px] font-semibold text-[#0c4a6e]">{n.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs leading-5 text-[#57707f]">{n.message}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#0ea5e9]">{n.time}</p>
              </Link>
            ))}
            {attendanceItems.length === 0 && notifications.length === 0 && !loadingFeed && <p className="text-sm text-[#6b7f8c]">Belum ada notifikasi.</p>}
            </>)}
          </div>
        </Card>
      </div>

      <div className="mt-2.5 grid items-start gap-2.5 sm:mt-4 sm:gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-[#0c4a6e]">Pengumuman terbaru</h2>
          <div className="mt-3 space-y-3">
            {loadingAnnouncements ? <SkeletonList rows={3} /> : (<>
            {announcements.slice(0, 3).map((a) => (
              <article key={a.id} className="rounded-md border border-[#e0f2fe] p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-[#0c4a6e]">{a.title}</h3>
                  <Badge>{a.category}</Badge>
                </div>
                <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-[#57707f]">{a.excerpt}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#0ea5e9]">{a.date}</p>
              </article>
            ))}
            {announcements.length === 0 && !loadingAnnouncements && <p className="text-sm text-[#6b7f8c]">Belum ada pengumuman.</p>}
            </>)}
          </div>
        </Card>

      </div>
    </div>
  );
}
