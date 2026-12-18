/**
 * Lapisan data. Hanya file ini yang menyentuh SpreadsheetApp.
 * Tiap repository memetakan baris sheet ↔ objek (entity). Kalau suatu saat pindah ke database lain,
 * cukup ganti isi repository dengan method yang sama.
 */

/** Akses generik satu sheet (tabel). */
class SheetTable {
  constructor(key) {
    this.key = key;
    this.def = SHEETS[key];
  }

  sheet() {
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(this.def.name);
    if (!sh) throw AppError.setup('Sheet "' + this.def.name + '" belum ada. Jalankan fungsi setup() dari editor Apps Script.');
    return sh;
  }

  /** Semua baris data (tanpa header) sebagai array nilai. */
  rows() {
    const sh = this.sheet();
    const n = sh.getLastRow() - 1;
    if (n < 1) return [];
    return sh.getRange(2, 1, n, this.def.headers.length).getValues();
  }

  append(rows) {
    if (!rows.length) return;
    const sh = this.sheet();
    sh.getRange(sh.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
  }

  /** Tulis nilai mulai (rowNumber, col). rowNumber = nomor baris di sheet (header = 1). */
  write(rowNumber, col, values) {
    this.sheet().getRange(rowNumber, col, 1, values.length).setValues([values]);
  }

  /** Buat sheet + header jika belum ada. Aman dijalankan ulang. */
  ensure() {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(this.def.name);
    if (!sh) {
      sh = ss.insertSheet(this.def.name);
      sh.getRange(1, 1, 1, this.def.headers.length).setValues([this.def.headers]);
      sh.setFrozenRows(1);
    }
    this.def.text.forEach(function (col) { sh.getRange(2, col, sh.getMaxRows() - 1, 1).setNumberFormat('@'); });
    this.annotate_(sh);
  }

  /** Pasang note penjelasan di sel header (lihat SheetNotes.gs). Note kolom pertama memuat juga deskripsi sheet. */
  annotate_(sh) {
    const n = SHEET_NOTES[this.key];
    if (!n) return;
    const notes = n.cols.slice();
    notes[0] = n.about + '\n\n' + this.def.headers[0] + ': ' + notes[0];
    sh.getRange(1, 1, 1, notes.length).setNotes([notes]);
  }
}

class SantriRepository {
  constructor() { this.table = new SheetTable('santri'); }

  all() {
    return this.table.rows().map(function (r, i) {
      return {
        row: i + 2,
        nis: Cell.str(r[0]),
        nama: Cell.str(r[1]),
        unit: Cell.str(r[2]),
        tarif: Cell.num(r[3]),
        status: Cell.str(r[4]) === STATUS_SANTRI.NON_AKTIF ? STATUS_SANTRI.NON_AKTIF : STATUS_SANTRI.AKTIF,
        mulai: Cell.ym(r[5]),
        asrama: Cell.str(r[6]),
        wa: Cell.str(r[7]),
      };
    }).filter(function (s) { return s.nis; });
  }

  isEmpty() { return this.table.rows().length === 0; }

  create(s) {
    this.table.append([[s.nis, s.nama, s.unit, s.tarif, s.status, s.mulai, s.asrama, s.wa, Clock.now()]]);
  }

  updateProfile(row, s) {
    this.table.write(row, 2, [s.nama, s.unit, s.tarif]);
    this.table.write(row, 7, [s.asrama, s.wa]);
  }

  updateStatus(row, status) {
    this.table.write(row, 5, [status]);
  }
}

/** Riwayat perubahan status santri. Status yang berlaku di bulan X = entri terbaru dengan "Berlaku Mulai" ≤ X. */
class StatusLogRepository {
  constructor() { this.table = new SheetTable('log'); }

  all() {
    return this.table.rows().map(function (r, i) {
      return { nis: Cell.str(r[0]), ym: Cell.ym(r[1]), status: Cell.str(r[2]), t: r[3] instanceof Date ? r[3].getTime() : 0, seq: i };
    });
  }

