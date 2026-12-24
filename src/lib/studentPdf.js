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

function inRange(date, start, end) {
  const iso = isoOf(date);
  return iso && iso >= start && iso <= end;
}

// Ringkasan status kehadiran dari daftar baris absensi.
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

// Unduh riwayat absensi siswa 30 hari terakhir dalam bentuk PDF.
// details = daftar absensi per siswa; summary = rekap absensi per tanggal/kelas.
export function downloadStudentAttendancePdf({ details = [], summary = [], className = '' }) {
  const { start, end } = range30();
  const matchClass = (r) => !className || r.class === className;

  // Utamakan data per siswa. Jika kosong, pakai rekap tanggal/kelas.
  const detailRows = details.filter((d) => matchClass(d) && inRange(d.date, start, end));
  const summaryRows = summary.filter((s) => matchClass(s) && inRange(s.date, start, end));
  const useDetail = detailRows.length > 0;

  const rows = useDetail
    ? [...detailRows].sort((a, b) => {
      const dateCmp = isoOf(b.date).localeCompare(isoOf(a.date));
      if (dateCmp !== 0) return dateCmp;
      const classCmp = String(a.class || '').localeCompare(String(b.class || ''));
      if (classCmp !== 0) return classCmp;
      return String(a.name || '').localeCompare(String(b.name || ''));
    }).map((r, i) => [
      i + 1,
      dispOf(isoOf(r.date)),
      r.class || '-',
      r.name || '-',
      r.nis || '-',
      r.status || 'Hadir',
      r.note || '-',
    ])
    : [...summaryRows].sort((a, b) => isoOf(b.date).localeCompare(isoOf(a.date))).map((r, i) => [
      i + 1,
      dispOf(isoOf(r.date)),
      r.class || '-',
      `${r.present || 0} hadir`,
      '-',
      `${r.percent || 0}%`,
      `Sakit ${r.sick || 0}, Izin ${r.excused || 0}, Alpa ${r.absent || 0}`,
    ]);

  const stats = useDetail
    ? countStatus(detailRows)
    : {
      Hadir: summaryRows.reduce((n, r) => n + (Number(r.present) || 0), 0),
      Sakit: summaryRows.reduce((n, r) => n + (Number(r.sick) || 0), 0),
      Izin: summaryRows.reduce((n, r) => n + (Number(r.excused) || 0), 0),
      Alpa: summaryRows.reduce((n, r) => n + (Number(r.absent) || 0), 0),
      total: 0,
      percent: 0,
    };
  if (!useDetail) {
    stats.total = stats.Hadir + stats.Sakit + stats.Izin + stats.Alpa;
    stats.percent = stats.total ? Math.round((stats.Hadir / stats.total) * 10000) / 100 : 0;
  }

  const dayCount = new Set((useDetail ? detailRows : summaryRows).map((r) => isoOf(r.date))).size;
  const studentCount = new Set(detailRows.map((r) => r.nis || r.name)).size;
  const classNames = [...new Set(detailRows.map((r) => r.class).filter(Boolean))];
  const rowsByClass = classNames.map((cls) => [cls, detailRows.filter((r) => r.class === cls)]);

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
  doc.text(`LAPORAN RIWAYAT ABSENSI SISWA${className ? ` KELAS ${className.toUpperCase()}` : ''}`, pageWidth / 2, 20, { align: 'center' });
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

  autoTable(doc, {
    startY: 48,
    head: [['No', 'Tanggal', 'Kelas', useDetail ? 'Nama Siswa' : 'Jumlah Hadir', 'NIS', useDetail ? 'Kehadiran' : 'Persentase', useDetail ? 'Keterangan' : 'Rincian']],
    body: rows.length ? rows : [['-', '-', '-', 'Belum ada data absensi pada 30 hari terakhir', '-', '-', '-']],
    theme: 'grid',
    margin: { left: margin, right: margin, bottom: 16 },
    styles: { font: 'helvetica', fontSize: 8.5, cellPadding: 2, textColor: [30, 41, 59], lineColor: [226, 232, 240], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [7, 89, 133], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 8.5 },
    alternateRowStyles: { fillColor: [240, 249, 255] },
    columnStyles: {
      0: { cellWidth: 12, halign: 'center' },
      1: { cellWidth: 30, halign: 'center' },
      2: { cellWidth: 22, halign: 'center' },
      3: { cellWidth: 90 },
      4: { cellWidth: 30, halign: 'center' },
      5: { cellWidth: 30, halign: 'center' },
      6: { cellWidth: 63 },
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
    `Jumlah hari yang memiliki catatan absensi: ${dayCount} hari.`,
    `Total catatan kehadiran: ${stats.total} catatan, dengan rincian Hadir ${stats.Hadir} (${stats.percent}%), Sakit ${stats.Sakit}, Izin ${stats.Izin}, dan Alpa ${stats.Alpa}.`,
    `Jumlah siswa dengan catatan absensi pada periode ini: ${studentCount} siswa.`,
  ];
  if (useDetail) {
    if (className) {
      notes.push(`Kelas ${className}: Hadir ${stats.Hadir}, Sakit ${stats.Sakit}, Izin ${stats.Izin}, Alpa ${stats.Alpa} (kehadiran ${stats.percent}%).`);
    } else {
      for (const [cls, clsRows] of rowsByClass) {
        const st = countStatus(clsRows);
        notes.push(`Kelas ${cls}: Hadir ${st.Hadir}, Sakit ${st.Sakit}, Izin ${st.Izin}, Alpa ${st.Alpa} (kehadiran ${st.percent}%).`);
      }
    }
  } else if (rows.length) {
    notes.push('Data per siswa belum tersedia, sehingga laporan memakai rekap absensi per tanggal dan kelas.');
  }
  notes.push(`Laporan dicetak pada tanggal ${todayLabel()}.`);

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

  const clsSlug = className ? `-${className.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}` : '';
  doc.save(`riwayat-absensi-siswa${clsSlug}-30-hari.pdf`);
}
