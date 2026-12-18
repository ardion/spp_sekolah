/**
 * Aturan bisnis status SPP (sumber: "Catatan Logika, Aturan Bisnis & Case per Screen — AmanahSPP").
 * Semua fungsi murni: hanya membaca Ledger, tidak menulis apa pun.
 */
const Billing = {
  /**
   * Rekening tagihan satu santri: semua bulan yang ditagih / pernah dibayar, beserta sisa.
   * @return {{s, aktif, months, list, outstanding, totalSisa, txs}}
   */
  account: function (s, L) {
    const C = L.C;
    const months = {};
    const add = function (ym) {
      if (months[ym]) return;
      const due = L.due(s, ym);
      const paid = L.paid(s.nis, ym);
      months[ym] = { ym: ym, due: due, paid: paid, sisa: Math.max(0, due - paid) };
    };
    if (s.mulai) {
      for (let m = s.mulai; m <= C; m = Period.add(m, 1)) if (L.isBilled(s, m)) add(m);
    }
    L.allocatedMonths(s.nis).forEach(add);

    const list = Object.keys(months).sort().map(function (k) { return months[k]; });
    const outstanding = list.filter(function (m) { return m.ym <= C && m.sisa > 0 && L.isBilled(s, m.ym); });
    return {
      s: s,
      aktif: s.status === STATUS_SANTRI.AKTIF,
      months: months,
      list: list,
      outstanding: outstanding,
      totalSisa: outstanding.reduce(function (t, m) { return t + m.sisa; }, 0),
      txs: L.txsOf(s.nis),
    };
  },

  /** Status bulan berjalan (8 case tabel admin). kind: lunas | lunas-n | lunas-dimuka | dicicil | jatuh | belum | nonaktif */
  status: function (acc, L) {
    const C = L.C;
    const prev = acc.outstanding.filter(function (m) { return m.ym < C; });
    const cur = acc.months[C];
    const lastTx = acc.txs[acc.txs.length - 1];
    const lastTgl = lastTx ? lastTx.tanggal : '';

    if (!acc.aktif) {
      return {
        kind: 'nonaktif', filter: 'non-aktif', label: 'Non-Aktif', nominal: acc.totalSisa, tgl: '',
        sub: acc.totalSisa > 0 ? 'Non-aktif • Sisa ' + Fmt.rp(acc.totalSisa) : 'Non-aktif • Tagihan berhenti',
      };
    }

    if (prev.length) {
      const partial = acc.outstanding.some(function (m) { return m.paid > 0; });
      const parts = acc.outstanding.map(function (m) {
        return m.paid > 0 ? 'Sisa ' + Period.monthName(m.ym) + ' ' + Fmt.rb(m.sisa) : Period.monthName(m.ym);
      });
      return {
        kind: 'belum', filter: 'belum-bayar', label: 'Belum Bayar', nominal: acc.totalSisa, bulanTunggak: acc.outstanding.length,
        sub: partial ? parts.join(' + ') : 'Tunggak ' + acc.outstanding.length + ' bln', tgl: lastTgl,
      };
    }

    if (!cur) {
      return { kind: 'jatuh', filter: 'jatuh-tempo', label: 'Jatuh Tempo', nominal: acc.s.tarif, sub: 'Belum ada tagihan bulan ini', tgl: '' };
    }

    if (cur.sisa === 0) {
      const tx = L.coveringTx(acc.s.nis, C);
      const fwd = tx ? L.forwardMonths(tx) : [];
      const end = fwd[fwd.length - 1];
      if (tx && C > tx.tanggal.slice(0, 7)) {
        return {
          kind: 'lunas-dimuka', filter: 'lunas', label: 'Lunas (Di Muka)', nominal: 0, no: tx.no, tgl: tx.tanggal, sampai: end,
          sub: 'Bln ' + (fwd.indexOf(C) + 1) + '/' + fwd.length + ' • s.d. ' + Period.short(end),
        };
      }
      if (tx && fwd.length > 1) {
        return {
          kind: 'lunas-n', filter: 'lunas', label: 'Lunas (' + fwd.length + ' Bln)', nominal: tx.nominal, no: tx.no, tgl: tx.tanggal, sampai: end,
          sub: fwd.length + ' Bln • s.d. ' + Period.short(end),
        };
      }
      return { kind: 'lunas', filter: 'lunas', label: 'Lunas', nominal: cur.due, sub: '', tgl: tx ? tx.tanggal : '', no: tx ? tx.no : '' };
    }

    if (cur.paid > 0) {
      const tx2 = L.coveringTx(acc.s.nis, C);
      return {
        kind: 'dicicil', filter: 'dicicil', label: 'Dicicil', nominal: cur.due, sisa: cur.sisa, sub: 'Sisa ' + Fmt.rp(cur.sisa),
        tgl: tx2 ? tx2.tanggal : '', no: tx2 ? tx2.no : '',
      };
    }

    if (L.day <= CONFIG.JATUH_TEMPO_TGL) {
      return { kind: 'jatuh', filter: 'jatuh-tempo', label: 'Jatuh Tempo', nominal: cur.due, sub: 'Jatuh tempo tgl ' + CONFIG.JATUH_TEMPO_TGL, tgl: '' };
    }
    return { kind: 'belum', filter: 'belum-bayar', label: 'Belum Bayar', nominal: cur.due, bulanTunggak: 1, sub: 'Tunggak 1 bln', tgl: lastTgl };
  },

  /** Bulan ke depan (> bulan ini, ≤ bulan ini + MAKS_BAYAR_DI_MUKA) yang belum lunas, berurutan. */
  futureMonths: function (acc, L) {
    const out = [];
    for (let i = 1; i <= CONFIG.MAKS_BAYAR_DI_MUKA; i++) {
      const ym = Period.add(L.C, i);
      const m = acc.months[ym] || { ym: ym, due: acc.s.tarif, paid: 0, sisa: acc.s.tarif };
      if (m.sisa > 0) out.push({ ym: ym, due: m.due, paid: m.paid, sisa: m.sisa });
    }
    return out;
  },

  /** Ringkasan satu bulan untuk panel riwayat. */
  monthSummary: function (acc, ym, L) {
    const m = acc.months[ym];
    if (!m) return null;
    const tx = L.coveringTx(acc.s.nis, ym);
    const ket = tx ? 'Dibayar ' + Fmt.tgl(tx.tanggal) + ' • ' + tx.metode : '';
    let kind, label, sub;
    if (m.sisa === 0) { kind = 'lunas'; label = 'Lunas'; sub = ket; }
    else if (m.paid > 0) { kind = 'dicicil'; label = 'Dicicil'; sub = 'Sisa ' + Fmt.rp(m.sisa) + (ket ? ' • ' + ket : ''); }
    else if (ym === L.C && L.day <= CONFIG.JATUH_TEMPO_TGL) { kind = 'jatuh'; label = 'Jatuh Tempo'; sub = 'Tagihan • ' + Fmt.rp(m.due); }
    else { kind = 'belum'; label = 'Belum Bayar'; sub = (ym < L.C ? 'Tunggakan' : 'Tagihan') + ' • ' + Fmt.rp(m.sisa); }
    return { ym: ym, bulan: Period.long(ym), kind: kind, label: label, sub: sub };
  },
};
