import { html } from '../../core/html.js';
import { rupiah, percent, initials } from '../../core/format.js';
import { icon, badge, tone, kpiCard, progressBar } from '../../ui/components.js';

export const STATUS_TABS = [
  ['all', 'Semua'], ['lunas', 'Lunas'], ['dicicil', 'Dicicil'],
  ['jatuh-tempo', 'Jatuh Tempo'], ['belum-bayar', 'Belum Bayar'], ['non-aktif', 'Non-Aktif'],
];

/**
 * Screen: Data Santri & Status SPP (tanpa isi tabel; baris diisi oleh rowsView).
 * @param d respons santri.list
 * @param filter { status, q, unit }
 * @param counts jumlah santri per tab status
 */
export function santriView(d, filter, counts) {
  const k = d.kpi;
  const pemasukanPct = k.target ? Math.min(100, Math.round((k.pemasukan / k.target) * 100)) : 0;

  return html`
    <header class="flex flex-wrap items-center justify-between gap-gutter-md">
      <div class="flex flex-col gap-gutter-xs">
        <h1 class="font-headline text-headline-lg">Data Santri &amp; Status SPP</h1>
        <p class="text-body-md text-on-surface-variant">Pantau kelengkapan data santri dan status pembayaran SPP periode ${d.bulan}.</p>
      </div>
      <div class="flex flex-wrap items-center gap-gutter-sm">
        <div class="inline-flex items-center gap-2 px-3 py-2 rounded bg-surface-container-lowest border border-outline-variant">${icon('calendar_month', 18, 'text-on-surface-variant')}<span class="text-label-lg tabular-nums">${d.bulan}</span></div>
        <button type="button" data-act="add-santri" class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-surface-container-lowest border border-outline-variant text-primary hover:bg-surface-container-low transition-colors">${icon('person_add')}<span class="text-label-lg">Tambah Santri</span></button>
        <a href="#/bayar" class="inline-flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container transition-colors">${icon('add')}<span class="text-label-lg">Catat Pembayaran</span></a>
      </div>
    </header>

    <section aria-label="Ringkasan Pembayaran SPP" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md items-stretch">
      ${kpiCard({
        title: 'Total Santri Aktif', iconName: 'school', iconTone: 'bg-surface-container-low text-primary',
        body: html`<p class="font-headline text-headline-md tabular-nums">${k.aktif} Santri</p><p class="text-body-sm text-on-surface-variant">Tersebar di ${k.program} program aktif</p>`,
      })}
      ${kpiCard({
        title: 'Sudah Lunas', iconName: 'check_circle', iconTone: 'bg-success-container text-success',
        body: html`<div class="flex items-baseline justify-between gap-2"><p class="font-headline text-headline-md tabular-nums">${k.lunas} Santri</p><span class="text-label-md text-success tabular-nums">${percent(k.lunasPct)}</span></div>
          ${progressBar(Math.round(k.lunasPct * 100), 'bg-success')}`,
      })}
      ${kpiCard({
        title: 'Belum Bayar', iconName: 'pending_actions', iconTone: 'bg-error-container text-error',
        body: html`<p class="font-headline text-headline-md tabular-nums">${k.belum} Santri</p><p class="text-body-sm text-error tabular-nums">Tunggakan ${rupiah(k.tunggakan)}</p>`,
      })}
      ${kpiCard({
        title: 'Pemasukan Bulan Ini', iconName: 'payments', iconTone: 'bg-white/10 text-on-primary', highlight: true,
        body: html`<p class="font-headline text-headline-md tabular-nums">${rupiah(k.pemasukan)}</p>
          ${progressBar(pemasukanPct, 'bg-on-primary-container', 'bg-white/20')}
          <p class="text-body-sm text-on-primary-container tabular-nums">${k.target ? percent(k.pemasukan / k.target) : '0%'} dari target ${rupiah(k.target)}</p>`,
      })}
    </section>

    <section aria-label="Daftar Santri dan Status SPP" class="flex flex-col gap-gutter-md">
      <div class="flex flex-wrap items-center justify-between gap-gutter-md">
        <div role="tablist" aria-label="Filter status SPP" class="inline-flex flex-wrap items-center p-1 rounded-full bg-surface-container-low border border-outline-variant/60 gap-1">
          ${STATUS_TABS.map(([key, label]) => {
            const on = filter.status === key;
            return html`<button type="button" role="tab" aria-selected="${on}" data-act="filter" data-status="${key}" class="px-3.5 py-1.5 rounded-full text-label-md ${on
              ? 'bg-surface-container-lowest text-on-surface shadow-sm' : 'text-on-surface-variant hover:text-on-surface'}">${label} (${counts[key]})</button>`;
          })}
        </div>
        <div class="flex flex-wrap items-center gap-gutter-sm">
          <label class="relative flex items-center"><span class="sr-only">Cari nama santri atau NIS</span>${icon('search', 18, 'text-on-surface-variant absolute left-3 pointer-events-none')}
            <input id="search-santri" type="search" value="${filter.q}" placeholder="Cari nama atau NIS..." class="w-64 pl-9 pr-3 py-2 rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary"></label>
          <select id="filter-program" aria-label="Filter Program" class="px-3.5 py-2 pr-9 rounded-lg bg-surface-container-lowest border border-outline-variant/60 shadow-sm text-body-md focus:border-primary focus:ring-1 focus:ring-primary">
            <option value="all">Semua Program</option>
            ${d.units.map((u) => html`<option ${filter.unit === u ? html`selected` : ''}>${u}</option>`)}
          </select>
        </div>
      </div>
      <div class="bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead class="bg-surface-container-low border-b border-outline-variant"><tr>
              ${['NIS', 'Nama Santri', 'Program / Kelas', 'Nominal SPP', 'Status ' + d.bulanPendek, 'Tgl Bayar', 'Aksi'].map((h, i) =>
                html`<th scope="col" class="px-3 py-3 text-on-surface-variant text-label-md ${i === 3 || i === 6 ? 'text-right' : ''}">${h}</th>`)}
            </tr></thead>
            <tbody id="santri-tbody" class="divide-y divide-outline-variant"></tbody>
          </table>
        </div>
        <div class="px-gutter-md py-3 bg-surface-container-low border-t border-outline-variant"><p id="row-count" class="text-body-sm text-on-surface-variant tabular-nums"></p></div>
      </div>
    </section>`;
}

/** Isi tbody tabel santri. */
export function rowsView(rows) {
  return rows.length
    ? html`${rows.map(rowView)}`
    : html`<tr><td colspan="7" class="px-3 py-10 text-center text-on-surface-variant text-body-md">Tidak ada santri yang cocok dengan filter.</td></tr>`;
}

function rowView(r) {
  const t = tone(r.kind);
  const nonaktif = r.kind === 'nonaktif';
  return html`<tr class="hover:bg-surface-container-low transition-colors ${nonaktif ? 'bg-surface-container-low/40' : ''}">
    <td class="px-3 py-3.5 text-on-surface-variant"><span class="font-mono text-mono-md tabular-nums">${r.nis}</span></td>
    <td class="px-3 py-3.5"><div class="flex items-center gap-3"><span class="w-9 h-9 rounded-full ${t.avatar} flex items-center justify-center shrink-0 text-label-md">${initials(r.nama)}</span>
      <p class="text-label-lg ${nonaktif ? 'text-on-surface-variant' : ''}">${r.nama}</p></div></td>
    <td class="px-3 py-3.5 text-on-surface-variant text-body-md">${r.unit}</td>
    <td class="px-3 py-3.5 text-right tabular-nums"><span class="text-body-md ${nonaktif ? 'text-on-surface-variant' : ''}">${rupiah(r.nominal)}</span>
      ${r.sub ? html`<p class="text-body-sm whitespace-nowrap ${t.text}">${r.sub}</p>` : ''}</td>
    <td class="px-3 py-3.5">${badge(r.kind, r.label)}</td>
    <td class="px-3 py-3.5 text-on-surface-variant text-body-md tabular-nums whitespace-nowrap">${r.tgl || '—'}</td>
    <td class="px-3 py-3.5 text-right">${nonaktif ? activateButton(r) : rowActions(r)}</td>
  </tr>`;
}

const activateButton = (r) => html`<button type="button" data-act="activate" data-nis="${r.nis}" class="whitespace-nowrap inline-flex items-center gap-1 px-gutter-sm py-1.5 rounded-lg border border-outline-variant bg-surface-container-lowest hover:bg-surface-container transition-colors text-label-md">${icon('person_check', 16, 'text-primary')}Aktifkan</button>`;

function rowActions(r) {
  const main = r.filter === 'lunas'
    ? html`<a href="#/kuitansi/${encodeURIComponent(r.no)}" class="whitespace-nowrap inline-flex items-center px-gutter-sm py-1.5 rounded-lg text-primary hover:bg-surface-container transition-colors text-label-md">Lihat Kuitansi</a>`
    : html`<a href="#/bayar/${encodeURIComponent(r.nis)}" class="whitespace-nowrap inline-flex items-center px-gutter-sm py-1.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container transition-colors text-label-md">${r.kind === 'dicicil' ? 'Lunasi Sisa' : 'Catat Bayar'}</a>`;
  return html`<div class="inline-flex items-center justify-end gap-1.5">${main}
    <button type="button" data-act="row-menu" data-nis="${r.nis}" aria-haspopup="menu" aria-label="Menu lainnya untuk ${r.nama}" class="w-8 h-8 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container inline-flex items-center justify-center">${icon('more_vert')}</button></div>`;
}

/** Isi menu titik tiga per baris. */
export function rowMenuView(nis) {
  return html`
    <button type="button" role="menuitem" data-act="edit-santri" data-nis="${nis}" class="w-full px-3.5 py-2 text-left flex items-center gap-2.5 hover:bg-surface-container text-body-md">${icon('edit', 18, 'text-on-surface-variant')}Edit Data Santri</button>
    <div class="my-1 border-t border-outline-variant/60"></div>
    <button type="button" role="menuitem" data-act="deactivate" data-nis="${nis}" class="w-full px-3.5 py-2 text-left flex items-center gap-2.5 text-error hover:bg-error-container/40 text-body-md">${icon('person_off')}Non-aktifkan Santri</button>`;
}
