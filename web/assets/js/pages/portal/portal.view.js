import { html } from '../../core/html.js';
import { rupiah, initials } from '../../core/format.js';
import { icon, badge, tone } from '../../ui/components.js';
import { receiptCard } from '../../ui/receipt.js';

const CTA = {
  kuitansi: { act: 'portal-kw', icon: 'download', label: 'Unduh Kuitansi' },
  pelunasan: { act: 'portal-konfirmasi', icon: 'upload_file', label: 'Konfirmasi Pelunasan' },
  pembayaran: { act: 'portal-konfirmasi', icon: 'upload_file', label: 'Konfirmasi Pembayaran' },
};

/** Screen: Portal Cek SPP — form pencarian NIS + wadah hasil (#portal-result). */
export const portalSearchView = (nis) => html`<section aria-label="Pencarian Data Santri" class="no-print bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl p-gutter-lg md:p-gutter-xl flex flex-col gap-gutter-md">
    <div class="flex flex-col gap-gutter-xs">
      <h1 class="font-headline text-headline-lg">Cek Data &amp; Status SPP Santri</h1>
      <p class="text-body-md text-on-surface-variant">Masukkan Nomor Induk Santri (NIS) untuk melihat biodata, status tagihan bulan berjalan, dan riwayat pembayaran.</p>
    </div>
    <form id="portal-form" class="flex flex-wrap items-center gap-gutter-sm p-1.5 rounded-xl bg-surface-container-low border border-outline-variant/60">
      <label class="relative flex-1 min-w-[220px] flex items-center"><span class="sr-only">Nomor Induk Santri</span>${icon('badge', 20, 'text-primary absolute left-3.5 pointer-events-none')}
        <input name="nis" required inputmode="numeric" value="${nis}" placeholder="Masukkan NIS (contoh: 20260118)" class="w-full pl-11 pr-3 py-2.5 rounded-lg bg-surface-container-lowest border-0 font-mono text-mono-md tabular-nums focus:ring-2 focus:ring-primary"></label>
      <button type="submit" class="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-lg bg-primary text-on-primary shadow-sm hover:bg-primary-container">${icon('search')}<span class="text-label-lg">Cek Status SPP</span></button>
    </form>
  </section>
  <div id="portal-result" class="flex flex-col gap-section"></div>`;

/** Hasil pencarian: biodata, kartu status bulan berjalan, riwayat. d = respons portal.cek */
export function portalResultView(d) {
  return html`${profileAndStatus(d)}${historyTable(d.riwayat)}`;
}

function profileAndStatus(d) {
  const s = d.santri;
  const st = d.status;
  const cta = CTA[st.cta];
  return html`<section aria-label="Hasil Pencarian Santri" class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
    <article class="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg">
      <header class="flex flex-wrap items-start justify-between gap-gutter-md border-b border-outline-variant/60 pb-gutter-md">
        <div class="flex items-center gap-gutter-md">
          <div class="w-14 h-14 rounded-full ${tone(st.kind).avatar} flex items-center justify-center shrink-0"><span class="font-headline text-headline-md">${initials(s.nama)}</span></div>
          <div><h2 class="font-headline text-headline-md">${s.nama}</h2><p class="text-body-md text-on-surface-variant">${s.unit}${s.angkatan ? ' • Angkatan ' + s.angkatan : ''}</p></div>
        </div>
        <span class="px-3 py-1 rounded-full bg-surface-container-low border border-outline-variant/60 font-mono text-mono-md tabular-nums shrink-0">NIS ${s.nis}</span>
      </header>
      <dl class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
        <div class="p-3 rounded-lg bg-surface-container-low"><dt class="text-body-sm text-on-surface-variant">Asrama / Kelas</dt><dd class="text-label-lg mt-0.5">${s.asrama || '—'}</dd></div>
        <div class="p-3 rounded-lg bg-surface-container-low"><dt class="text-body-sm text-on-surface-variant">Tarif SPP Bulanan</dt><dd class="text-label-lg tabular-nums mt-0.5">${rupiah(s.tarif)}</dd></div>
      </dl>
    </article>
    <article class="lg:col-span-5 bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-md rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
      <header class="flex items-start justify-between gap-gutter-sm">
        <div><h3 class="font-headline text-title-lg">${st.judul}</h3><p class="text-body-sm text-on-primary-container tabular-nums">${st.subtitle}</p></div>
        ${badge(st.kind, st.label, 'shrink-0')}
      </header>
      <div>
        <p class="font-headline text-headline-lg md:text-display-lg tabular-nums">${st.amountPrefix || ''}${rupiah(st.amount)}</p>
        ${st.info ? html`<p class="text-body-sm text-on-primary-container mt-1">${st.info}</p>` : ''}
      </div>
      ${cta ? html`<footer class="pt-gutter-sm border-t border-white/15 flex items-center justify-end">
        <button type="button" data-act="${cta.act}" data-no="${st.no}" class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-surface-container-lowest text-primary hover:bg-surface-container-low">${icon(cta.icon)}<span class="text-label-lg">${cta.label}</span></button>
      </footer>` : ''}
    </article>
  </section>`;
}

