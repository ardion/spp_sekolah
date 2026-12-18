// Uji backend Apps Script end-to-end lewat doPost (router → controller → service → repository) dengan mock in-memory.
// Jalankan: node dev/test-logic.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const GS_DIR = path.join(__dirname, '../apps-script');

function boot(todayIso) {
  const ctx = vm.createContext({ console, Intl, Date, Math, JSON, Object, Array, String, Number, RegExp, Error });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'mock-gas.js'), 'utf8'), ctx);
  // Urutan file sengaja dibalik: memastikan tidak ada ketergantungan urutan load (seperti di Apps Script).
  fs.readdirSync(GS_DIR).filter((f) => f.endsWith('.gs')).sort().reverse()
    .forEach((f) => vm.runInContext(fs.readFileSync(path.join(GS_DIR, f), 'utf8'), ctx, { filename: f }));
  ctx.__TODAY = todayIso;
  vm.runInContext('Clock.now = function () { return new Date(__TODAY + "T12:00:00+07:00"); }', ctx);
  ctx.Logger.log = () => {};
  ctx.console = { ...console, error: () => {} };
  vm.runInContext('isiDataContoh()', ctx);
  const pw = vm.runInContext('PropertiesService.getScriptProperties().getProperty("ADMIN_PASSWORD")', ctx);
  ctx.token = call(ctx, 'auth.login', { password: pw, petugas: 'Ust. Hendra' }).data.token;
  return ctx;
}

/** Panggil API seperti frontend: body JSON → doPost → JSON. */
function call(ctx, action, data, token) {
  ctx.__body = JSON.stringify({ action, data, token: token === undefined ? ctx.token : token });
  return JSON.parse(vm.runInContext('doPost({ postData: { contents: __body } }).getContent()', ctx));
}
/** Panggil API dan kembalikan data; lempar Error(message) jika gagal. */
function api(ctx, action, data, token) {
  const res = call(ctx, action, data || {}, token);
  if (!res.ok) throw Object.assign(new Error(res.error.message), { code: res.error.code });
  return res.data;
}
const rowsOf = (ctx) => Object.fromEntries(api(ctx, 'santri.list').rows.map((r) => [r.nis, r]));
const bayar = (ctx, p) => api(ctx, 'pembayaran.create', { metode: 'Transfer Bank', tanggal: '2026-12-17', prepaid: 0, ...p });

// --- 17 Des 2026 (lewat tgl 10) ---
let ctx = boot('2026-12-17');
let R = rowsOf(ctx);
const expect = {
  '20260104': ['Lunas', 350000, ''],
  '20260118': ['Belum Bayar', 550000, 'Tunggak 2 bln'],
  '20260125': ['Dicicil', 250000, 'Sisa Rp 100.000'],
  '20260184': ['Belum Bayar', 375000, 'Sisa Nov Rp 100 rb + Des'],
  '20260132': ['Lunas (Di Muka)', 0, 'Bln 2/6 • s.d. Apr 2027'],
  '20260141': ['Lunas (6 Bln)', 2100000, '6 Bln • s.d. Mei 2027'],
  '20260153': ['Belum Bayar', 250000, 'Tunggak 1 bln'],
  '20260167': ['Belum Bayar', 275000, 'Tunggak 1 bln'],
  '20260179': ['Lunas', 350000, ''],
  '20260190': ['Non-Aktif', 0, 'Non-aktif • Tagihan berhenti'],
};
for (const [nis, [label, nominal, sub]] of Object.entries(expect)) {
  assert.deepStrictEqual([R[nis].label, R[nis].nominal, R[nis].sub], [label, nominal, sub], nis);
}
const daftar = api(ctx, 'santri.list');
assert.strictEqual(daftar.kpi.aktif, 9);
assert.strictEqual(daftar.kpi.lunas, 4);
assert.strictEqual(daftar.kpi.belum, 4);
assert.strictEqual(daftar.kpi.tunggakan, 550000 + 375000 + 250000 + 275000);

// Catat Pembayaran: Siti 2 bulan tunggak tercentang, bayar di muka maks 6
let f = api(ctx, 'pembayaran.form', { nis: '20260118' });
assert.deepStrictEqual(f.outstanding.map((m) => [m.label, m.kind, m.sisa]), [['Nov 2026', 'tunggak', 275000], ['Des 2026', 'bulan-ini', 275000]]);
assert.strictEqual(f.future.length, 6);
// Zaidan sudah bayar s.d. Mei 2027 → tersisa 1 slot (Jun 2027 = bulan ini + 6)
assert.strictEqual(api(ctx, 'pembayaran.form', { nis: '20260141' }).future.length, 1);

