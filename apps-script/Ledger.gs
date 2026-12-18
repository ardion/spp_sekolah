/**
 * Snapshot baca-saja seluruh data SPP + indeks untuk pencarian cepat.
 * Dibaca sekali per request (Google Sheet lambat jika dibaca berulang).
 */
class Ledger {
  /** @param {ReturnType<typeof createRepositories>} repos */
  static load(repos) {
    const today = Clock.todayIso();
    return new Ledger({
      today: today,
      santri: repos.santri.all(),
      logs: repos.logs.all(),
      bayar: repos.bayar.all(),
      alok: repos.alok.all(),
      units: repos.master.units(),
      tarifs: repos.master.tarifs(),
    });
  }

  constructor(d) {
    this.today = d.today;
    this.C = d.today.slice(0, 7); // bulan berjalan "yyyy-MM"
    this.day = Number(d.today.slice(8, 10));
    this.santri = d.santri;
    this.bayar = d.bayar;
    this.alok = d.alok;
    this.units = d.units;
    this.tarifs = d.tarifs;

    this.santriIdx = indexBy_(d.santri, 'nis');
    this.bayarIdx = indexBy_(d.bayar, 'no');
    this.logsByNis = groupBy_(d.logs, 'nis');
    this.alokByNis = groupBy_(d.alok, 'nis');
    this.alokByNo = groupBy_(d.alok, 'no');
    this.bayarByNis = groupBy_(d.bayar, 'nis');
  }

  findSantri(nis) { return this.santriIdx[String(nis)] || null; }

  getSantri(nis) {
    const s = this.findSantri(nis);
    if (!s) throw AppError.notFound('Santri tidak ditemukan.');
    return s;
  }

  findTx(no) { return this.bayarIdx[String(no)] || null; }

  /** Transaksi santri, terlama → terbaru. */
  txsOf(nis) { return (this.bayarByNis[nis] || []).slice().sort(compareTx_); }

  allocationsOfTx(no) { return (this.alokByNo[no] || []).slice().sort(function (a, b) { return a.ym < b.ym ? -1 : 1; }); }

  /** Bulan ym ditagih jika entri StatusLog terbaru (berdasar waktu) yang berlaku ≤ ym adalah Aktif. */
  isBilled(s, ym) {
    let best = null;
    (this.logsByNis[s.nis] || []).forEach(function (l) {
      if (l.ym <= ym && (!best || l.t > best.t || (l.t === best.t && l.seq > best.seq))) best = l;
    });
    return !!best && best.status === STATUS_SANTRI.AKTIF;
  }

  /** Tagihan bulan ym: tarif yang tercatat saat pertama dibayar, atau tarif santri saat ini. */
  due(s, ym) {
    const a = (this.alokByNis[s.nis] || []).filter(function (x) { return x.ym === ym; });
    return a.length ? a[0].due : s.tarif;
  }

  paid(nis, ym) {
    return (this.alokByNis[nis] || []).reduce(function (t, a) { return t + (a.ym === ym ? a.paid : 0); }, 0);
  }

  /** Semua bulan yang pernah dialokasi untuk santri. */
  allocatedMonths(nis) { return (this.alokByNis[nis] || []).map(function (a) { return a.ym; }); }

  /** Transaksi terakhir yang mengalokasikan dana ke bulan ym. */
  coveringTx(nis, ym) {
    const self = this;
    const txs = (this.alokByNis[nis] || [])
      .filter(function (a) { return a.ym === ym && a.paid > 0; })
      .map(function (a) { return self.findTx(a.no); })
      .filter(Boolean)
      .sort(compareTx_);
    return txs[txs.length - 1] || null;
  }

  /** Bulan dalam transaksi yang ≥ bulan pembayaran dan sudah lunas penuh (dasar hitungan "Lunas N Bln"). */
  forwardMonths(tx) {
    const self = this;
    const payYm = tx.tanggal.slice(0, 7);
    return (this.alokByNo[tx.no] || [])
      .filter(function (a) { return a.ym >= payYm && self.paid(tx.nis, a.ym) >= a.due; })
      .map(function (a) { return a.ym; })
      .sort();
  }
}

function compareTx_(a, b) {
  const ka = a.tanggal + a.no;
  const kb = b.tanggal + b.no;
  return ka < kb ? -1 : ka > kb ? 1 : 0;
}

function indexBy_(list, key) {
  const out = {};
  list.forEach(function (x) { out[x[key]] = x; });
  return out;
}

function groupBy_(list, key) {
  const out = {};
  list.forEach(function (x) { (out[x[key]] = out[x[key]] || []).push(x); });
  return out;
}
