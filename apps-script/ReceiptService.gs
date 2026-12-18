/** Use case kuitansi (admin & portal wali). */
class ReceiptService {
  constructor(repos) { this.repos = repos; }

  /** Admin: kuitansi apa pun berdasarkan nomor. */
  get(no) {
    const L = Ledger.load(this.repos);
    const tx = L.findTx(no);
    if (!tx) throw AppError.notFound('Kuitansi tidak ditemukan.');
    return this.build_(tx, L);
  }

  /** Portal: kuitansi hanya bisa dibuka jika NIS cocok dengan pemiliknya. */
  getForSantri(nis, no) {
    const L = Ledger.load(this.repos);
    const tx = L.findTx(no);
    if (!tx || tx.nis !== Cell.str(nis)) throw AppError.notFound('Kuitansi tidak ditemukan.');
    return this.build_(tx, L);
  }

  build_(tx, L) {
    const s = L.findSantri(tx.nis) || { nis: tx.nis, nama: '(Santri dihapus)', unit: '', wa: '' };
    const al = L.allocationsOfTx(tx.no);
    const yms = al.map(function (a) { return a.ym; });
    const payYm = tx.tanggal.slice(0, 7);
    const sameDue = al.every(function (a) { return a.due === al[0].due; });
    const tunggak = yms.some(function (m) { return m < payYm; });
    const dimuka = yms.some(function (m) { return m > payYm; });
    const prefix = tunggak && !dimuka ? 'Tunggakan ' : dimuka && !tunggak ? 'Bayar di muka ' : '';
    const set = this.repos.master.settings();
    const dicicil = tx.nominal < tx.total;

    return {
      no: tx.no,
      lembaga: set.lembaga,
      aplikasi: set.aplikasi,
      status: dicicil ? 'Dicicil' : dimuka ? 'Lunas (Di Muka)' : 'Lunas',
      dicicil: dicicil,
      nama: s.nama,
      nis: s.nis,
      unit: s.unit,
      waWali: s.wa || '',
      periode: tx.periode + ' (' + yms.length + ' Bulan)',
      rincian: prefix + yms.map(Period.short).join(' + ') + (sameDue && al.length ? ' @ ' + Fmt.rp(al[0].due) : ''),
      tanggal: Fmt.tgl(tx.tanggal),
      verified: tx.tanggal.slice(8, 10) + '/' + tx.tanggal.slice(5, 7) + '/' + tx.tanggal.slice(0, 4),
      metode: tx.metode,
      petugas: tx.petugas,
      catatan: tx.catatan,
      total: tx.total,
      nominal: tx.nominal,
      sisa: Math.max(0, tx.total - tx.nominal),
      terbilang: Fmt.terbilang(tx.nominal),
    };
  }
}
