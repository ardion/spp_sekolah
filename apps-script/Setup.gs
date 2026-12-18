/**
 * Fungsi yang dijalankan manual dari editor Apps Script (tidak bisa dipanggil lewat API).
 */

/** Membuat semua sheet + data master + password admin awal. Aman dijalankan ulang. */
function setup() {
  Object.keys(SHEETS).forEach(function (key) { new SheetTable(key).ensure(); });
  createRepositories().master.seedDefaults();

  const props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_PASSWORD')) {
    const pw = Utilities.getUuid().replace(/-/g, '').slice(0, 10);
    props.setProperty('ADMIN_PASSWORD', pw);
    Logger.log('Password admin awal: ' + pw + ' (ganti di Project Settings → Script Properties → ADMIN_PASSWORD)');
  } else {
    Logger.log('Password admin sudah ada di Script Properties → ADMIN_PASSWORD');
  }
}

/** Opsional: isi 10 santri & transaksi contoh sesuai 8 case di desain (relatif terhadap bulan ini). */
function isiDataContoh() {
  setup();
  const repos = createRepositories();
  if (!repos.santri.isEmpty()) throw new Error('Sheet Santri sudah berisi data. Kosongkan dulu jika ingin mengisi contoh.');

  const C = Clock.currentYm();
  const m = function (n) { return Period.add(C, n); };
  const day = function (d, ym) { return ym + '-' + String(d).padStart(2, '0'); };

  const santri = [
    // nis, nama, unit, tarif, mulai tagih, asrama
    ['20260104', 'Ahmad Fauzi', 'Tahfidz Putra A', 350000, m(-3), 'Umar bin Khattab 04'],
    ['20260118', 'Siti Nurhaliza', 'Bahasa Arab Intensif', 275000, m(-3), 'Khadijah 02'],
    ['20260125', 'Muhammad Rizky', 'Kitab Kuning Reguler', 250000, m(-3), 'Abu Bakar 03'],
    ['20260184', 'Rania Putri', 'Kitab Kuning Reguler', 275000, m(-2), 'Aisyah 01'],
    ['20260132', 'Aisyah Azzahra', 'Tahfidz Putri B', 350000, m(-2), 'Fatimah 03'],
    ['20260141', 'Zaidan Pratama', 'Tahfidz Putra A', 350000, m(-2), 'Ali bin Abi Thalib 01'],
    ['20260153', 'Fadhil Ramadhan', 'Kitab Kuning Reguler', 250000, C, 'Abu Bakar 05'],
    ['20260167', 'Nadia Kusuma', 'Bahasa Arab Intensif', 275000, C, 'Khadijah 04'],
    ['20260179', 'Hana Salsabila', 'Tahfidz Putri B', 350000, m(-1), 'Fatimah 01'],
    ['20260190', 'Yusuf Maulana', 'Tahfidz Putra A', 350000, m(-3), 'Umar bin Khattab 02'],
  ];
  santri.forEach(function (s) {
    repos.santri.create({ nis: s[0], nama: s[1], unit: s[2], tarif: s[3], status: STATUS_SANTRI.AKTIF, mulai: s[4], asrama: s[5], wa: '' });
  });
  repos.logs.add(santri.map(function (s) { return { nis: s[0], ym: s[4], status: STATUS_SANTRI.AKTIF }; }));

  // Yusuf non-aktif sejak bulan lalu (tagihan berhenti), riwayat lama lunas.
  repos.logs.add([{ nis: '20260190', ym: m(-1), status: STATUS_SANTRI.NON_AKTIF }]);
  const yusuf = repos.santri.all().filter(function (s) { return s.nis === '20260190'; })[0];
  repos.santri.updateStatus(yusuf.row, STATUS_SANTRI.NON_AKTIF);

  const payments = new PaymentService(repos);
  const pay = function (nis, tanggal, months, nominal, metode) {
    payments.record({ nis: nis, tanggal: tanggal, months: months, prepaid: 0, nominal: nominal, metode: metode, catatan: 'Data contoh' }, 'Admin TU', { seed: true });
  };
  pay('20260104', day(5, m(-3)), [m(-3)], 350000, 'Transfer Bank');
  pay('20260104', day(4, m(-2)), [m(-2)], 350000, 'Tunai di TU');
  pay('20260104', day(4, m(-1)), [m(-1)], 350000, 'QRIS');
  pay('20260104', day(5, C), [C], 350000, 'Transfer Bank');
  pay('20260118', day(6, m(-3)), [m(-3)], 275000, 'Transfer Bank');
  pay('20260118', day(4, m(-2)), [m(-2)], 275000, 'Transfer Bank');
  pay('20260125', day(5, m(-3)), [m(-3)], 250000, 'Transfer Bank');
  pay('20260125', day(2, m(-2)), [m(-2)], 250000, 'QRIS');
  pay('20260125', day(6, C), [m(-1), C], 400000, 'Tunai di TU');
  pay('20260184', day(5, m(-2)), [m(-2)], 275000, 'Transfer Bank');
  pay('20260184', day(18, m(-1)), [m(-1)], 175000, 'Tunai di TU');
  pay('20260132', day(5, m(-2)), [m(-2)], 350000, 'Transfer Bank');
  pay('20260132', day(5, m(-1)), Period.sequence(m(-1), 6), 2100000, 'Transfer Bank');
  pay('20260141', day(3, m(-2)), [m(-2)], 350000, 'Transfer Bank');
  pay('20260141', day(4, m(-1)), [m(-1)], 350000, 'Tunai di TU');
  pay('20260141', day(8, C), Period.sequence(C, 6), 2100000, 'Transfer Bank');
  pay('20260179', day(5, m(-1)), [m(-1)], 350000, 'QRIS');
  pay('20260179', day(9, C), [C], 350000, 'Transfer Bank');
  pay('20260190', day(5, m(-3)), [m(-3)], 350000, 'Transfer Bank');
  pay('20260190', day(5, m(-2)), [m(-2)], 350000, 'Transfer Bank');
}
