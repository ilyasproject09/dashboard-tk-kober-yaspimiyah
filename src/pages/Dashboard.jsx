import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Bell, CalendarDays, ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { useCollection } from '../lib/crud';
import {
  activities as seedActivities, announcements as seedAnnouncements, classes as seedClasses,
  notifications as seedNotifications, calendarEvents as seedCalendar, teachers as seedTeachers,
  students as seedStudents, studentAttendance as seedStudentAttendance,
  teacherAttendance as seedTeacherAttendance,
} from '../data/dummy';
import { activeYearRange, attendanceNotices } from '../lib/attendance';
import { Badge, Card, PageHeader, SkeletonBox, SkeletonCards, SkeletonList } from '../components/ui';

const barColors = ['bg-sky-500', 'bg-violet-500', 'bg-amber-500'];

const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function MiniCalendar({ events }) {
  const now = new Date();
  const [cursor, setCursor] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const { y, m } = cursor;
  const first = new Date(y, m, 1);
  const lead = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const keyOf = (d) => `${String(d).padStart(2, '0')}-${String(m + 1).padStart(2, '0')}-${y}`;
  const byDate = {};
  events.forEach((e) => { if (e.date) (byDate[String(e.date)] ||= []).push(e); });
  const move = (d) => setCursor(({ y: yy, m: mm }) => { const t = new Date(yy, mm + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; });
  const cells = [];
  for (let i = 0; i < lead; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  const isToday = (d) => now.getFullYear() === y && now.getMonth() === m && now.getDate() === d;
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={() => move(-1)} className="rounded-full bg-[#f0f9ff] p-1.5 text-[#0c4a6e]" aria-label="Bulan sebelumnya"><ChevronLeft size={16} /></button>
        <p className="text-sm font-semibold text-[#0c4a6e]">{MONTHS[m]} {y}</p>
        <button type="button" onClick={() => move(1)} className="rounded-full bg-[#f0f9ff] p-1.5 text-[#0c4a6e]" aria-label="Bulan berikutnya"><ChevronRight size={16} /></button>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {DAYS.map((d) => <span key={d} className="text-[10px] font-semibold uppercase tracking-wide text-[#0369a1]">{d}</span>)}
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />;
          const ev = byDate[keyOf(d)];
          return (
            <span key={d} title={ev ? ev.map((e) => e.title).join(', ') : ''} className={`flex aspect-square items-center justify-center rounded text-xs font-semibold ${isToday(d) ? 'bg-[#0ea5e9] text-white' : ev ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300' : 'text-[#33523f]'}`}>{d}</span>
          );
        })}
      </div>
      <div className="mt-3 space-y-1.5">
        {events.filter((e) => { const p = String(e.date || '').split('-'); return p.length === 3 && Number(p[1]) - 1 === m && Number(p[2]) === y; }).slice(0, 3).map((e) => (
          <p key={e.id} className="truncate text-xs text-[#57707f]"><span className="font-semibold text-amber-700">{e.date}</span> · {e.title}</p>
        ))}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { rows: classes, loadingClasses, savingClasses } = useCollection('classes', seedClasses);
  const { rows: teachers, loadingTeachers, savingTeachers } = useCollection('teachers', seedTeachers);
  const { rows: students, loadingStudents, savingStudents } = useCollection('students', seedStudents);
  const { rows: announcements, loadingAnnouncements, savingAnnouncements } = useCollection('announcements', seedAnnouncements);
  const { rows: activities, loadingActivities, savingActivities } = useCollection('activities', seedActivities);
  const { rows: notifications, loadingNotifications, savingNotifications } = useCollection('notifications', seedNotifications);
  const { rows: studentAttendance, loading: loadingStudentAttendance } = useCollection('studentAttendance', seedStudentAttendance);
  const { rows: teacherAttendance, loading: loadingTeacherAttendance } = useCollection('teacherAttendance', seedTeacherAttendance);
  const { rows: calendar, loadingCalendar, savingCalendarEvents } = useCollection('calendarEvents', seedCalendar);
  const { rows: years } = useCollection('academicYears', []);

  const perClass = classes.map((c) => { const list = students.filter((s) => s.class === c.name); return { name: c.name, total: list.length, male: list.filter((s) => s.gender === 'L').length, female: list.filter((s) => s.gender === 'P').length }; });
  const totalStudents = students.length;
  const maxStudents = Math.max(1, ...perClass.map((c) => c.total));
  const unread = notifications.filter((n) => !n.read).length;
  const yearRange = activeYearRange(years);
  const attendanceItems = useMemo(() => attendanceNotices({ studentAttendance, teacherAttendance, range: yearRange }), [studentAttendance, teacherAttendance, yearRange?.start, yearRange?.end]);
  const totalUnread = unread + attendanceItems.length;
  const loadingFeed = loadingNotifications || loadingStudentAttendance || loadingTeacherAttendance;
  const toIso = (v) => { const m = String(v || '').match(/^(\d{2})-(\d{2})-(\d{4})$/); return m ? `${m[3]}-${m[2]}-${m[1]}` : String(v || ''); };
  const sortedActivities = [...activities].sort((a, b) => toIso(a.date).localeCompare(toIso(b.date)));
  const calendarWithActivities = [
    ...calendar,
    ...activities.map((a) => ({ id: 'agenda-' + a.id, date: a.date, title: a.title })),
  ];

  const cards = [
    { label: 'Total Siswa', value: totalStudents, note: 'TK dan Kober', bg: 'bg-sky-500', icon: UserRound, to: '/master/siswa' },
    { label: 'Guru dan Staf', value: teachers.length, note: 'Tenaga pendidik aktif', bg: 'bg-teal-500', icon: BarChart3, to: '/master/guru' },
    { label: 'Jumlah Kelas', value: classes.length, note: 'Kelas tahun ini', bg: 'bg-violet-500', icon: CalendarDays, to: '/akademik/wali-kelas' },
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

        <Card>
          <h2 className="flex items-center gap-2 font-semibold text-[#0c4a6e]"><CalendarDays size={18} className="text-[#0ea5e9]" /> Kalender</h2>
          <div className="mt-3">
            {loadingCalendar ? (<div role="status" aria-label="Memuat data..." className="space-y-2"><span className="sr-only">Memuat data...</span><SkeletonBox className="h-8 w-full" /><div className="grid grid-cols-7 gap-1">{Array.from({length:35}).map((_,i)=><SkeletonBox key={i} className="aspect-square" />)}</div><SkeletonBox className="h-3 w-2/3" /></div>) : <MiniCalendar events={calendarWithActivities} />}
          </div>
          <p className="mt-3 text-xs text-[#6b7f8c]">Tanggal kuning = ada agenda.</p>
        </Card>
      </div>
    </div>
  );
}