// Validasi server
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-11', '2026-12'], nominal: 600000 }), /melebihi total/);
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-11'], prepaid: 7, nominal: 1 }), /maksimal 6/);
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-10'], nominal: 1 }), /tidak memiliki tagihan/);
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-11', '2026-11'], nominal: 1 }), /dua kali/);
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-11'], nominal: 1, tanggal: '2026-12-18' }), /masa depan/);
assert.throws(() => bayar(ctx, { nis: '20260118', months: ['2026-11'], nominal: 1, metode: 'Kripto' }), /Metode/);
assert.throws(() => api(ctx, 'pembayaran.create', {}, 'salah'), (e) => e.code === 'UNAUTHORIZED');

// Cicil Siti: total 550 rb, bayar 300 rb → Nov lunas, Des sisa 250 rb → status Dicicil
let res = bayar(ctx, { nis: '20260118', months: ['2026-11', '2026-12'], nominal: '300.000', metode: 'Tunai di TU' });
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260118'].label, R['20260118'].sub], ['Dicicil', 'Sisa Rp 250.000']);
let kw = api(ctx, 'kuitansi.get', { no: res.no });
assert.strictEqual(kw.status, 'Dicicil');
assert.strictEqual(kw.periode, 'Nov – Des 2026 (2 Bulan)');
assert.strictEqual(kw.rincian, 'Tunggakan Nov 2026 + Des 2026 @ Rp 275.000');
assert.strictEqual(kw.sisa, 250000);
assert.strictEqual(kw.terbilang, 'Tiga ratus ribu rupiah');
assert.strictEqual(kw.petugas, 'Ust. Hendra');
assert.match(res.no, /^KW-2026-\d{4}$/);

// Lunasi sisa + bayar di muka 3 bulan → Lunas (4 Bln)
res = bayar(ctx, { nis: '20260118', months: ['2026-12'], prepaid: 3, nominal: 250000 + 3 * 275000, metode: 'QRIS' });
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260118'].label, R['20260118'].sub], ['Lunas (4 Bln)', '4 Bln • s.d. Mar 2027']);
assert.strictEqual(api(ctx, 'pembayaran.form', { nis: '20260118' }).future.length, 3); // sisa slot s.d. Jun 2027

// Cicil yang mencakup bulan depan: hanya bulan lunas penuh yang dihitung "Lunas N Bln"
bayar(ctx, { nis: '20260125', months: ['2026-12'], prepaid: 3, nominal: 100000 + 250000 + 100000, metode: 'QRIS' });
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260125'].label, R['20260125'].sub], ['Lunas (2 Bln)', '2 Bln • s.d. Jan 2027']);

// Portal (tanpa token): tunggak di atas, kuitansi hanya untuk transaksi
let p = api(ctx, 'portal.cek', { nis: '20260184' }, '');
assert.strictEqual(p.status.label, 'Tunggak 2 Bln');
assert.strictEqual(p.status.amount, 375000);
assert.deepStrictEqual(p.riwayat.map((r) => [r.periode, r.status, !!r.no]).slice(0, 3), [
  ['Desember 2026', 'Belum Bayar', false], ['November 2026', 'Dicicil', true], ['Oktober 2026', 'Lunas', true]]);
assert.strictEqual(p.santri.wa, undefined); // nomor WA wali tidak bocor ke portal publik
p = api(ctx, 'portal.cek', { nis: '20260141' }, '');
assert.deepStrictEqual([p.status.label, p.status.amount, p.status.subtitle], ['Lunas (6 Bln)', 0, 'Bayar di muka s.d. Mei 2027']);
assert.strictEqual(p.riwayat[0].periode, 'Des 2026 – Mei 2027 (6 Bln)');
assert.strictEqual(p.riwayat[0].status, 'Lunas (Di Muka)');
assert.throws(() => api(ctx, 'portal.cek', { nis: '99999999' }, ''), /tidak ditemukan/);
assert.throws(() => api(ctx, 'portal.kuitansi', { nis: '20260104', no: res.no }, ''), /tidak ditemukan/); // kuitansi milik santri lain
assert.strictEqual(api(ctx, 'portal.kuitansi', { nis: '20260118', no: res.no }, '').nama, 'Siti Nurhaliza');

// Santri baru: status awal Belum Bayar (lewat tgl 10), NIS duplikat ditolak, formula injection dinetralkan
api(ctx, 'santri.create', { nis: '20260200', nama: 'Aisyah Humaira', unit: 'Tahfidz Putri B', tarif: 350000 });
assert.strictEqual(rowsOf(ctx)['20260200'].label, 'Belum Bayar');
assert.throws(() => api(ctx, 'santri.create', { nis: '20260200', nama: 'X', unit: 'A', tarif: 1 }), /sudah terdaftar/);
api(ctx, 'santri.update', { nis: '20260200', nama: '=HYPERLINK("x")', unit: 'Tahfidz Putri B', tarif: 350000, wa: '0812-3456' });
assert.deepStrictEqual([rowsOf(ctx)['20260200'].nama, rowsOf(ctx)['20260200'].wa], ['\'=HYPERLINK("x")', '08123456']);
assert.throws(() => api(ctx, 'santri.update', { nis: '20269999', nama: 'X', unit: 'A', tarif: 1 }), /tidak ditemukan/);

