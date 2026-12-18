import { rupiah } from '../../core/format.js';

/**
 * State form "Catat Pembayaran" (tanpa DOM): bulan dicentang, bayar di muka, nominal, metode.
 * nominal === null berarti "ikut total tagihan"; angka berarti diisi manual (cicil).
 */
export class PaymentForm {
  /** @param f respons pembayaran.form */
  constructor(f) {
    this.f = f;
    this.months = new Set(f.outstanding.map((m) => m.ym));
    this.prepaid = 0;
    this.nominal = null;
    this.metode = f.metode[0];
  }

  get selected() { return this.f.outstanding.filter((m) => this.months.has(m.ym)); }
  get prepaidMonths() { return this.f.future.slice(0, this.prepaid); }
  get all() { return [...this.selected, ...this.prepaidMonths]; }
  get total() { return this.all.reduce((t, m) => t + m.sisa, 0); }
  get amount() { return this.nominal === null ? this.total : this.nominal; }
  get remaining() { return this.total - this.amount; }

  toggleMonth(ym, on) {
    if (on) this.months.add(ym);
    else this.months.delete(ym);
    this.nominal = null;
  }

  setPrepaid(n) {
    this.prepaid = Math.min(this.f.future.length, Math.max(0, n));
    this.nominal = null;
  }

  /** Pesan validasi untuk tombol simpan (server tetap memvalidasi ulang). */
  get error() {
    if (!this.all.length) return 'Pilih minimal satu bulan tagihan.';
    if (!(this.amount > 0)) return 'Nominal dibayar harus lebih dari Rp 0.';
    if (this.amount > this.total) return `Nominal melebihi total tagihan ${rupiah(this.total)}.`;
    return '';
  }

  toPayload({ tanggal, catatan }) {
    return {
      nis: this.f.nis,
      months: this.selected.map((m) => m.ym),
      prepaid: this.prepaid,
      nominal: this.amount,
      metode: this.metode,
      tanggal,
      catatan,
    };
  }
}
