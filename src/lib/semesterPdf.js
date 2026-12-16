import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { isoOf, dispOf, dateInRange } from './attendance';

const pad = (n) => String(n).padStart(2, '0');

function todayLabel() {
  const d = new Date();
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

function countStatus(rows) {
  const c = { Hadir: 0, Sakit: 0, Izin: 0, Alpa: 0 };
  rows.forEach((r) => {
    const s = r.status || 'Hadir';
    if (c[s] !== undefined) c[s] += 1;
  });
  const total = rows.length;
  c.total = total;
  c.percent = total ? Math.round((c.Hadir / total) * 10000) / 100 : 0;
  return c;
}

const tableStyles = {
  theme: 'grid',
  styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, textColor: [30, 41, 59], lineColor: [226, 232, 240], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle' },
  headStyles: { fillColor: [7, 89, 133], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 8.5 },
  alternateRowStyles: { fillColor: [240, 249, 255] },
};

function sectionTitle(doc, text, y, margin) {
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(12, 74, 110);
  doc.text(text, margin, y);
}

// Unduh laporan satu semester: absensi siswa, absensi guru, dan nilai siswa.
export function downloadSemesterReportPdf({
  year = '-', semester = 'Ganjil', range = null,
  studentDetails = [], studentSummary = [], teacherAttendance = [], grades = [],
}) {
  const start = range?.start || '';
  const end = range?.end || '';
  const inRange = (r) => dateInRange(r.date, start, end);
  const detailRows = studentDetails.filter(inRange);
  const summaryRows = studentSummary.filter(inRange);
  const teacherRows = teacherAttendance.filter(inRange);

  const studentStats = detailRows.length
    ? countStatus(detailRows)
    : {
      Hadir: summaryRows.reduce((n, r) => n + (Number(r.present) || 0), 0),
      Sakit: summaryRows.reduce((n, r) => n + (Number(r.sick) || 0), 0),
      Izin: summaryRows.reduce((n, r) => n + (Number(r.excused) || 0), 0),
      Alpa: summaryRows.reduce((n, r) => n + (Number(r.absent) || 0), 0),
      total: 0, percent: 0,
    };
  if (!detailRows.length) {
    studentStats.total = studentStats.Hadir + studentStats.Sakit + studentStats.Izin + studentStats.Alpa;
    studentStats.percent = studentStats.total ? Math.round((studentStats.Hadir / studentStats.total) * 10000) / 100 : 0;
  }
  const teacherStats = countStatus(teacherRows);

  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 10;

  // Judul laporan.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(12, 74, 110);
  doc.text('TK KOBER YASPIMIYAH', pageWidth / 2, 14, { align: 'center' });
  doc.setFontSize(12);
  doc.text(`LAPORAN SEMESTER ${String(semester).toUpperCase()} TAHUN AJARAN ${year}`, pageWidth / 2, 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Periode: ${start ? dispOf(start) : '-'} s.d. ${end ? dispOf(end) : '-'}  |  Dicetak: ${todayLabel()}`, pageWidth / 2, 25, { align: 'center' });
  doc.setDrawColor(14, 165, 233);
  doc.setLineWidth(0.6);
  doc.line(margin, 28, pageWidth - margin, 28);

  // Ringkasan semester.
  const summaries = [
    ['Catatan Siswa', studentStats.total],
    ['Kehadiran Siswa', studentStats.percent + '%'],
    ['Catatan Guru', teacherStats.total],
    ['Kehadiran Guru', teacherStats.percent + '%'],
    ['Data Nilai', grades.length],
  ];
  const boxGap = 4;
  const boxWidth = (pageWidth - margin * 2 - boxGap * (summaries.length - 1)) / summaries.length;
  summaries.forEach(([label, value], i) => {
    const x = margin + i * (boxWidth + boxGap);
    doc.setFillColor(240, 249, 255);
    doc.setDrawColor(186, 230, 253);
    doc.roundedRect(x, 31, boxWidth, 13, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(107, 127, 140);
    doc.text(label, x + boxWidth / 2, 35.5, { align: 'center' });
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(12, 74, 110);
    doc.text(String(value), x + boxWidth / 2, 41, { align: 'center' });
  });

  // A. Absensi siswa.
  sectionTitle(doc, 'A. Absensi Siswa', 51, margin);
  const studentBody = detailRows.length
    ? [...detailRows].sort((a, b) => {
      const dateCmp = isoOf(b.date).localeCompare(isoOf(a.date));
      if (dateCmp !== 0) return dateCmp;
      const classCmp = String(a.class || '').localeCompare(String(b.class || ''));
      if (classCmp !== 0) return classCmp;
      return String(a.name || '').localeCompare(String(b.name || ''));
    }).map((r, i) => [
      i + 1, dispOf(isoOf(r.date)), r.class || '-', r.name || '-', r.nis || '-', r.status || 'Hadir', r.note || '-',
    ])
    : [['-', '-', '-', 'Belum ada data absensi siswa pada semester ini', '-', '-', '-']];

  autoTable(doc, {
    ...tableStyles,
    startY: 54,
    head: [['No', 'Tanggal', 'Kelas', 'Nama Siswa', 'NIS', 'Kehadiran', 'Keterangan']],
    body: studentBody,
    margin: { left: margin, right: margin, bottom: 16 },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' }, 1: { cellWidth: 28, halign: 'center' },
      2: { cellWidth: 20, halign: 'center' }, 3: { cellWidth: 95 }, 4: { cellWidth: 28, halign: 'center' },
      5: { cellWidth: 30, halign: 'center' }, 6: { cellWidth: 64 },
    },
  });

  // B. Absensi guru.
  doc.addPage();
  sectionTitle(doc, 'B. Absensi Guru', 16, margin);
  const teacherBody = teacherRows.length
    ? [...teacherRows].sort((a, b) => {
      const dateCmp = isoOf(b.date).localeCompare(isoOf(a.date));
      return dateCmp !== 0 ? dateCmp : String(a.name || '').localeCompare(String(b.name || ''));
    }).map((r, i) => [
      i + 1, dispOf(isoOf(r.date)), r.name || '-', r.in || '-', r.out || '-', r.status || 'Hadir',
    ])
    : [['-', '-', 'Belum ada data absensi guru pada semester ini', '-', '-', '-']];

  autoTable(doc, {
    ...tableStyles,
    startY: 20,
    head: [['No', 'Tanggal', 'Nama Guru', 'Masuk', 'Pulang', 'Status']],
    body: teacherBody,
    margin: { left: margin, right: margin, bottom: 16 },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' }, 1: { cellWidth: 34, halign: 'center' },
      2: { cellWidth: 115 }, 3: { cellWidth: 42, halign: 'center' },
      4: { cellWidth: 42, halign: 'center' }, 5: { cellWidth: 30, halign: 'center' },
    },
  });

  // C. Nilai siswa.
  doc.addPage();
  sectionTitle(doc, 'C. Nilai Siswa', 16, margin);
  const sortedGrades = [...grades].sort((a, b) =>
    String(a.class || '').localeCompare(String(b.class || '')) ||
    String(a.name || '').localeCompare(String(b.name || '')) ||
    String(a.subject || '').localeCompare(String(b.subject || ''))
  );
  const gradeBody = sortedGrades.length
    ? sortedGrades.map((g, i) => [
      i + 1, g.name || '-', g.class || '-', g.subject || '-',
      g.daily ?? '-', g.mid ?? '-', g.final ?? '-', g.total ?? '-', g.predikat || '-',
    ])
    : [['-', '-', '-', 'Belum ada data nilai pada tahun ajaran ini', '-', '-', '-', '-', '-']];

  autoTable(doc, {
    ...tableStyles,
    startY: 20,
    head: [['No', 'Nama Siswa', 'Kelas', 'Mata Pelajaran', 'Harian', 'UTS', 'UAS', 'Nilai Akhir', 'Predikat']],
    body: gradeBody,
    margin: { left: margin, right: margin, bottom: 16 },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' }, 1: { cellWidth: 75 }, 2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 75 }, 4: { cellWidth: 22, halign: 'center' }, 5: { cellWidth: 22, halign: 'center' },
      6: { cellWidth: 22, halign: 'center' }, 7: { cellWidth: 28, halign: 'center' }, 8: { cellWidth: 26, halign: 'center' },
    },
  });

  // Keterangan.
  const notes = [
    `Periode laporan: Semester ${semester} tahun ajaran ${year}, ${start ? dispOf(start) : '-'} sampai ${end ? dispOf(end) : '-'}.`,
    `Absensi siswa: ${studentStats.total} catatan, Hadir ${studentStats.Hadir} (${studentStats.percent}%), Sakit ${studentStats.Sakit}, Izin ${studentStats.Izin}, Alpa ${studentStats.Alpa}.`,
    `Absensi guru: ${teacherStats.total} catatan, Hadir ${teacherStats.Hadir} (${teacherStats.percent}%), Sakit ${teacherStats.Sakit}, Izin ${teacherStats.Izin}, Alpa ${teacherStats.Alpa}.`,
    `Nilai siswa: ${grades.length} data nilai pada tahun ajaran ${year}.`,
  ];
  let y = (doc.lastAutoTable?.finalY || 20) + 10;
  if (y + 10 + notes.length * 5 > pageHeight - 12) {
    doc.addPage();
    y = 16;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(12, 74, 110);
  doc.text('Keterangan:', margin, y);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  notes.forEach((note, i) => {
    const lines = doc.splitTextToSize(`${i + 1}. ${note}`, pageWidth - margin * 2);
    doc.text(lines, margin, y + 5.5 + i * 5);
  });

  // Nomor halaman.
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 130, 140);
    doc.text(`Halaman ${p} dari ${pages}`, pageWidth - margin, pageHeight - 6, { align: 'right' });
    doc.text('TK Kober Yaspimiyah - Sistem Informasi Sekolah', margin, pageHeight - 6);
  }

  const slug = String(year).replace(/[^0-9A-Za-z]+/g, '-');
  doc.save(`laporan-semester-${String(semester).toLowerCase()}-${slug}.pdf`);
}
