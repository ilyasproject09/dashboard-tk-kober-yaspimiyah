import * as XLSX from 'xlsx';

// Kolom template mengikuti tabel Data Siswa.
export const STUDENT_EXCEL_COLUMNS = [
  { key: 'name', label: 'Nama Siswa', required: true },
  { key: 'nis', label: 'NIS' },
  { key: 'nisn', label: 'NISN' },
  { key: 'class', label: 'Kelas' },
  { key: 'gender', label: 'Jenis Kelamin' },
  { key: 'birthPlace', label: 'Tempat Lahir' },
  { key: 'birth', label: 'Tanggal Lahir' },
  { key: 'address', label: 'Alamat' },
  { key: 'parent', label: 'Nama Orang Tua / Wali' },
  { key: 'parentPhone', label: 'No. Telepon Wali' },
  { key: 'status', label: 'Status' },
];

const HEADER_LABELS = STUDENT_EXCEL_COLUMNS.map((c) => (c.required ? `${c.label} *` : c.label));

export function downloadStudentTemplate(className = '') {
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([HEADER_LABELS]);
  ws['!cols'] = HEADER_LABELS.map((h) => ({ wch: Math.max(14, h.length + 4) }));
  XLSX.utils.book_append_sheet(wb, ws, 'Siswa');
  const petunjuk = XLSX.utils.aoa_to_sheet([
    ['Petunjuk pengisian template Data Siswa'],
    ['1. Isi data mulai baris ke-2 pada sheet "Siswa". Jangan ubah nama kolom.'],
    ['2. Hanya kolom bertanda * (Nama Siswa) yang wajib diisi. Kolom lain boleh dikosongkan dan dilengkapi lewat edit data nanti.'],
    ['3. Kelas (opsional): tulis nama kelas bebas. Nama yang sama digabung jadi satu kelas; nama yang belum ada otomatis dibuat.'],
    ['4. Jenis Kelamin: Laki-laki atau Perempuan (opsional).'],
    ['5. Tanggal Lahir: format dd-mm-yyyy (contoh: 17-08-2021).'],
    ['6. Status: Aktif, Nonaktif, Lulus, atau Selesai. Kosongkan untuk Aktif.'],
    ['7. NIS (opsional) harus unik bila diisi, tidak boleh sama dengan siswa lain.'],
  ]);
  petunjuk['!cols'] = [{ wch: 80 }];
  XLSX.utils.book_append_sheet(wb, petunjuk, 'Petunjuk');
  XLSX.writeFile(wb, 'template-data-siswa.xlsx');
}

const pad = (n) => String(n).padStart(2, '0');
const clean = (v) => (v === undefined || v === null ? '' : String(v).trim());
const normKey = (s) => clean(s).toLowerCase().replace(/\*/g, '').replace(/\s+/g, ' ').trim();

function cellDate(v) {
  if (!v) return '';
  if (v instanceof Date && !Number.isNaN(v.getTime())) {
    return `${pad(v.getDate())}-${pad(v.getMonth() + 1)}-${v.getFullYear()}`;
  }
  if (typeof v === 'number') {
    const d = XLSX.SSF.parse_date_code(v);
    if (d) return `${pad(d.d)}-${pad(d.m)}-${d.y}`;
  }
  return clean(v);
}

export async function parseStudentExcel(file) {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array', cellDates: true });
  const sheetName = wb.SheetNames.includes('Siswa') ? 'Siswa' : wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  if (!ws) throw new Error('Sheet tidak ditemukan di file Excel.');
  const rows = XLSX.utils.sheet_to_json(ws, { defval: '', raw: true, header: 1 });
  // Ambil header dari baris pertama agar cocok dengan label template.
  const header = (rows[0] || []).map(normKey);
  const colByKey = {};
  for (const col of STUDENT_EXCEL_COLUMNS) {
    const idx = header.indexOf(normKey(col.label));
    if (idx >= 0) colByKey[col.key] = idx;
  }
  if (colByKey.name === undefined) {
    throw new Error('Format file tidak cocok. Unduh template lalu isi sesuai kolomnya.');
  }
  const dataRows = rows.slice(1).filter((r) => (r || []).some((c) => clean(c) !== ''));
  const mapped = [];
  const errors = [];
  dataRows.forEach((r, i) => {
    const rowNo = i + 2;
    const item = {};
    for (const col of STUDENT_EXCEL_COLUMNS) {
      const idx = colByKey[col.key];
      let val = idx === undefined ? '' : r[idx];
      if (col.key === 'birth') val = cellDate(val);
      else if (col.key === 'parentPhone' || col.key === 'nis' || col.key === 'nisn') val = clean(val);
      else if (col.key === 'class' && typeof val === 'string') val = val.trim().replace(/\s+/g, ' ');
      else if (typeof val === 'string') val = val.trim();
      item[col.key] = val ?? '';
    }
    if (item.gender) {
      const g = String(item.gender).trim().toLowerCase();
      if (g === 'l' || g === 'laki-laki' || g === 'laki laki') item.gender = 'Laki-laki';
      else if (g === 'p' || g === 'perempuan') item.gender = 'Perempuan';
    }
    if (!item.status) item.status = 'Aktif';
    const missing = STUDENT_EXCEL_COLUMNS.filter((c) => c.required && clean(item[c.key]) === '').map((c) => c.label);
    if (missing.length) {
      errors.push(`Baris ${rowNo}: ${missing.join(', ')} wajib diisi.`);
      return;
    }
    mapped.push({ rowNo, data: item });
  });
  if (mapped.length === 0 && errors.length === 0) throw new Error('File Excel tidak berisi data siswa.');
  return { rows: mapped, errors };
}
