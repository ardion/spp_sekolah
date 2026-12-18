const thousands = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** 1500000 → "Rp 1.500.000" */
export const rupiah = (n) => 'Rp ' + thousands(Math.round(n || 0));

/** 1500000 → "1.500.000" (isi input nominal) */
export const groupDigits = (n) => (n ? thousands(n) : '');

/** "Rp 1.500.000" → 1500000 */
export const parseDigits = (s) => {
  const d = String(s ?? '').replace(/[^0-9]/g, '');
  return d ? parseInt(d, 10) : 0;
};

/** 0.874 → "87,4%" */
export const percent = (x) => (Math.round(x * 1000) / 10).toFixed(1).replace('.', ',') + '%';

/** 2350000 → "2,4" (jutaan, 1 desimal) */
export const millions = (n) => (Math.round(n / 100000) / 10).toFixed(1).replace('.', ',');

export const initials = (name) =>
  String(name || '?').split(/\s+/).filter(Boolean).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/** Rentang label bulan: [{label:'Nov 2026'}, {label:'Jan 2027'}] → "Nov 2026 – Jan 2027" */
export const rangeText = (list) =>
  !list.length ? '' : list.length === 1 ? list[0].label : `${list[0].label} – ${list[list.length - 1].label}`;

/** Link wa.me; nomor 08xx diubah ke 628xx. */
export function waLink(number, text) {
  let n = String(number || '').replace(/[^0-9]/g, '');
  if (n.startsWith('0')) n = '62' + n.slice(1);
  return `https://wa.me/${n}?text=${encodeURIComponent(text)}`;
}

/** URL portal wali (publik). */
export const portalUrl = (nis) => location.origin + '/portal' + (nis ? '?nis=' + encodeURIComponent(nis) : '');
