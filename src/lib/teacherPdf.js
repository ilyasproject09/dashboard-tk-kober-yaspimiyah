import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { isoOf, dispOf, todayIso } from './attendance';

const pad = (n) => String(n).padStart(2, '0');

function todayLabel() {
  const d = new Date();
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// Rentang 30 hari terakhir sampai hari ini (termasuk hari ini).
function range30() {
  const today = todayIso();
  const d = new Date(today + 'T00:00:00');
  const startDate = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 29);
  const start = `${startDate.getFullYear()}-${pad(startDate.getMonth() + 1)}-${pad(startDate.getDate())}`;
  return { start, end: today };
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

// Unduh riwayat absensi guru 30 hari terakhir dalam bentuk PDF.
export function downloadTeacherAttendancePdf({ rows = [] }) {
  const { start, end } = range30();
  const inRange = rows.filter((r) => { const iso = isoOf(r.date); return iso && iso >= start && iso <= end; });
  const sorted = [...inRange].sort((a, b) => {
    const dateCmp = isoOf(b.date).localeCompare(isoOf(a.date));
    return dateCmp !== 0 ? dateCmp : String(a.name || '').localeCompare(String(b.name || ''));
  });
  const stats = countStatus(inRange);
  const dayCount = new Set(inRange.map((r) => isoOf(r.date))).size;
  const teacherCount = new Set(inRange.map((r) => r.name)).size;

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
  doc.text('LAPORAN RIWAYAT ABSENSI GURU', pageWidth / 2, 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Periode 30 hari terakhir: ${dispOf(start)} s.d. ${dispOf(end)}  |  Dicetak: ${todayLabel()}`, pageWidth / 2, 25, { align: 'center' });
  doc.setDrawColor(14, 165, 233);
  doc.setLineWidth(0.6);
  doc.line(margin, 28, pageWidth - margin, 28);

  // Ringkasan kehadiran.
  const summaries = [
    ['Total Catatan', stats.total],
    ['Hadir', stats.Hadir],
    ['Sakit', stats.Sakit],
    ['Izin', stats.Izin],
    ['Alpa', stats.Alpa],
    ['Kehadiran', stats.percent + '%'],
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

  const body = sorted.length
    ? sorted.map((r, i) => [
      i + 1,
      dispOf(isoOf(r.date)),
      r.name || '-',
      r.in || '-',
      r.out || '-',
      r.status || 'Hadir',
    ])
    : [['-', '-', 'Belum ada data absensi guru pada 30 hari terakhir', '-', '-', '-']];

  autoTable(doc, {
    startY: 48,
    head: [['No', 'Tanggal', 'Nama Guru', 'Masuk', 'Pulang', 'Status']],
    body,
    theme: 'grid',
    margin: { left: margin, right: margin, bottom: 16 },
    styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.2, textColor: [30, 41, 59], lineColor: [226, 232, 240], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [7, 89, 133], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 9 },
    alternateRowStyles: { fillColor: [240, 249, 255] },
    columnStyles: {
      0: { cellWidth: 14, halign: 'center' },
      1: { cellWidth: 34, halign: 'center' },
      2: { cellWidth: 110 },
      3: { cellWidth: 42, halign: 'center' },
      4: { cellWidth: 42, halign: 'center' },
      5: { cellWidth: 35, halign: 'center' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5) {
        const v = String(data.cell.raw || '');
        if (v === 'Alpa') data.cell.styles.textColor = [185, 28, 28];
        else if (v === 'Sakit' || v === 'Izin') data.cell.styles.textColor = [180, 83, 9];
        else if (v === 'Hadir') data.cell.styles.textColor = [21, 128, 61];
        if (['Alpa', 'Sakit', 'Izin', 'Hadir'].includes(v)) data.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // Keterangan di bawah tabel.
  const notes = [
    `Periode laporan: 30 hari terakhir, ${dispOf(start)} sampai ${dispOf(end)}.`,
    `Jumlah hari yang memiliki catatan absensi guru: ${dayCount} hari.`,
    `Total catatan kehadiran guru: ${stats.total} catatan, dengan rincian Hadir ${stats.Hadir} (${stats.percent}%), Sakit ${stats.Sakit}, Izin ${stats.Izin}, dan Alpa ${stats.Alpa}.`,
    `Jumlah guru dengan catatan absensi pada periode ini: ${teacherCount} guru.`,
    `Laporan dicetak pada tanggal ${todayLabel()}.`,
  ];

  let y = (doc.lastAutoTable?.finalY || 48) + 8;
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

  doc.save('riwayat-absensi-guru-30-hari.pdf');
}
