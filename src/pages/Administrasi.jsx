import { useCollection } from '../lib/crud';
import { gradeLevels } from '../data/dummy';
import {
  alumni as seedAlumni, letters as seedLetters, paymentHistory as seedPayments,
  ppdbApplicants as seedPpdb, sppBills as seedBills,
} from '../data/dummy';
import { Badge, DataTable, PageHeader } from '../components/ui';

export function PpdbPage() {
  const { rows, add, update, remove, loadingPpdbApplicants, savingPpdbApplicants } = useCollection('ppdbApplicants', seedPpdb);
  return (
    <div>
      <PageHeader title="PPDB Siswa Baru" subtitle="Calon siswa baru 2027/2028." />
      <DataTable saving={savingPpdbApplicants} loading={loadingPpdbApplicants}
        searchPlaceholder="Cari nama, sekolah asal, atau status…"
        title="Pendaftar PPDB"
        addLabel="Tambah Pendaftar"
        fields={[
          { key: 'ticket', label: 'No. Tiket', required: true, placeholder: 'PPDB-2026-005' },
          { key: 'name', label: 'Nama Calon Siswa', required: true },
          { key: 'origin', label: 'Sekolah Asal' },
          { key: 'parent', label: 'Orang Tua', required: true },
          { key: 'phone', label: 'Telepon', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'status', label: 'Status', type: 'select', options: ['Terdaftar', 'Verifikasi Berkas', 'Tes Seleksi', 'Diterima', 'Ditolak'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'ticket', label: 'No. Tiket', render: (v) => <Badge>{v}</Badge> }, { key: 'name', label: 'Nama Calon Siswa' },
          { key: 'origin', label: 'Sekolah Asal' }, { key: 'parent', label: 'Orang Tua', required: true }, { key: 'phone', label: 'Telepon', type: 'tel', required: true, placeholder: '08xxxxxxxxxx' },
          { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function AlumniPage() {
  const { rows, add, update, remove, loadingAlumni, savingAlumni } = useCollection('alumni', seedAlumni);
  return (
    <div>
      <PageHeader title="Data Alumni" subtitle="Lulusan dan sekolah lanjutan." />
      <DataTable saving={savingAlumni} loading={loadingAlumni}
        searchPlaceholder="Cari nama alumni atau sekolah lanjutan…"
        title="Alumni"
        addLabel="Tambah Alumni"
        fields={[
          { key: 'nis', label: 'NIS' },
          { key: 'name', label: 'Nama Alumni', required: true },
          { key: 'graduated', label: 'Tahun Lulus', placeholder: '2025' },
          { key: 'next', label: 'Sekolah Lanjutan' },
          { key: 'status', label: 'Status', type: 'select', options: ['Lulus', 'Aktif'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'nis', label: 'NIS' }, { key: 'name', label: 'Nama Alumni' }, { key: 'graduated', label: 'Tahun Lulus' },
          { key: 'next', label: 'Sekolah Lanjutan' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function SppPage() {
  const { rows, add, update, remove, loadingPayments, savingPaymentHistory } = useCollection('paymentHistory', seedPayments);
  return (
    <div>
      <PageHeader title="Pembayaran SPP" subtitle="Pembayaran SPP siswa." />
      <DataTable saving={savingPaymentHistory} loading={loadingPayments}
        searchPlaceholder="Cari nama siswa atau referensi…"
        title="Pembayaran SPP"
        addLabel="Catat Pembayaran"
        fields={[
          { key: 'date', label: 'Tanggal', placeholder: '15-12-2026' },
          { key: 'student', label: 'Siswa', required: true },
          { key: 'method', label: 'Metode', type: 'select', options: ['Transfer Bank', 'QRIS', 'Tunai di Sekolah', 'E-Wallet'] },
          { key: 'amount', label: 'Jumlah', required: true, placeholder: '150000' },
          { key: 'reference', label: 'Referensi' },
          { key: 'status', label: 'Status', type: 'select', options: ['Berhasil', 'Proses', 'Gagal'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'date', label: 'Tanggal' }, { key: 'student', label: 'Siswa' }, { key: 'method', label: 'Metode' },
          { key: 'amount', label: 'Jumlah', render: (v) => <strong className="text-[#0c4a6e]">{v}</strong> },
          { key: 'reference', label: 'Referensi' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function BillsPage() {
  const { rows, add, update, remove, loadingSppBills, savingSppBills } = useCollection('sppBills', seedBills);
  return (
    <div>
      <PageHeader title="Tagihan Siswa" subtitle="Tagihan SPP per bulan." />
      <DataTable saving={savingSppBills} loading={loadingSppBills}
        searchPlaceholder="Cari nomor invoice atau nama siswa…"
        title="Tagihan"
        addLabel="Buat Tagihan"
        fields={[
          { key: 'invoice', label: 'Invoice', required: true, placeholder: 'INV-202612-005' },
          { key: 'student', label: 'Siswa', required: true },
          { key: 'class', label: 'Kelas', type: 'select', options: gradeLevels },
          { key: 'month', label: 'Periode', placeholder: 'Desember 2026' },
          { key: 'amount', label: 'Jumlah', required: true, placeholder: '150000' },
          { key: 'due', label: 'Jatuh Tempo', placeholder: '10-01-2027' },
          { key: 'status', label: 'Status', type: 'select', options: ['Lunas', 'Belum Lunas', 'Jatuh Tempo'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'invoice', label: 'Invoice', render: (v) => <Badge tone="blue">{v}</Badge> }, { key: 'student', label: 'Siswa' },
          { key: 'class', label: 'Kelas' }, { key: 'month', label: 'Periode' },
          { key: 'amount', label: 'Jumlah', render: (v) => <strong className="text-[#0c4a6e]">{v}</strong> },
          { key: 'due', label: 'Jatuh Tempo' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function PaymentHistoryPage() {
  const { rows, add, update, remove, loadingPayments, savingPaymentHistory } = useCollection('paymentHistory', seedPayments);
  return (
    <div>
      <PageHeader title="Riwayat Pembayaran" subtitle="Semua pembayaran SPP." />
      <DataTable saving={savingPaymentHistory} loading={loadingPayments}
        searchPlaceholder="Cari siswa, metode, atau referensi…"
        title="Riwayat Pembayaran"
        addLabel="Tambah Riwayat"
        fields={[
          { key: 'date', label: 'Tanggal' },
          { key: 'student', label: 'Siswa', required: true },
          { key: 'method', label: 'Metode', type: 'select', options: ['Transfer Bank', 'QRIS', 'Tunai di Sekolah', 'E-Wallet'] },
          { key: 'amount', label: 'Jumlah', required: true, placeholder: '150000' },
          { key: 'reference', label: 'Referensi' },
          { key: 'status', label: 'Status', type: 'select', options: ['Berhasil', 'Proses', 'Gagal'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'date', label: 'Tanggal' }, { key: 'student', label: 'Siswa' }, { key: 'method', label: 'Metode' },
          { key: 'amount', label: 'Jumlah', render: (v) => <strong className="text-[#0c4a6e]">{v}</strong> },
          { key: 'reference', label: 'Referensi' }, { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}

export function LettersPage() {
  const { rows, add, update, remove, loadingLetters, savingLetters } = useCollection('letters', seedLetters);
  return (
    <div>
      <PageHeader title="Surat Sekolah" subtitle="Surat dan undangan sekolah." />
      <DataTable saving={savingLetters} loading={loadingLetters}
        searchPlaceholder="Cari nomor surat atau judul…"
        title="Surat"
        addLabel="Buat Surat"
        fields={[
          { key: 'number', label: 'Nomor Surat', required: true, placeholder: '004/TK/XII/2026' },
          { key: 'title', label: 'Judul Surat', required: true, full: true },
          { key: 'type', label: 'Jenis', type: 'select', options: ['Keterangan', 'Pemberitahuan', 'Undangan'] },
          { key: 'date', label: 'Tanggal' },
          { key: 'signer', label: 'Penandatangan' },
          { key: 'status', label: 'Status', type: 'select', options: ['Terbit', 'Proses'] },
        ]}
        onAdd={add} onEdit={update} onDelete={remove}
        columns={[
          { key: 'number', label: 'Nomor Surat', render: (v) => <Badge tone="blue">{v}</Badge> }, { key: 'title', label: 'Judul Surat' },
          { key: 'type', label: 'Jenis' }, { key: 'date', label: 'Tanggal' }, { key: 'signer', label: 'Penandatangan' },
          { key: 'status', label: 'Status', badge: true },
        ]}
        rows={rows}
      />
    </div>
  );
}
