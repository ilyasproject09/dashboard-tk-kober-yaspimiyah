import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

const pad = (n) => String(n).padStart(2, '0');

function todayLabel() {
  const d = new Date();
  return `${pad(d.getDate())}-${pad(d.getMonth() + 1)}-${d.getFullYear()}`;
}

// Hitung keterangan ringkas dari data siswa untuk ditaruh di bawah tabel PDF.
function buildNotes(rows) {
  const total = rows.length;
  const male = rows.filter((s) => s.gender === 'L').length;
  const female = rows.filter((s) => s.gender === 'P').length;
  const tk = rows.filter((s) => s.class === 'TK').length;
  const kober = rows.filter((s) => s.class === 'Kober').length;
  const active = rows.filter((s) => !s.status || s.status === 'Aktif').length;
  const withParent = rows.filter((s) => s.parent && s.parentPhone).length;
  const withAddress = rows.filter((s) => s.address).length;
  return [
    `Total siswa: ${total} orang, terdiri dari ${male} laki-laki dan ${female} perempuan.`,
    `Jumlah siswa kelas TK: ${tk} orang dan kelas Kober: ${kober} orang.`,
    `Siswa berstatus aktif: ${active} orang dari total ${total} siswa.`,
    `Siswa dengan data orang tua / wali dan nomor telepon lengkap: ${withParent} orang.`,
    `Siswa dengan alamat lengkap: ${withAddress} orang.`,
    `Laporan dicetak pada tanggal ${todayLabel()}.`,
  ];
}

export function downloadStudentReportPdf(students) {
  const rows = [...students].sort((a, b) => {
    const c = String(a.class || '').localeCompare(String(b.class || ''));
    return c !== 0 ? c : String(a.name || '').localeCompare(String(b.name || ''));
  });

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
  doc.text('LAPORAN DATA SISWA', pageWidth / 2, 20, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Tahun Ajaran 2026/2027 - Ganjil  |  Dicetak: ${todayLabel()}`, pageWidth / 2, 25, { align: 'center' });
  doc.setDrawColor(14, 165, 233);
  doc.setLineWidth(0.6);
  doc.line(margin, 28, pageWidth - margin, 28);

  // Ringkasan jumlah siswa.
  const total = rows.length;
  const male = rows.filter((s) => s.gender === 'L').length;
  const female = rows.filter((s) => s.gender === 'P').length;
  const tk = rows.filter((s) => s.class === 'TK').length;
  const kober = rows.filter((s) => s.class === 'Kober').length;
  const summaries = [
    ['Total Siswa', total],
    ['Laki-laki', male],
    ['Perempuan', female],
    ['Kelas TK', tk],
    ['Kelas Kober', kober],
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

  const body = rows.map((s, i) => [
    i + 1,
    s.name || '-',
    s.nis || '-',
    s.nisn || '-',
    s.class || '-',
    s.gender === 'L' ? 'L' : s.gender === 'P' ? 'P' : '-',
    s.birthPlace || '-',
    s.birth || '-',
    s.parent || '-',
    s.parentPhone || s.phone || '-',
    s.address || '-',
    s.status || 'Aktif',
  ]);

  autoTable(doc, {
    startY: 48,
    head: [['No', 'Nama Siswa', 'NIS', 'NISN', 'Kelas', 'JK', 'Tempat Lahir', 'Tanggal Lahir', 'Orang Tua / Wali', 'No. Telepon', 'Alamat', 'Status']],
    body,
    theme: 'grid',
    margin: { left: margin, right: margin, bottom: 16 },
    styles: { font: 'helvetica', fontSize: 8, cellPadding: 2, textColor: [30, 41, 59], lineColor: [226, 232, 240], lineWidth: 0.2, overflow: 'linebreak', valign: 'middle' },
    headStyles: { fillColor: [7, 89, 133], textColor: [255, 255, 255], fontStyle: 'bold', halign: 'center', fontSize: 8 },
    alternateRowStyles: { fillColor: [240, 249, 255] },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 38 },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 20, halign: 'center' },
      4: { cellWidth: 14, halign: 'center' },
      5: { cellWidth: 10, halign: 'center' },
      6: { cellWidth: 26 },
      7: { cellWidth: 20, halign: 'center' },
      8: { cellWidth: 32 },
      9: { cellWidth: 24 },
      10: { cellWidth: 44 },
      11: { cellWidth: 16, halign: 'center' },
    },
  });

  // Keterangan di bawah tabel.
  let y = (doc.lastAutoTable?.finalY || 48) + 8;
  const notes = buildNotes(rows);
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
    const text = `${i + 1}. ${note}`;
    const lines = doc.splitTextToSize(text, pageWidth - margin * 2);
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

  doc.save('laporan-siswa.pdf');
}
