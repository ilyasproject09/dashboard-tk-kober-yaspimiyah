import { useEffect, useMemo, useState } from 'react';
import { Download, QrCode, Search } from 'lucide-react';
import QRCode from 'qrcode';
import { useCollection } from '../lib/crud';
import { Card, LoadingData, PageHeader } from '../components/ui';
import { school, students as seedStudents } from '../data/dummy';

export default function StudentQrPage() {
  const { rows: students, loading } = useCollection('students', seedStudents);
  const [query, setQuery] = useState('');
  const [kelas, setKelas] = useState('Semua');
  const [qrMap, setQrMap] = useState({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students.filter((s) => {
      if (kelas !== 'Semua' && s.class !== kelas) return false;
      if (!q) return true;
      return (s.name + ' ' + s.nis + ' ' + s.class).toLowerCase().includes(q);
    });
  }, [students, query, kelas]);

  useEffect(() => {
    let active = true;
    const gen = async () => {
      const next = { ...qrMap };
      for (const s of filtered) {
        if (next[s.id]) continue;
        const code = s.qrToken || s.id;
        try {
          const url = await QRCode.toDataURL(String(code), { width: 180, margin: 1 });
          next[s.id] = url;
        } catch {
          next[s.id] = '';
        }
      }
      if (active) setQrMap(next);
    };
    gen();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtered]);

  const loadImage = (src) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });

  const wrapText = (ctx, text, maxWidth) => {
    const words = String(text || '').split(' ');
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line);
        line = w;
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    return lines;
  };

  const downloadQr = async (s) => {
    const code = s.qrToken || s.id;
    const qrUrl = await QRCode.toDataURL(String(code), { width: 500, margin: 1 });
    const qrImg = await loadImage(qrUrl);
    const logo = await loadImage('/logo-tk.png');

    const W = 1000, H = 640;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Latar dan bingkai kartu
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, W - 4, H - 4);

    // Header
    ctx.fillStyle = '#075985';
    ctx.fillRect(0, 0, W, 110);
    if (logo) ctx.drawImage(logo, 28, 20, 70, 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(school.name, logo ? 116 : 32, 54);
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#e0f2fe';
    ctx.fillText('KARTU IDENTITAS SISWA', logo ? 116 : 32, 82);

    // Identitas
    const jk = s.gender === 'L' ? 'Laki-laki' : s.gender === 'P' ? 'Perempuan' : (s.gender || '-');
    const ttl = [s.birthPlace, s.birth].filter(Boolean).join(', ') || '-';
    const rows = [
      ['Nama', s.name || '-', true],
      ['NIS', s.nis || '-'],
      ['NISN', s.nisn || '-'],
      ['Kelas', s.class || '-'],
      ['Jenis Kelamin', jk],
      ['Tempat, Tanggal Lahir', ttl],
      ['Nama Wali', s.parent || '-'],
      ['No. HP Wali', s.parentPhone || '-'],
      ['Alamat', s.address || '-'],
    ];
    let y = 150;
    const leftX = 36;
    const labelW = 190;
    const valueX = leftX + labelW + 10;
    const valueMaxW = 520;
    for (const [label, value, big] of rows) {
      ctx.font = '13px sans-serif';
      ctx.fillStyle = '#0369a1';
      ctx.fillText(label, leftX, y);
      ctx.font = big ? 'bold 24px sans-serif' : '15px sans-serif';
      ctx.fillStyle = '#0c4a6e';
      const lines = wrapText(ctx, value, valueMaxW);
      let ly = y;
      for (const ln of lines.slice(0, 3)) {
        ctx.fillText(ln, valueX, ly);
        ly += big ? 28 : 20;
      }
      y = ly + (big ? 12 : 10);
    }

    // QR di kanan
    const qrSize = 230;
    const qrX = W - qrSize - 40;
    const qrY = 150;
    ctx.fillStyle = '#f0f9ff';
    ctx.fillRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 2;
    ctx.strokeRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
    if (qrImg) ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#0369a1';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN QR UNTUK ABSENSI', qrX + qrSize / 2, qrY + qrSize + 44);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = '#6b7f8c';
    ctx.fillText(code, qrX + qrSize / 2, qrY + qrSize + 64);
    ctx.textAlign = 'left';

    // Footer
    ctx.fillStyle = '#6b7f8c';
    ctx.font = '11px sans-serif';
    ctx.fillText(`${school.foundation} · ${school.address}`, 36, H - 24);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `kartu-${s.name || s.id}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div>
      <PageHeader title="Kartu QR Siswa" subtitle="Detail siswa dan kode QR masing-masing. QR dibuat otomatis saat siswa ditambahkan." />
      <Card>
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 rounded-full border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2">
            <Search size={15} className="text-[#0ea5e9]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama / NIS..." className="bg-transparent text-[13px] text-[#0c4a6e] outline-none" />
          </div>
          <select value={kelas} onChange={(e) => setKelas(e.target.value)} className="rounded border border-[#e0f2fe] bg-[#f0f9ff] px-3 py-2 text-[13px] text-[#0c4a6e]">
            <option value="Semua">Semua Kelas</option>
            <option value="TK">TK</option>
            <option value="Kober">Kober</option>
          </select>
          <span className="text-xs font-semibold text-[#6b7f8c]">{filtered.length} siswa</span>
        </div>
        {loading ? (
          <LoadingData label="Memuat siswa..." />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((s) => (
              <div key={s.id} className="rounded-md border border-[#e0f2fe] bg-[#f0f9ff] p-4">
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="truncate text-sm font-semibold text-[#0c4a6e]">{s.name}</p>
                    <p className="text-xs text-[#57707f]">NIS: {s.nis || '-'}</p>
                    <p className="text-xs text-[#57707f]">Kelas: {s.class || '-'}</p>
                    <p className="text-xs text-[#57707f]">JK: {s.gender || '-'}</p>
                    <p className="mt-1 text-[10px] text-[#8aa396] break-all">Kode: {s.qrToken || s.id}</p>
                  </div>
                  <div className="shrink-0">
                    {qrMap[s.id] ? (
                      <img src={qrMap[s.id]} alt={`QR ${s.name}`} className="h-[90px] w-[90px] rounded border border-[#e0f2fe] bg-white" />
                    ) : (
                      <div className="flex h-[90px] w-[90px] items-center justify-center rounded border border-[#e0f2fe] bg-white">
                        <QrCode size={24} className="text-[#0ea5e9]" />
                      </div>
                    )}
                  </div>
                </div>
                <button type="button" onClick={() => downloadQr(s)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#0c4a6e] ring-1 ring-[#e0f2fe] hover:bg-white/80">
                  <Download size={12} /> Unduh Kartu
                </button>
              </div>
            ))}
            {filtered.length === 0 && (
              <p className="col-span-full rounded-md border border-dashed border-[#e0f2fe] bg-white p-6 text-center text-sm font-medium text-[#6b7f8c]">Belum ada siswa.</p>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}