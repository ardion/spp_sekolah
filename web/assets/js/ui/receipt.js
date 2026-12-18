import { html } from '../core/html.js';
import { rupiah, portalUrl } from '../core/format.js';
import { icon, badge } from './components.js';

const line = (label, value) => html`<div class="flex items-center justify-between gap-gutter-md">
  <span class="text-body-md text-on-surface-variant">${label}</span><span class="text-body-md text-right tabular-nums">${value}</span></div>`;

/** Kartu kuitansi (dipakai admin & portal). k = respons kuitansi.get / portal.kuitansi. */
export function receiptCard(k) {
  return html`<article class="print-flat bg-surface-container-lowest border border-outline-variant/60 shadow-md rounded-xl overflow-hidden flex flex-col">
    <header class="bg-gradient-to-br from-primary to-primary-container text-on-primary p-gutter-lg md:p-gutter-xl flex flex-wrap items-start justify-between gap-gutter-md">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shrink-0">${icon('account_balance', 22)}</div>
        <div><p class="font-headline text-title-lg">${k.lembaga}</p><p class="text-body-sm text-on-primary-container">Kuitansi Resmi Pembayaran SPP</p></div>
      </div>
      <div class="flex flex-col items-end gap-1.5">
        ${badge(k.dicicil ? 'dicicil' : 'lunas', k.status)}
        <span class="font-mono text-mono-md text-on-primary-container tabular-nums">#${k.no}</span>
      </div>
    </header>
    <div class="p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-lg">
      <section aria-label="Identitas Santri" class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md pb-gutter-lg border-b border-outline-variant/60">
        <div>
          <p class="text-body-sm text-on-surface-variant">Nama Santri</p><p class="text-title-md mt-0.5">${k.nama}</p>
          <p class="font-mono text-mono-md text-on-surface-variant tabular-nums mt-0.5">NIS ${k.nis}</p>
        </div>
        <div><p class="text-body-sm text-on-surface-variant">Program</p><p class="text-label-lg mt-0.5">${k.unit}</p></div>
      </section>
      <section aria-label="Rincian Pembayaran" class="flex flex-col gap-gutter-sm pb-gutter-lg border-b border-outline-variant/60">
        <div class="flex items-start justify-between gap-gutter-md">
          <span class="text-body-md text-on-surface-variant">Periode Tagihan</span>
          <div class="text-right"><span class="text-label-lg">${k.periode}</span><p class="text-body-sm text-on-surface-variant tabular-nums">${k.rincian}</p></div>
        </div>
        ${line('Tanggal Pembayaran', k.tanggal)}
        ${line('Metode Pembayaran', k.metode)}
        ${line('Dicatat Oleh', k.petugas + ' (TU)')}
        ${k.dicicil ? html`${line('Total Tagihan', rupiah(k.total))}
          <div class="flex items-center justify-between"><span class="text-body-md text-secondary">Sisa Tagihan (Dicicil)</span><span class="text-label-lg text-secondary tabular-nums">${rupiah(k.sisa)}</span></div>` : ''}
        ${k.catatan ? line('Catatan', k.catatan) : ''}
      </section>
      <div class="p-gutter-md rounded-xl bg-surface-container-low flex flex-wrap items-center justify-between gap-gutter-md">
        <div><p class="text-label-md text-on-surface-variant">Total Nominal Diterima</p><p class="text-body-sm text-on-surface-variant">Terbilang: ${k.terbilang}</p></div>
        <p class="font-headline text-headline-lg md:text-display-lg text-primary tabular-nums shrink-0">${rupiah(k.nominal)}</p>
      </div>
    </div>
    <footer class="px-gutter-lg md:px-gutter-xl py-gutter-md bg-surface-container-low border-t border-outline-variant/60 flex flex-wrap items-center justify-between gap-gutter-md">
      <p class="text-body-sm text-on-surface-variant">Sah diterbitkan secara elektronik oleh ${k.aplikasi}.</p>
      <span class="font-mono text-mono-md text-on-surface-variant tabular-nums">VERIFIED • ${k.verified}</span>
    </footer>
  </article>`;
}

/** Teks pesan WhatsApp untuk wali. */
export function receiptWhatsappText(k) {
  return [
    `Assalamu'alaikum. Berikut kuitansi pembayaran SPP ${k.lembaga}:`,
    `No: #${k.no}`,
    `Nama: ${k.nama} (NIS ${k.nis})`,
    `Periode: ${k.periode}`,
    `Tanggal: ${k.tanggal}`,
    `Metode: ${k.metode}`,
    `Diterima: ${rupiah(k.nominal)}`,
    ...(k.dicicil ? [`Sisa tagihan: ${rupiah(k.sisa)}`] : []),
    `Status: ${k.status}`,
    '',
    `Cek status & unduh kuitansi: ${portalUrl(k.nis)}`,
    'Jazakumullah khairan.',
  ].join('\n');
}
