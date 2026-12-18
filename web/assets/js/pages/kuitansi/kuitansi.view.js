import { html } from '../../core/html.js';
import { icon } from '../../ui/components.js';
import { receiptCard } from '../../ui/receipt.js';

/** Tombol di header screen kuitansi. */
export const kuitansiActionsView = () => html`<div class="flex items-center gap-gutter-sm">
  <button type="button" data-act="kw-wa" class="inline-flex items-center gap-gutter-sm px-gutter-md py-2 rounded-lg bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low">${icon('chat')}<span class="text-label-md">Kirim via WhatsApp</span></button>
  <button type="button" data-act="print" class="inline-flex items-center gap-gutter-sm px-gutter-md py-2 rounded-lg bg-primary text-on-primary shadow-sm hover:bg-primary-container">${icon('download')}<span class="text-label-md">Unduh Dokumen</span></button>
</div>`;

/**
 * Screen: Kuitansi Pembayaran SPP (admin).
 * @param k respons kuitansi.get
 * @param baru true jika baru saja dicatat (tampilkan banner sukses)
 */
export function kuitansiView(k, baru) {
  return html`${baru ? successBanner(k) : ''}${receiptCard(k)}`;
}

const successBanner = (k) => html`<div class="no-print p-gutter-md rounded-xl bg-success-container text-on-success-container flex flex-wrap items-center justify-between gap-gutter-md">
  <div class="flex items-center gap-3">${icon('check_circle', 22, 'text-success shrink-0')}
    <div><p class="text-label-lg">Pembayaran Berhasil Dicatat</p><p class="text-body-sm">Status SPP ${k.nama} untuk periode ${k.periode} kini ${k.status}.</p></div></div>
  <a href="#/bayar" class="shrink-0 text-label-md underline">Catat Lagi</a>
</div>`;
