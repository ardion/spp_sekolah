/** Use case pembayaran: data form "Catat Pembayaran" dan pencatatan transaksi + alokasi. */
class PaymentService {
  constructor(repos) { this.repos = repos; }

  form(nis) {
    const L = Ledger.load(this.repos);
    const options = L.santri
      .map(function (s) { return Billing.account(s, L); })
      .filter(function (acc) { return acc.aktif || acc.totalSisa > 0; })
      .map(function (acc) { return { nis: acc.s.nis, nama: acc.s.nama, unit: acc.s.unit }; });
    if (!options.length) return { options: [] };

    const s = L.getSantri(Cell.str(nis) || options[0].nis);
    const acc = Billing.account(s, L);
    const C = L.C;
    return {
      options: options,
      nis: s.nis,
      santri: Presenter.publicSantri(s),
      row: Presenter.santriRow(acc, L),
      outstanding: acc.outstanding.map(function (m) {
        return { ym: m.ym, label: Period.short(m.ym), sisa: m.sisa, tagihan: m.due, paid: m.paid, kind: m.ym === C ? 'bulan-ini' : 'tunggak' };
      }),
      future: acc.aktif ? Billing.futureMonths(acc, L).map(function (m) { return { ym: m.ym, label: Period.short(m.ym), sisa: m.sisa }; }) : [],
      riwayat: [0, -1, -2].map(function (k) { return Billing.monthSummary(acc, Period.add(C, k), L); }).filter(Boolean),
      metode: CONFIG.METODE,
      today: L.today,
    };
  }

  /**
   * Catat pembayaran. Dana dialokasikan ke bulan terlama dulu; boleh sebagian (cicil).
   * @param p {{nis, months: string[], prepaid: number, nominal, metode, tanggal, catatan}}
   * @param opts {{seed?: boolean}} seed: data contoh (boleh tanggal/bulan bayar di muka di masa lalu)
   */
  record(p, petugas, opts) {
    const repos = this.repos;
    return Lock.run(function () { return PaymentService.recordUnlocked_(repos, p || {}, petugas, opts || {}); });
  }

  static recordUnlocked_(repos, p, petugas, opts) {
    const L = Ledger.load(repos);
    const s = L.getSantri(p.nis);
    const acc = Billing.account(s, L);
    const chosen = PaymentService.chooseMonths_(acc, L, p, opts.seed);

    const total = chosen.reduce(function (t, m) { return t + m.sisa; }, 0);
    const nominal = Math.round(Number(String(p.nominal).replace(/[^0-9]/g, '')));
    if (!(nominal > 0)) throw AppError.validation('Nominal dibayar harus lebih dari Rp 0.');
    if (nominal > total) throw AppError.validation('Nominal dibayar (' + Fmt.rp(nominal) + ') melebihi total tagihan (' + Fmt.rp(total) + ').');
    if (CONFIG.METODE.indexOf(p.metode) < 0) throw AppError.validation('Metode pembayaran tidak valid.');
    const tanggal = String(p.tanggal || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) throw AppError.validation('Tanggal pembayaran tidak valid.');
    if (!opts.seed && tanggal > L.today) throw AppError.validation('Tanggal pembayaran tidak boleh di masa depan.');

    const no = PaymentService.nextReceiptNo_(L, tanggal.slice(0, 4));
    let left = nominal;
    const allocations = chosen.map(function (m) {
      const pay = Math.min(left, m.sisa);
      left -= pay;
      return { no: no, nis: s.nis, ym: m.ym, due: m.due, paid: pay }; // baris Rp 0 tetap dicatat agar periode kuitansi utuh
    });

    repos.bayar.add({
      no: no, tanggal: tanggal, nis: s.nis, periode: Period.rangeLabel(chosen.map(function (m) { return m.ym; })),
      total: total, nominal: nominal, metode: p.metode, catatan: Cell.text(p.catatan, 300), petugas: petugas,
    });
    repos.alok.addMany(allocations);
    return { no: no };
  }

  /** Bulan yang dibayar: tunggakan/bulan ini yang dicentang + N bulan di muka. */
  static chooseMonths_(acc, L, p, seed) {
    const open = {};
    acc.outstanding.forEach(function (m) { open[m.ym] = m; });

    const chosen = (Array.isArray(p.months) ? p.months : []).map(String).map(function (ym) {
      if (seed && ym > L.C) {
        const f = acc.months[ym] || { due: acc.s.tarif, sisa: acc.s.tarif };
        return { ym: ym, due: f.due, sisa: f.sisa };
      }
      if (!open[ym]) throw AppError.validation('Bulan ' + (Period.isValid(ym) ? Period.short(ym) : ym) + ' tidak memiliki tagihan terbuka.');
      return { ym: ym, due: open[ym].due, sisa: open[ym].sisa };
    });

    const prepaid = Math.floor(Number(p.prepaid) || 0);
    const maks = CONFIG.MAKS_BAYAR_DI_MUKA;
    if (prepaid < 0 || prepaid > maks) throw AppError.validation('Bayar di muka maksimal ' + maks + ' bulan.');
    if (prepaid > 0) {
      if (!acc.aktif) throw AppError.validation('Santri non-aktif tidak bisa bayar di muka.');
      const fut = Billing.futureMonths(acc, L);
      if (prepaid > fut.length) throw AppError.validation('Bayar di muka melebihi batas ' + maks + ' bulan ke depan (tersisa ' + fut.length + ' bulan).');
      fut.slice(0, prepaid).forEach(function (m) { chosen.push({ ym: m.ym, due: m.due, sisa: m.sisa }); });
    }

    if (!chosen.length) throw AppError.validation('Pilih minimal satu bulan tagihan.');
    const seen = {};
    chosen.forEach(function (m) {
      if (seen[m.ym]) throw AppError.validation('Bulan ' + Period.short(m.ym) + ' dipilih dua kali.');
      seen[m.ym] = true;
    });
    return chosen.sort(function (a, b) { return a.ym < b.ym ? -1 : 1; });
  }

  /** Nomor kuitansi berurutan per tahun: KW-2026-0001. Dipanggil di dalam lock. */
  static nextReceiptNo_(L, year) {
    let max = 0;
    L.bayar.forEach(function (b) {
      const m = /^KW-(\d{4})-(\d+)$/.exec(b.no);
      if (m && m[1] === year) max = Math.max(max, Number(m[2]));
    });
    return 'KW-' + year + '-' + String(max + 1).padStart(4, '0');
  }
}