  add(entries) {
    this.table.append(entries.map(function (e) { return [e.nis, e.ym, e.status, Clock.now()]; }));
  }
}

class PembayaranRepository {
  constructor() { this.table = new SheetTable('bayar'); }

  all() {
    return this.table.rows().map(function (r) {
      return {
        no: Cell.str(r[0]),
        tanggal: Cell.iso(r[1]),
        nis: Cell.str(r[2]),
        periode: Cell.str(r[3]),
        total: Cell.num(r[4]),
        nominal: Cell.num(r[5]),
        metode: Cell.str(r[6]),
        catatan: Cell.str(r[7]),
        petugas: Cell.str(r[8]),
      };
    }).filter(function (b) { return b.no; });
  }

  add(tx) {
    this.table.append([[tx.no, Cell.dateFromIso(tx.tanggal), tx.nis, tx.periode, tx.total, tx.nominal, tx.metode, tx.catatan, tx.petugas, Clock.now()]]);
  }
}

/** Alokasi dana satu kuitansi ke bulan-bulan tagihan. */
class AlokasiRepository {
  constructor() { this.table = new SheetTable('alok'); }

  all() {
    return this.table.rows().map(function (r) {
      return { no: Cell.str(r[0]), nis: Cell.str(r[1]), ym: Cell.ym(r[2]), due: Cell.num(r[3]), paid: Cell.num(r[4]) };
    });
  }

  addMany(items) {
    this.table.append(items.map(function (a) { return [a.no, a.nis, a.ym, a.due, a.paid]; }));
  }
}

/** Data master yang boleh diedit langsung di Sheet: Unit, Tarif, Pengaturan. */
class MasterRepository {
  constructor() {
    this.unitTable = new SheetTable('unit');
    this.tarifTable = new SheetTable('tarif');
    this.settingTable = new SheetTable('setting');
  }

  units() {
    return this.unitTable.rows().map(function (r) { return Cell.str(r[0]); }).filter(String);
  }

  tarifs() {
    return this.tarifTable.rows()
      .map(function (r) { return { label: Cell.str(r[0]), nominal: Cell.num(r[1]) }; })
      .filter(function (t) { return t.nominal > 0; });
  }

  settings() {
    const out = {};
    this.settingTable.rows().forEach(function (r) { if (r[0]) out[Cell.str(r[0])] = r[1]; });
    return {
      lembaga: Cell.str(out.nama_lembaga) || 'Pesantren',
      aplikasi: Cell.str(out.nama_aplikasi) || 'AmanahSPP',
      waTu: Cell.str(out.wa_tu),
      infoBayar: Cell.str(out.info_pembayaran),
    };
  }

  seedDefaults() {
    if (!this.unitTable.rows().length) {
      this.unitTable.append([['Tahfidz Putra A'], ['Tahfidz Putri B'], ['Bahasa Arab Intensif'], ['Kitab Kuning Reguler']]);
    }
    if (!this.tarifTable.rows().length) {
      this.tarifTable.append([['Tahfidz', 350000], ['Intensif', 275000], ['Reguler', 250000], ['Subsidi', 150000]]);
    }
    if (!this.settingTable.rows().length) {
      this.settingTable.append([
        ['nama_lembaga', 'Pesantren Al-Amanah'],
        ['nama_aplikasi', 'AmanahSPP'],
        ['wa_tu', ''],
        ['info_pembayaran', 'Silakan lakukan pembayaran melalui TU atau Transfer Bank'],
      ]);
    }
  }
}

/** Kumpulan repository yang dipakai service. */
function createRepositories() {
  return {
    santri: new SantriRepository(),
    logs: new StatusLogRepository(),
    bayar: new PembayaranRepository(),
    alok: new AlokasiRepository(),
    master: new MasterRepository(),
  };
}
