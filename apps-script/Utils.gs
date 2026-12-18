/** Waktu sekarang. Satu pintu supaya bisa diganti saat pengujian (Clock.now = ...). */
const Clock = {
  now: function () { return new Date(); },
  tz: function () { return Session.getScriptTimeZone() || 'Asia/Jakarta'; },
  todayIso: function () { return Utilities.formatDate(Clock.now(), Clock.tz(), 'yyyy-MM-dd'); },
  currentYm: function () { return Clock.todayIso().slice(0, 7); },
};

const BULAN_PENDEK = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BULAN_PANJANG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

/** Periode bulan dalam format "yyyy-MM". */
const Period = {
  isValid: function (ym) { return /^\d{4}-\d{2}$/.test(String(ym)); },

  add: function (ym, n) {
    const y = Number(ym.slice(0, 4));
    const m = Number(ym.slice(5, 7)) - 1 + n;
    const yy = y + Math.floor(m / 12);
    const mm = ((m % 12) + 12) % 12;
    return yy + '-' + String(mm + 1).padStart(2, '0');
  },

  /** n bulan berurutan mulai dari ym. */
  sequence: function (ym, n) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(Period.add(ym, i));
    return out;
  },

  monthName: function (ym) { return BULAN_PENDEK[Number(ym.slice(5, 7)) - 1]; },
  short: function (ym) { return Period.monthName(ym) + ' ' + ym.slice(0, 4); },
  long: function (ym) { return BULAN_PANJANG[Number(ym.slice(5, 7)) - 1] + ' ' + ym.slice(0, 4); },

  /** "Nov – Des 2026" | "Des 2026 – Mei 2027" | "Des 2026" */
  rangeLabel: function (yms) {
    if (!yms.length) return '';
    const a = yms[0];
    const b = yms[yms.length - 1];
    if (a === b) return Period.short(a);
    if (a.slice(0, 4) === b.slice(0, 4)) return Period.monthName(a) + ' – ' + Period.short(b);
    return Period.short(a) + ' – ' + Period.short(b);
  },
};

/** Normalisasi nilai sel (Sheets kadang mengubah teks jadi Date/angka). */
const Cell = {
  str: function (v) { return v === null || v === undefined ? '' : String(v).trim(); },
  num: function (v) { return Number(v) || 0; },

  ym: function (v) {
    if (v instanceof Date) return Utilities.formatDate(v, Clock.tz(), 'yyyy-MM');
    const m = /^(\d{4})-(\d{1,2})/.exec(String(v || ''));
    return m ? m[1] + '-' + m[2].padStart(2, '0') : '';
  },

  iso: function (v) {
    if (v instanceof Date) return Utilities.formatDate(v, Clock.tz(), 'yyyy-MM-dd');
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    return m ? m[0] : '';
  },

  /** Tanggal jam 12 siang supaya tidak bergeser hari karena zona waktu. */
  dateFromIso: function (iso) {
    const p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2], 12, 0, 0);
  },

  /** Cegah formula injection: teks yang diawali = + - @ disimpan sebagai teks biasa. */
  text: function (v, max) {
    const s = Cell.str(v).slice(0, max || 300);
    return /^[=+\-@]/.test(s) ? "'" + s : s;
  },
};

const Fmt = {
  rp: function (n) { return 'Rp ' + String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },

  /** "Rp 100 rb" untuk kelipatan ribuan, selain itu format rupiah penuh. */
  rb: function (n) {
    return n % 1000 === 0 ? 'Rp ' + String(n / 1000).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' rb' : Fmt.rp(n);
  },

  /** "2026-12-17" → "17 Des 2026" */
  tgl: function (iso) {
    if (!iso) return '';
    return iso.slice(8, 10) + ' ' + Period.monthName(iso.slice(0, 7)) + ' ' + iso.slice(0, 4);
  },

  terbilang: function (n) {
    const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
    const t = function (x) {
      x = Math.floor(x);
      if (x < 12) return satuan[x];
      if (x < 20) return t(x - 10) + ' belas';
      if (x < 100) return t(x / 10) + ' puluh' + (x % 10 ? ' ' + t(x % 10) : '');
      if (x < 200) return 'seratus' + (x - 100 ? ' ' + t(x - 100) : '');
      if (x < 1000) return t(x / 100) + ' ratus' + (x % 100 ? ' ' + t(x % 100) : '');
      if (x < 2000) return 'seribu' + (x - 1000 ? ' ' + t(x - 1000) : '');
      if (x < 1e6) return t(x / 1000) + ' ribu' + (x % 1000 ? ' ' + t(x % 1000) : '');
      if (x < 1e9) return t(x / 1e6) + ' juta' + (x % 1e6 ? ' ' + t(x % 1e6) : '');
      return t(x / 1e9) + ' miliar' + (x % 1e9 ? ' ' + t(x % 1e9) : '');
    };
    if (!n) return 'Nol rupiah';
    const s = t(n) + ' rupiah';
    return s.charAt(0).toUpperCase() + s.slice(1);
  },
};

/** Jalankan fn dalam script lock: mencegah dua petugas menulis bersamaan (nomor kuitansi ganda, dsb). */
const Lock = {
  run: function (fn) {
    const lock = LockService.getScriptLock();
    if (!lock.tryLock(CONFIG.LOCK_TIMEOUT_MS)) throw AppError.busy();
    try { return fn(); } finally { lock.releaseLock(); }
  },
};
