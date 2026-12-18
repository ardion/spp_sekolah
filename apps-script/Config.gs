/**
 * AmanahSPP — konfigurasi aplikasi & skema Google Sheet.
 *
 * Arsitektur backend (semua file .gs berbagi satu global scope di Apps Script):
 *   Api.gs            Router: validasi request, auth, dispatch ke controller, format respons JSON
 *   Controllers.gs    Controller tipis: ambil input request → panggil service
 *   *Service.gs       Logika aplikasi (use case): santri, pembayaran, kuitansi, laporan, portal, auth
 *   Billing.gs        Aturan bisnis status SPP (pure function di atas Ledger)
 *   Ledger.gs         Snapshot baca-saja seluruh data + indeks (read model)
 *   Repositories.gs   Akses Google Sheet per tabel (satu-satunya lapisan yang menyentuh SpreadsheetApp)
 *   Presenters.gs     Bentuk data untuk frontend
 *   Errors.gs, Utils.gs, Setup.gs
 *
 * Catatan: jangan membuat instance class di top-level file. Urutan file di Apps Script tidak dijamin,
 * jadi semua objek dibuat saat request (lihat Container.create()).
 */

const CONFIG = Object.freeze({
  JATUH_TEMPO_TGL: 10,
  MAKS_BAYAR_DI_MUKA: 6,
  METODE: Object.freeze(['Transfer Bank', 'Tunai di TU', 'QRIS']),
  SESI_DETIK: 6 * 60 * 60,
  LOGIN_MAKS_GAGAL: 10,
  LOGIN_KUNCI_DETIK: 15 * 60,
  LOCK_TIMEOUT_MS: 20000,
  NIS_PATTERN: /^[0-9A-Za-z.\-]{3,30}$/,
});

/** text: nomor kolom (1-based) yang diformat teks agar Sheets tidak mengubah NIS/bulan jadi angka/tanggal. */
const SHEETS = Object.freeze({
  santri: { name: 'Santri', headers: ['NIS', 'Nama', 'Unit', 'Tarif', 'Status', 'Mulai Tagih', 'Asrama/Kelas', 'WA Wali', 'Dibuat'], text: [1, 6, 8] },
  log: { name: 'StatusLog', headers: ['NIS', 'Berlaku Mulai', 'Status', 'Waktu'], text: [1, 2] },
  bayar: { name: 'Pembayaran', headers: ['No Kuitansi', 'Tanggal Bayar', 'NIS', 'Periode', 'Total Tagihan', 'Nominal Dibayar', 'Metode', 'Catatan', 'Petugas', 'Dicatat Pada'], text: [3] },
  alok: { name: 'Alokasi', headers: ['No Kuitansi', 'NIS', 'Bulan', 'Tagihan', 'Dibayar'], text: [2, 3] },
  unit: { name: 'Unit', headers: ['Nama Unit'], text: [] },
  tarif: { name: 'Tarif', headers: ['Label', 'Nominal'], text: [] },
  setting: { name: 'Pengaturan', headers: ['Kunci', 'Nilai'], text: [] },
});

const STATUS_SANTRI = Object.freeze({ AKTIF: 'Aktif', NON_AKTIF: 'Non-Aktif' });
