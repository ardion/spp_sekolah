/** Use case portal wali santri (publik, tanpa login): cek status SPP berdasarkan NIS. */
class PortalService {
  constructor(repos) { this.repos = repos; }

  check(nis) {
    nis = Cell.str(nis);
    if (!CONFIG.NIS_PATTERN.test(nis)) throw AppError.validation('NIS tidak valid.');
    const L = Ledger.load(this.repos);
    const s = L.findSantri(nis);
    if (!s) throw AppError.notFound('NIS ' + nis + ' tidak ditemukan. Periksa kembali atau hubungi Tata Usaha.');
    const acc = Billing.account(s, L);
    const set = this.repos.master.settings();
    return {
      santri: Presenter.publicSantri(s),
      status: PortalService.status_(acc, L, set),
      riwayat: PortalService.history_(acc, L),
    };
  }

  /** Kartu status bulan berjalan. cta: tombol yang ditampilkan (kuitansi | pelunasan | pembayaran | ''). */
  static status_(acc, L, set) {
    const st = Billing.status(acc, L);
    const C = L.C;
    const lastTx = acc.txs[acc.txs.length - 1];
    const base = { kind: st.kind, label: st.label, judul: 'SPP ' + Period.long(C), no: st.no || (lastTx ? lastTx.no : '') };

    switch (st.kind) {
      case 'lunas':
        return Object.assign(base, {
          amount: 0, subtitle: st.tgl ? 'Dibayar pada ' + Fmt.tgl(st.tgl) : 'Tagihan bulan ini lunas',
          info: lastTx ? 'Via ' + lastTx.metode + ' • Kuitansi #' + (st.no || lastTx.no) : '', cta: 'kuitansi',
        });
      case 'lunas-n':
      case 'lunas-dimuka':
        return Object.assign(base, {
          amount: 0, subtitle: 'Bayar di muka s.d. ' + Period.long(st.sampai), info: 'Tagihan bulan depan Rp 0 • Kuitansi #' + st.no, cta: 'kuitansi',
        });
      case 'dicicil': {
        const cur = acc.months[C];
        return Object.assign(base, {
          amount: st.sisa, amountPrefix: 'Sisa ', subtitle: 'Terbayar ' + Fmt.rp(cur.paid) + ' dari ' + Fmt.rp(cur.due),
          info: 'Kuitansi Cicilan #' + st.no + ' • Lunasi sisa di TU', cta: 'pelunasan',
        });
      }
      case 'jatuh':
        return Object.assign(base, {
          amount: st.nominal, subtitle: 'Jatuh tempo tgl ' + CONFIG.JATUH_TEMPO_TGL + ' ' + Period.long(C), info: set.infoBayar, cta: 'pembayaran',
        });
      case 'belum':
        return Object.assign(base, {
          label: 'Tunggak ' + acc.outstanding.length + ' Bln', amount: acc.totalSisa,
          subtitle: Period.rangeLabel(acc.outstanding.map(function (m) { return m.ym; })) + ' belum lunas', info: set.infoBayar, cta: 'pembayaran',
        });
      default:
        return Object.assign(base, {
          amount: acc.totalSisa, subtitle: 'Tagihan SPP dihentikan (non-aktif)',
          info: acc.totalSisa > 0 ? 'Masih ada sisa tagihan sebelum non-aktif' : '', cta: acc.totalSisa > 0 ? 'pembayaran' : '',
        });
    }
  }

  /** Bulan yang belum dibayar sama sekali tampil paling atas, lalu transaksi terbaru → terlama. */
  static history_(acc, L) {
    const C = L.C;
    const unpaid = acc.outstanding
      .filter(function (m) { return m.paid === 0; })
      .sort(function (a, b) { return a.ym < b.ym ? 1 : -1; })
      .map(function (m) {
        const label = m.ym < C ? 'Menunggak' : L.day <= CONFIG.JATUH_TEMPO_TGL ? 'Jatuh Tempo' : 'Belum Bayar';
        return { periode: Period.long(m.ym), nominal: Fmt.rp(m.due), tanggal: '—', metode: '—', status: label, kind: label === 'Jatuh Tempo' ? 'jatuh' : 'belum', no: '' };
      });

    const paid = acc.txs.slice().reverse().map(function (tx) {
      const yms = L.allocationsOfTx(tx.no).map(function (a) { return a.ym; });
      const dimuka = yms.some(function (m) { return m > tx.tanggal.slice(0, 7); });
      const dicicil = tx.nominal < tx.total;
      return {
        periode: yms.length === 1 ? Period.long(yms[0]) : Period.rangeLabel(yms) + ' (' + yms.length + ' Bln)',
        nominal: Fmt.rp(tx.nominal) + (dicicil ? ' (Sisa ' + Fmt.rb(tx.total - tx.nominal) + ')' : ''),
        tanggal: Fmt.tgl(tx.tanggal),
        metode: tx.metode,
        status: dicicil ? 'Dicicil' : dimuka ? 'Lunas (Di Muka)' : 'Lunas',
        kind: dicicil ? 'dicicil' : 'lunas',
        no: tx.no,
      };
    });
    return unpaid.concat(paid);
  }
}
