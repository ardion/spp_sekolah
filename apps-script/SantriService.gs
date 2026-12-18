/** Use case data santri: daftar + KPI, tambah, ubah, aktif/non-aktif. */
class SantriService {
  constructor(repos) { this.repos = repos; }

  dashboard() {
    const L = Ledger.load(this.repos);
    const C = L.C;
    const rows = L.santri.map(function (s) { return Presenter.santriRow(Billing.account(s, L), L); });
    const aktif = rows.filter(function (r) { return r.aktif; });
    const lunas = aktif.filter(function (r) { return r.filter === 'lunas'; }).length;
    const belum = aktif.filter(function (r) { return r.filter === 'belum-bayar'; });
    const units = {};
    aktif.forEach(function (r) { units[r.unit] = true; });

    return {
      ym: C,
      bulan: Period.long(C),
      bulanPendek: Period.short(C),
      rows: rows,
      units: L.units,
      tarifs: L.tarifs,
      kpi: {
        aktif: aktif.length,
        program: Object.keys(units).length,
        lunas: lunas,
        lunasPct: aktif.length ? lunas / aktif.length : 0,
        belum: belum.length,
        tunggakan: belum.reduce(function (a, r) { return a + r.nominal; }, 0),
        pemasukan: L.bayar.filter(function (b) { return b.tanggal.slice(0, 7) === C; }).reduce(function (a, b) { return a + b.nominal; }, 0),
        target: L.santri.reduce(function (a, s) { return a + (L.isBilled(s, C) ? L.due(s, C) : 0); }, 0),
      },
    };
  }

  /** Santri baru: tagihan dimulai bulan berjalan. */
  create(input) {
    const data = SantriService.validate(input);
    const repos = this.repos;
    return Lock.run(function () {
      const L = Ledger.load(repos);
      const exist = L.findSantri(data.nis);
      if (exist) throw AppError.conflict('NIS ' + data.nis + ' sudah terdaftar atas nama ' + exist.nama + '.');
      repos.santri.create(Object.assign({}, data, { status: STATUS_SANTRI.AKTIF, mulai: L.C }));
      repos.logs.add([{ nis: data.nis, ym: L.C, status: STATUS_SANTRI.AKTIF }]);
      return { nis: data.nis };
    });
  }

  /** Ubah profil. Perubahan tarif berlaku untuk bulan yang belum pernah dibayar. */
  update(input) {
    const data = SantriService.validate(input);
    const repos = this.repos;
    return Lock.run(function () {
      const s = Ledger.load(repos).getSantri(data.nis);
      repos.santri.updateProfile(s.row, data);
      return { nis: data.nis };
    });
  }

  /** aktif=false: tagihan berhenti mulai bulan berikutnya. aktif=true: tagihan dibentuk lagi mulai bulan ini. */
  setStatus(nis, aktif) {
    const repos = this.repos;
    return Lock.run(function () {
      const L = Ledger.load(repos);
      const s = L.getSantri(nis);
      const status = aktif ? STATUS_SANTRI.AKTIF : STATUS_SANTRI.NON_AKTIF;
      repos.logs.add([{ nis: s.nis, ym: aktif ? L.C : Period.add(L.C, 1), status: status }]);
      repos.santri.updateStatus(s.row, status);
      return { nis: s.nis, status: status };
    });
  }

  static validate(d) {
    d = d || {};
    const out = {
      nis: Cell.str(d.nis),
      nama: Cell.text(d.nama, 80),
      unit: Cell.text(d.unit, 60),
      tarif: Math.round(Number(d.tarif)),
      asrama: Cell.text(d.asrama, 60),
      wa: String(d.wa || '').replace(/[^0-9]/g, '').slice(0, 20),
    };
    if (!CONFIG.NIS_PATTERN.test(out.nis)) throw AppError.validation('NIS wajib diisi (3–30 karakter, angka/huruf).');
    if (!out.nama) throw AppError.validation('Nama santri wajib diisi.');
    if (!out.unit) throw AppError.validation('Unit wajib dipilih.');
    if (!(out.tarif > 0)) throw AppError.validation('Pilihan SPP tidak valid.');
    return out;
  }
}
