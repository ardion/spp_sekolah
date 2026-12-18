/**
 * Catatan (note) yang dipasang di baris header tiap sheet oleh setup().
 * Arahkan kursor ke sel header di Google Sheet untuk membacanya.
 * Urutan `cols` harus sama dengan SHEETS[key].headers.
 */
const SHEET_NOTES = Object.freeze({
  santri: {
    about: 'Data induk santri. 1 baris = 1 santri. Isi lewat aplikasi (Tambah Santri).',
    cols: [
      'Nomor Induk Santri (3–30 huruf/angka, contoh 20260118). Kunci utama yang dipakai semua sheet lain. JANGAN diubah setelah ada pembayaran.',
      'Nama lengkap santri. Aman diedit langsung.',
      'Program/kelas. Harus sama persis dengan salah satu nama di sheet Unit.',
      'SPP per bulan (angka, contoh 350000). Inilah angka yang ditagih. Perubahan berlaku untuk bulan yang belum dibayar.',
      'Aktif / Non-Aktif. Ubah lewat tombol di aplikasi agar StatusLog ikut tercatat.',
      'Bulan pertama ditagih (YYYY-MM). Bulan sebelumnya tidak ditagih.',
      'Asrama atau kelas. Info tambahan, tampil di portal wali.',
      'No. WhatsApp wali untuk kirim kuitansi (contoh 081234567890). Tidak pernah tampil di portal publik.',
      'Waktu data ditambahkan. Diisi otomatis.',
    ],
  },
  log: {
    about: 'Riwayat aktif/non-aktif santri. Menentukan bulan mana yang ditagih. Diisi otomatis; jangan diedit atau dihapus.',
    cols: [
      'NIS santri yang statusnya berubah.',
      'Bulan perubahan mulai berlaku (YYYY-MM). Non-aktif berlaku bulan depan; aktif kembali berlaku bulan ini.',
      'Status baru: Aktif / Non-Aktif.',
      'Waktu tombol ditekan.',
    ],
  },
  bayar: {
    about: 'Transaksi pembayaran. 1 baris = 1 kuitansi. Diisi lewat Catat Bayar. JANGAN hapus baris; nomor kuitansi & saldo bergantung padanya.',
    cols: [
      'Nomor kuitansi KW-YYYY-NNNN. Urut otomatis.',
      'Tanggal uang diterima.',
      'NIS santri yang membayar.',
      'Bulan yang dibayar, contoh "Nov 2026 – Jan 2027 (3 Bulan)".',
      'Jumlah tagihan bulan-bulan yang dipilih.',
      'Uang yang benar-benar diterima. Lebih kecil dari Total Tagihan = dicicil.',
      'Transfer Bank / Tunai di TU / QRIS.',
      'Keterangan bebas dari petugas.',
      'Nama petugas yang diisi saat login.',
      'Waktu input. Diisi otomatis.',
    ],
  },
  alok: {
    about: 'Rincian uang tiap kuitansi per bulan. Dasar status lunas / dicicil / tunggak. Diisi otomatis; jangan diedit atau dihapus.',
    cols: [
      'Kuitansi asal uang (sama dengan sheet Pembayaran).',
      'NIS santri.',
      'Bulan yang dibayar (YYYY-MM).',
      'Tagihan bulan itu.',
      'Bagian uang yang masuk ke bulan itu.',
    ],
  },
  unit: {
    about: 'Daftar program/kelas. Muncul sebagai pilihan saat tambah/edit santri. Boleh ditambah langsung di sini.',
    cols: ['Nama program, contoh "Tahfidz Putra A".'],
  },
  tarif: {
    about: 'Daftar pilihan tarif di form santri. Mengubah angka di sini TIDAK mengubah tarif santri yang sudah ada (lihat kolom Tarif di sheet Santri).',
    cols: ['Nama tarif, contoh "Tahfidz", "Subsidi".', 'Rupiah per bulan (angka).'],
  },
  setting: {
    about: 'Pengaturan aplikasi. Kolom Nilai aman diedit langsung; jangan ubah Kunci.',
    cols: [
      'nama_lembaga = nama di header & kuitansi\nnama_aplikasi = nama aplikasi\nwa_tu = No. WA Tata Usaha untuk tombol "Hubungi TU" di portal\ninfo_pembayaran = teks instruksi bayar di portal',
      'Nilai pengaturan.',
    ],
  },
});
