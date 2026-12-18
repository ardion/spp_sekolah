import { html } from '../../core/html.js';
import { rupiah, percent, millions } from '../../core/format.js';
import { icon, kpiCard } from '../../ui/components.js';

/** Kelompokkan pilihan periode per tahun (urutan dipertahankan: terbaru dulu). */
function tahunan(periode) {
  const groups = new Map();
  periode.forEach((p) => {
    const tahun = p.tahun || p.ym.slice(0, 4);
    if (!groups.has(tahun)) groups.set(tahun, []);
    groups.get(tahun).push(p);
  });
  return [...groups];
}

/** Screen: Laporan Bulanan SPP. L = respons laporan.bulanan */
export function laporanView(L) {
  const diff = L.rasio - L.rasioPrev;
  const naik = diff >= 0;
  const [top, ...others] = L.metode;
  const maxTren = Math.max(1, ...L.tren.map((t) => t.total));
  const first = L.tren[0];
  const last = L.tren[L.tren.length - 1];

  return html`
    <header class="flex flex-wrap items-center justify-between gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <h1 class="font-headline text-headline-lg">Laporan Bulanan SPP</h1>
        <p class="text-body-md text-on-surface-variant">Rekapitulasi pemasukan SPP per program dan tren pelunasan periode ${L.bulan}.</p>
      </div>
      <div class="no-print flex items-center gap-gutter-sm">
        <select id="lap-periode" aria-label="Pilih Periode Laporan" class="px-3.5 py-2 pr-9 rounded bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-label-lg focus:border-primary focus:ring-1 focus:ring-primary">
          ${tahunan(L.periode).map(([tahun, list]) => html`<optgroup label="${tahun}">
            ${list.map((p) => html`<option value="${p.ym}" ${p.ym === L.ym ? html`selected` : ''}>${p.label}</option>`)}
          </optgroup>`)}
        </select>
        <button type="button" data-act="print" class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary shadow-sm hover:bg-primary-container">${icon('download')}<span class="text-label-lg">Unduh Rekap PDF</span></button>
      </div>
    </header>

    <section aria-label="Ringkasan Laporan Bulanan" class="grid grid-cols-1 md:grid-cols-3 gap-gutter-md items-stretch">
      ${kpiCard({
        title: 'Total Terkumpul ' + L.bulan, iconName: 'account_balance_wallet', iconTone: 'bg-white/10 text-on-primary', highlight: true,
        body: html`<p class="font-headline text-headline-lg xl:text-display-lg tabular-nums">${rupiah(L.total)}</p>
          <p class="text-body-sm text-on-primary-container tabular-nums">${L.target ? percent(L.total / L.target) : '0%'} dari target ${rupiah(L.target)}</p>`,
      })}
      ${kpiCard({
        title: 'Rasio Pelunasan', iconName: naik ? 'trending_up' : 'trending_down', iconTone: naik ? 'bg-success-container text-success' : 'bg-error-container text-error',
        body: html`<p class="font-headline text-headline-lg xl:text-display-lg tabular-nums">${percent(L.rasio)}</p>
          <p class="text-body-sm tabular-nums ${naik ? 'text-success' : 'text-error'}">${naik ? '+' : ''}${percent(diff)} dibanding ${L.bulanPrev}</p>`,
      })}
      ${kpiCard({
        title: 'Metode Pembayaran Utama', iconName: 'credit_score', iconTone: 'bg-secondary-container text-secondary',
        body: top
          ? html`<p class="font-headline text-headline-md truncate">${top.metode} (${Math.round(top.pct * 100)}%)</p>
              <p class="text-body-sm text-on-surface-variant tabular-nums">${others.map((m) => `${m.metode} ${Math.round(m.pct * 100)}%`).join(' • ') || 'Satu-satunya metode bulan ini'}</p>`
          : html`<p class="font-headline text-headline-md">—</p><p class="text-body-sm text-on-surface-variant">Belum ada transaksi bulan ini</p>`,
      })}
    </section>

    <section aria-label="Rincian dan Tren Pemasukan" class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
      <article class="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl overflow-hidden flex flex-col">
        <header class="p-gutter-lg border-b border-outline-variant/60"><h2 class="font-headline text-title-lg">Rekapitulasi per Program</h2>
          <p class="text-body-sm text-on-surface-variant">Status pelunasan santri berdasarkan program</p></header>
        <div class="overflow-x-auto flex-1">
          <table class="w-full text-left border-collapse">
            <thead class="bg-surface-container-low border-b border-outline-variant/60"><tr>
              <th scope="col" class="px-gutter-md py-3 text-on-surface-variant text-label-md">Program</th>
              <th scope="col" class="px-gutter-md py-3 text-on-surface-variant text-label-md text-right">Lunas</th>
              <th scope="col" class="px-gutter-md py-3 text-on-surface-variant text-label-md text-right">Terkumpul</th>
              <th scope="col" class="px-gutter-md py-3 text-on-surface-variant text-label-md">Progres</th>
            </tr></thead>
            <tbody class="divide-y divide-outline-variant/60">
              ${L.program.length ? L.program.map(programRow)
                : html`<tr><td colspan="4" class="px-gutter-md py-8 text-center text-on-surface-variant text-body-md">Belum ada data untuk periode ini.</td></tr>`}
            </tbody>
          </table>
        </div>
      </article>

      <article class="lg:col-span-5 bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-lg">
        <header><h2 class="font-headline text-title-lg">Tren Pemasukan 6 Bulan</h2>
          <p class="text-body-sm text-on-surface-variant">${first.label} ${first.ym.slice(0, 4)} – ${last.label} ${last.ym.slice(0, 4)} (dalam jutaan rupiah)</p></header>
        <div class="flex items-end justify-between gap-3 h-48 pt-gutter-md border-b border-outline-variant/60 pb-3" role="img" aria-label="Grafik batang pemasukan 6 bulan terakhir">
          ${L.tren.map((t, i) => {
            const isLast = i === L.tren.length - 1;
            const bar = isLast ? 'bg-primary' : i === L.tren.length - 2 ? 'bg-secondary' : 'bg-surface-container-high';
            return html`<div class="flex-1 flex flex-col items-center gap-2 h-full justify-end">
              <span class="text-body-sm tabular-nums ${isLast ? 'text-primary font-semibold' : 'text-on-surface-variant'}">${millions(t.total)}</span>
              <div class="w-full max-w-[36px] rounded-t-lg ${bar}" style="height:${Math.max(2, Math.round((t.total / maxTren) * 82))}%" title="${rupiah(t.total)}"></div>
              <span class="text-label-md ${isLast ? 'text-primary' : 'text-on-surface-variant'}">${t.label}</span>
            </div>`;
          })}
        </div>
        <p class="text-body-sm text-on-surface-variant">${L.berjalan
          ? `${L.bulan} masih berjalan (sisa ${L.billed - L.lunas} santri belum melunasi).`
          : `${L.lunas} dari ${L.billed} santri melunasi SPP ${L.bulan}.`}</p>
      </article>
    </section>`;
}

function programRow(u) {
  const w = Math.round((u.billed ? u.lunas / u.billed : 0) * 100);
  const bar = w >= 89 ? 'bg-success' : w >= 85 ? 'bg-primary' : 'bg-secondary';
  return html`<tr>
    <td class="px-gutter-md py-4 whitespace-nowrap text-label-lg">${u.unit}</td>
    <td class="px-gutter-md py-4 text-right tabular-nums whitespace-nowrap text-body-md">${u.lunas} / ${u.billed}</td>
    <td class="px-gutter-md py-4 text-right tabular-nums whitespace-nowrap text-label-md">${rupiah(u.terkumpul)}</td>
    <td class="px-gutter-md py-4"><div class="flex items-center gap-2">
      <div class="w-20 h-2 rounded-full bg-surface-container overflow-hidden"><div class="h-full rounded-full ${bar}" style="width:${w}%"></div></div>
      <span class="text-label-md text-on-surface-variant tabular-nums">${w}%</span></div></td>
  </tr>`;
}
