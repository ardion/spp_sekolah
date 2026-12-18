/** Use case laporan bulanan: KPI, rekap per program, metode bayar, tren 6 bulan. */
class ReportService {
  constructor(repos) { this.repos = repos; }

  monthly(ym) {
    const L = Ledger.load(this.repos);
    const C = L.C;
    ym = Period.isValid(ym) && ym <= C ? ym : C;

    // Pilihan periode: bulan berjalan mundur sampai bulan data paling awal
    // (Mulai Tagih terlama atau transaksi terlama), minimal 12 bulan.
    let awal = Period.add(C, -11);
    L.santri.forEach(function (s) { if (Period.isValid(s.mulai) && s.mulai < awal) awal = s.mulai; });
    L.bayar.forEach(function (b) { const m = String(b.tanggal || '').slice(0, 7); if (Period.isValid(m) && m < awal) awal = m; });
    if (ym < awal) awal = ym;
    const periode = [];
    for (let M = C; M >= awal; M = Period.add(M, -1)) periode.push({ ym: M, tahun: M.slice(0, 4), label: Period.long(M) });

    const r = ReportService.recap_(L, ym);
    const prev = ReportService.recap_(L, Period.add(ym, -1));
    const tren = [];
    for (let i = 5; i >= 0; i--) {
      const M = Period.add(ym, -i);
      tren.push({ ym: M, label: Period.monthName(M), total: ReportService.recap_(L, M).total });
    }

    return {
      ym: ym,
      bulan: Period.long(ym),
      bulanPrev: Period.long(Period.add(ym, -1)),
      periode: periode,
      berjalan: ym === C,
      total: r.total,
      target: r.target,
      rasio: r.rasio,
      rasioPrev: prev.rasio,
      billed: r.billed,
      lunas: r.lunas,
      metode: Object.keys(r.metode)
        .map(function (k) { return { metode: k, nominal: r.metode[k], pct: r.total ? r.metode[k] / r.total : 0 }; })
        .sort(function (a, b) { return b.nominal - a.nominal; }),
      program: Object.keys(r.perUnit).map(function (k) { return r.perUnit[k]; }).filter(function (u) { return u.billed || u.terkumpul; }),
      tren: tren,
    };
  }

  /** Rekap satu bulan M: santri ditagih, lunas, target, total masuk, per metode, per unit. */
  static recap_(L, M) {
    let billed = 0, lunas = 0, target = 0, total = 0;
    const perUnit = {};
    const unitOf = function (name) {
      return perUnit[name] || (perUnit[name] = { unit: name, billed: 0, lunas: 0, terkumpul: 0 });
    };
    L.units.forEach(unitOf);

    L.santri.forEach(function (s) {
      if (!L.isBilled(s, M)) return;
      const u = unitOf(s.unit);
      const d = L.due(s, M);
      billed++; u.billed++; target += d;
      if (L.paid(s.nis, M) >= d) { lunas++; u.lunas++; }
    });

    const metode = {};
    L.bayar.filter(function (b) { return b.tanggal.slice(0, 7) === M; }).forEach(function (b) {
      total += b.nominal;
      metode[b.metode] = (metode[b.metode] || 0) + b.nominal;
      const s = L.findSantri(b.nis);
      unitOf(s ? s.unit : '(Tidak diketahui)').terkumpul += b.nominal;
    });

    return { billed: billed, lunas: lunas, target: target, total: total, metode: metode, perUnit: perUnit, rasio: billed ? lunas / billed : 0 };
  }
}
