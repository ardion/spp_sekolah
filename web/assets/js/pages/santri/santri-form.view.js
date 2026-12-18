import { html } from '../../core/html.js';
import { rupiah } from '../../core/format.js';
import { icon } from '../../ui/components.js';

const INPUT = 'w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-surface-container-lowest border border-outline-variant text-body-md placeholder:text-on-surface-variant/60 focus:border-primary focus:ring-2 focus:ring-primary/20';

const field = (label, iconName, input, span = '') => html`<label class="${span} flex flex-col gap-1.5"><span class="text-label-md">${label}</span>
  <div class="relative">${icon(iconName, 18, 'text-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none')}${input}</div></label>`;

const optional = (label) => html`${label} <span class="font-normal text-on-surface-variant">(opsional)</span>`;

/**
 * Screen: Modal Tambah / Edit Santri.
 * @param v nilai awal form (row santri saat edit)
 * @param edit true jika mode edit
 * @param units daftar unit
 * @param tarifs pilihan tarif [{label, nominal}]
 */
export function santriFormView({ v, edit, units, tarifs }) {
  return html`<div role="dialog" aria-modal="true" aria-labelledby="modal-title" class="w-full max-w-xl bg-surface-container-lowest border border-outline-variant/80 shadow-2xl rounded-2xl overflow-hidden">
    <header class="px-gutter-lg py-gutter-md bg-primary text-on-primary flex items-center justify-between gap-gutter-md">
      <div class="flex items-center gap-3.5">
        <div class="w-10 h-10 rounded-xl bg-secondary text-on-secondary flex items-center justify-center shrink-0">${icon(edit ? 'edit' : 'person_add', 22)}</div>
        <div><h2 id="modal-title" class="font-headline text-title-lg">${edit ? 'Edit Data Santri' : 'Tambah Santri Baru'}</h2>
          <p class="text-body-sm text-on-primary/80">${edit ? 'Perubahan tarif berlaku untuk tagihan yang belum dibayar.' : 'Tagihan SPP bulan berjalan otomatis dibuat saat data santri disimpan.'}</p></div>
      </div>
      <button type="button" data-act="close-modal" aria-label="Tutup" class="w-8 h-8 rounded-lg text-on-primary/80 hover:text-on-primary hover:bg-white/15 flex items-center justify-center">${icon('close', 20)}</button>
    </header>
    <form class="flex flex-col">
      <div class="p-gutter-lg flex flex-col gap-gutter-md">
        <div class="grid grid-cols-1 sm:grid-cols-12 gap-gutter-md">
          ${field('Nama Lengkap Santri', 'person', html`<input name="nama" required maxlength="80" value="${v.nama}" placeholder="Misal: Aisyah Humaira" class="${INPUT}">`, 'sm:col-span-7')}
          ${field('NIS', 'badge', html`<input name="nis" required pattern="[0-9A-Za-z.\\-]{3,30}" value="${v.nis}" ${edit ? html`readonly` : ''} placeholder="20260188" class="${INPUT} font-mono text-mono-md tabular-nums ${edit ? 'bg-surface-container-low' : ''}">`, 'sm:col-span-5')}
        </div>
        <div class="p-gutter-md rounded-xl bg-surface-container-low border border-outline-variant/70 grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${field('Unit', 'apartment', html`<select name="unit" required class="${INPUT} pr-9">${units.map((u) => html`<option ${v.unit === u ? html`selected` : ''}>${u}</option>`)}</select>`)}
          ${field('Pilihan SPP', 'payments', html`<select name="tarif" required class="${INPUT} pr-9">${tarifs.map((t) =>
            html`<option value="${t.nominal}" ${v.tarif === t.nominal ? html`selected` : ''}>${rupiah(t.nominal)} — ${t.label}</option>`)}</select>`)}
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          ${field(optional('Asrama / Kelas'), 'bed', html`<input name="asrama" maxlength="60" value="${v.asrama}" placeholder="Misal: Khadijah 02" class="${INPUT}">`)}
          ${field(optional('No. WhatsApp Wali'), 'chat', html`<input name="wa" inputmode="tel" maxlength="20" value="${v.wa}" placeholder="08xxxxxxxxxx" class="${INPUT} font-mono text-mono-md">`)}
        </div>
        <p data-role="error" class="hidden text-body-sm text-error" role="alert"></p>
      </div>
      <footer class="px-gutter-lg py-gutter-md bg-surface-container-low border-t border-outline-variant flex flex-wrap items-center justify-between gap-gutter-md">
        <p class="text-body-sm text-on-surface-variant flex items-center gap-1.5">${icon('event_available', 16, 'text-primary')}<span>Status awal mengikuti siklus tgl 1–10</span></p>
        <button type="submit" class="px-5 py-2.5 rounded-xl bg-primary text-on-primary hover:bg-primary-container text-label-lg shadow-sm flex items-center gap-2 transition-colors">${icon('check')}<span>${edit ? 'Simpan Perubahan' : 'Simpan Santri'}</span></button>
      </footer>
    </form>
  </div>`;
}