function historyTable(riwayat) {
  return html`<section aria-label="Riwayat Pembayaran SPP" class="flex flex-col gap-gutter-md">
    <div class="flex items-center justify-between"><h2 class="font-headline text-headline-md">Riwayat Pembayaran</h2><span class="text-body-sm text-on-surface-variant">Belum lunas ditampilkan paling atas</span></div>
    <div class="bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl overflow-hidden"><div class="overflow-x-auto">
      <table class="w-full text-left border-collapse">
        <thead class="bg-surface-container-low border-b border-outline-variant"><tr>
          ${['Bulan Tagihan', 'Nominal', 'Tanggal Bayar', 'Metode', 'Status', 'Kuitansi'].map((h, i) =>
            html`<th scope="col" class="px-gutter-md py-3 text-on-surface-variant text-label-md ${i === 1 || i === 5 ? 'text-right' : ''}">${h}</th>`)}
        </tr></thead>
        <tbody class="divide-y divide-outline-variant">
          ${riwayat.length ? riwayat.map((r) => html`<tr>
              <td class="px-gutter-md py-3.5 text-label-lg whitespace-nowrap">${r.periode}</td>
              <td class="px-gutter-md py-3.5 text-right tabular-nums text-body-md whitespace-nowrap">${r.nominal}</td>
              <td class="px-gutter-md py-3.5 text-on-surface-variant tabular-nums text-body-md whitespace-nowrap">${r.tanggal}</td>
              <td class="px-gutter-md py-3.5 text-on-surface-variant text-body-md">${r.metode}</td>
              <td class="px-gutter-md py-3.5">${badge(r.kind, r.status)}</td>
              <td class="px-gutter-md py-3.5 text-right">${r.no
                ? html`<button type="button" data-act="portal-kw" data-no="${r.no}" class="whitespace-nowrap inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-primary hover:bg-surface-container-low">${icon('download', 16)}<span class="text-label-md">Unduh</span></button>`
                : html`<span class="text-body-sm text-on-surface-variant">—</span>`}</td>
            </tr>`)
            : html`<tr><td colspan="6" class="px-gutter-md py-8 text-center text-on-surface-variant text-body-md">Belum ada riwayat tagihan.</td></tr>`}
        </tbody>
      </table>
    </div></div>
  </section>`;
}

/** Screen: Kuitansi untuk wali (portal). k = respons portal.kuitansi */
export const portalKuitansiView = (k) => html`<div class="no-print flex flex-wrap items-center justify-between gap-gutter-md">
    <a href="#/" class="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-surface-container-low border border-outline-variant hover:bg-surface-container">${icon('arrow_back')}<span class="text-label-md">Kembali ke Status SPP</span></a>
    <button type="button" data-act="print" class="inline-flex items-center gap-gutter-sm px-gutter-md py-2 rounded-lg bg-primary text-on-primary shadow-sm hover:bg-primary-container">${icon('download')}<span class="text-label-md">Unduh Kuitansi (PDF)</span></button>
  </div>
  <div class="max-w-2xl w-full mx-auto">${receiptCard(k)}</div>`;