// Non-aktif: bulan ini tetap ditagih, bulan depan tidak; aktifkan lagi
api(ctx, 'santri.setStatus', { nis: '20260153', aktif: false });
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260153'].label, R['20260153'].sub], ['Non-Aktif', 'Non-aktif • Sisa Rp 250.000']);
assert.strictEqual(api(ctx, 'pembayaran.form', { nis: '20260153' }).future.length, 0);
api(ctx, 'santri.setStatus', { nis: '20260153', aktif: true });
assert.strictEqual(rowsOf(ctx)['20260153'].label, 'Belum Bayar');

// Laporan
const lap = api(ctx, 'laporan.bulanan', { ym: '2026-12' });
assert.strictEqual(lap.tren.length, 6);
assert.ok(lap.total > 0 && lap.program.length >= 4);
assert.strictEqual(api(ctx, 'laporan.bulanan', { ym: '2099-01' }).ym, '2026-12'); // bulan masa depan → bulan berjalan
assert.strictEqual(lap.periode.length, 12); // data mulai Sep 2026 → minimal 12 bulan
assert.deepStrictEqual([lap.periode[0].ym, lap.periode[11].ym, lap.periode[11].tahun], ['2026-12', '2026-01', '2026']);
const lapLama = api(ctx, 'laporan.bulanan', { ym: '2024-03' }); // tahun lalu tetap bisa dibuka
assert.strictEqual(lapLama.ym, '2024-03');
assert.strictEqual(lapLama.periode[lapLama.periode.length - 1].ym, '2024-03');
assert.strictEqual(lapLama.periode.length, 34);

// --- 5 Des 2026 (masa bayar tgl 1–10) → Jatuh Tempo ---
ctx = boot('2026-12-05');
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260153'].label, R['20260153'].sub], ['Jatuh Tempo', 'Jatuh tempo tgl 10']);
assert.strictEqual(R['20260118'].label, 'Belum Bayar'); // tunggakan Nov tetap merah

// --- Januari 2027: Zaidan bulan lanjutan bayar di muka, Nadia jadi tunggak ---
ctx = boot('2026-12-17');
ctx.__TODAY = '2027-01-12'; // seed di Desember, lalu waktu maju ke Januari
R = rowsOf(ctx);
assert.deepStrictEqual([R['20260141'].label, R['20260141'].nominal, R['20260141'].sub], ['Lunas (Di Muka)', 0, 'Bln 2/6 • s.d. Mei 2027']);
assert.deepStrictEqual([R['20260167'].label, R['20260167'].sub], ['Belum Bayar', 'Tunggak 2 bln']);
assert.strictEqual(R['20260190'].label, 'Non-Aktif');

// --- Router & keamanan ---
assert.deepStrictEqual(call(ctx, 'santri.list', {}, 'salah'), { ok: false, error: { code: 'UNAUTHORIZED', message: 'Sesi berakhir, silakan masuk kembali.' } });
assert.strictEqual(call(ctx, 'setup', {}).error.code, 'NOT_FOUND');
assert.strictEqual(call(ctx, 'toString', {}).error.code, 'NOT_FOUND');
assert.strictEqual(call(ctx, '__proto__', {}).error.code, 'NOT_FOUND');
ctx.__body = 'bukan json';
assert.strictEqual(JSON.parse(vm.runInContext('doPost({ postData: { contents: __body } }).getContent()', ctx)).error.code, 'VALIDATION');
// Error tak terduga tidak membocorkan detail internal
vm.runInContext('Ledger.load = function () { throw new TypeError("x is undefined at Ledger.gs:12"); }', ctx);
assert.deepStrictEqual(call(ctx, 'santri.list', {}).error.code, 'INTERNAL');
assert.doesNotMatch(call(ctx, 'santri.list', {}).error.message, /Ledger/);
// Logout mematikan token; password salah ditolak
ctx = boot('2026-12-17');
api(ctx, 'auth.logout');
assert.strictEqual(call(ctx, 'santri.list', {}).error.code, 'UNAUTHORIZED');
assert.throws(() => api(ctx, 'auth.login', { password: 'salah', petugas: 'X' }, ''), /Password salah/);

console.log('OK — semua skenario aturan bisnis & API lulus');
