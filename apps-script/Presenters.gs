/** Bentuk data yang dikirim ke frontend. Tidak ada logika bisnis di sini. */
const Presenter = {
  /** Data santri yang aman untuk portal publik (tanpa nomor WA wali). */
  publicSantri: function (s) {
    return {
      nis: s.nis, nama: s.nama, unit: s.unit, asrama: s.asrama, tarif: s.tarif,
      angkatan: (s.mulai || '').slice(0, 4), aktif: s.status === STATUS_SANTRI.AKTIF,
    };
  },

  /** Satu baris tabel admin "Data Santri & Status SPP". */
  santriRow: function (acc, L) {
    const s = acc.s;
    const st = Billing.status(acc, L);
    return {
      nis: s.nis, nama: s.nama, unit: s.unit, tarif: s.tarif, asrama: s.asrama, wa: s.wa, aktif: acc.aktif,
      kind: st.kind, filter: st.filter, label: st.label, nominal: st.nominal, sub: st.sub,
      tgl: st.tgl ? Fmt.tgl(st.tgl) : '', no: st.no || '', totalSisa: acc.totalSisa,
    };
  },
};
