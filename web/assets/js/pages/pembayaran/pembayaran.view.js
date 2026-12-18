import { html } from '../../core/html.js';
import { $ } from '../../core/dom.js';
import { rupiah, groupDigits, initials, rangeText } from '../../core/format.js';
import { icon, badge } from '../../ui/components.js';

const METODE_ICON = { 'Transfer Bank': 'account_balance', 'Tunai di TU': 'payments', QRIS: 'qr_code_2' };
const PREPAID_CHIPS = [0, 1, 3, 6];
const INPUT = 'w-full px-3.5 py-2.5 rounded-lg border border-outline-variant focus:border-primary focus:ring-1 focus:ring-primary';
const card = (on) => (on ? 'border-2 border-primary bg-surface-container-low' : 'border border-outline-variant bg-surface-container-lowest');

/**
 * Screen: Catat Pembayaran SPP.
 * @param f respons pembayaran.form
 * @param {import('./pembayaran.model.js').PaymentForm} model
 */
export function pembayaranView(f, model) {
  return html`<div class="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
    <section aria-label="Formulir Pembayaran SPP" class="lg:col-span-7 bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl p-gutter-lg flex flex-col gap-gutter-lg">
      <div class="border-b border-outline-variant/60 pb-gutter-md">
        <h2 class="font-headline text-headline-md">Detail Transaksi SPP</h2>
        <p class="text-body-sm text-on-surface-variant mt-1">Pastikan nama santri, bulan tagihan, dan metode pembayaran sesuai bukti masuk.</p>
      </div>
      <form id="pay-form" class="flex flex-col gap-gutter-lg" novalidate>
        <label class="flex flex-col gap-gutter-xs"><span class="text-label-md">Pilih Santri</span>
          <select id="pay-santri" class="${INPUT} text-body-md">
            ${f.options.map((o) => html`<option value="${o.nis}" ${o.nis === f.nis ? html`selected` : ''}>${o.nama} (NIS ${o.nis}) — ${o.unit}</option>`)}
          </select></label>
        <fieldset class="flex flex-col gap-gutter-sm"><legend class="text-label-md mb-gutter-sm">1. Tagihan Tertunggak &amp; Bulan Ini</legend>${monthsView(f, model)}</fieldset>
        ${f.row.aktif ? prepaidView(f, model) : html`<p class="p-3 rounded-lg bg-surface-container-low text-body-sm text-on-surface-variant">Santri non-aktif: hanya pelunasan tunggakan lama, tanpa bayar di muka.</p>`}
        <div class="p-gutter-md rounded-xl bg-surface-container-low border border-outline-variant/60 flex items-center justify-between gap-gutter-md">
          <div><p class="text-label-md">Total Tagihan</p><p id="total-hint" class="text-body-sm text-on-surface-variant tabular-nums"></p></div>
          <p id="total-view" class="font-headline text-headline-md text-primary tabular-nums shrink-0"></p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label class="flex flex-col gap-gutter-xs"><span class="text-label-md">Nominal Dibayar (Rp)</span>
            <input id="pay-nominal" inputmode="numeric" autocomplete="off" class="${INPUT} font-mono text-mono-md tabular-nums">
            <span id="nominal-hint" class="text-body-sm text-on-surface-variant">Ubah nominal jika bayar sebagian (cicil)</span></label>
          <label class="flex flex-col gap-gutter-xs"><span class="text-label-md">Tanggal Pembayaran</span>
            <input id="pay-tanggal" type="date" value="${f.today}" max="${f.today}" class="${INPUT} text-body-md tabular-nums"></label>
        </div>
        <fieldset class="flex flex-col gap-gutter-sm"><legend class="text-label-md mb-gutter-sm">Metode Pembayaran</legend>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">${f.metode.map((m) => metodeOption(m, model.metode === m))}</div>
        </fieldset>
        <label class="flex flex-col gap-gutter-xs"><span class="text-label-md">Catatan (Opsional)</span>
          <textarea id="pay-catatan" rows="2" maxlength="300" placeholder="Misal: Diterima via transfer BSI" class="${INPUT} placeholder:text-on-surface-variant text-body-md"></textarea></label>
        <p id="pay-err" class="hidden p-3 rounded-lg bg-error-container text-on-error-container text-body-sm" role="alert"></p>
        <div class="pt-gutter-md border-t border-outline-variant/60 flex items-center justify-end gap-gutter-sm">
          <a href="#/santri" class="px-gutter-md py-2.5 rounded-lg bg-surface-container-lowest text-primary border border-outline-variant hover:bg-surface-container-low text-label-lg">Batal</a>
          <button id="pay-submit" type="submit" class="inline-flex items-center gap-gutter-sm px-gutter-md py-2.5 rounded-lg bg-primary text-on-primary shadow-sm hover:bg-primary-container disabled:opacity-50 disabled:cursor-not-allowed text-label-lg transition-colors">${icon('receipt_long')}<span>Simpan &amp; Terbitkan Kuitansi</span></button>
        </div>
      </form>
    </section>
    <aside class="lg:col-span-5 flex flex-col gap-gutter-md">
      ${summaryCard(f)}
      ${historyCard(f)}
    </aside>
  </div>`;
}

function monthsView(f, model) {
  if (!f.outstanding.length) {
    return html`<p class="p-3 rounded-lg bg-success-container text-on-success-container text-body-sm">Tidak ada tunggakan — tagihan sampai bulan ini sudah lunas.</p>`;
  }
  return html`<div class="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">${f.outstanding.map((m) => {
    const on = model.months.has(m.ym);
    const tunggak = m.kind === 'tunggak';
    return html`<label class="flex flex-col gap-1 p-3 rounded-lg cursor-pointer ${card(on)}">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <input type="checkbox" data-month="${m.ym}" ${on ? html`checked` : ''} class="month-cb rounded border-outline-variant text-primary focus:ring-primary">
          <span class="text-label-md">${m.label}</span>
        </div>
        <span class="px-2 py-0.5 rounded-full text-body-sm ${tunggak ? 'bg-error-container text-on-error-container' : 'bg-secondary-container text-on-secondary-container'}">${tunggak ? 'Tunggak' : 'Bulan Ini'}</span>
      </div>
      <span class="text-body-sm text-on-surface-variant tabular-nums">${m.paid > 0 ? `Sisa ${rupiah(m.sisa)} dari ${rupiah(m.tagihan)}` : rupiah(m.sisa)}</span>
    </label>`;
  })}</div>`;
}

function prepaidView(f, model) {
  const stepBtn = (val, label, ic) => html`<button type="button" data-act="prepaid-step" data-val="${val}" aria-label="${label}" class="w-8 h-8 rounded-lg bg-surface-container-lowest border border-outline-variant flex items-center justify-center hover:bg-surface-container">${icon(ic)}</button>`;
  const chip = (val) => {
    const on = model.prepaid === val;
    return html`<button type="button" data-act="prepaid" data-val="${val}" ${val > f.future.length ? html`disabled` : ''} class="px-2.5 py-1 rounded-full text-label-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${on
      ? 'bg-primary text-on-primary' : 'bg-surface-container-lowest border border-outline-variant text-on-surface-variant hover:bg-surface-container'}">${val ? '+' + val : '0'} Bln</button>`;
  };
  return html`<div class="p-gutter-md rounded-xl bg-surface-container-low border border-outline-variant/60 flex flex-col gap-gutter-sm">
    <div class="flex flex-wrap items-center justify-between gap-gutter-sm">
      <div><p class="text-label-md">2. Tambah Bayar di Muka (Opsional, maks. 6 bln)</p><p id="prepaid-preview" class="text-body-sm text-on-surface-variant tabular-nums"></p></div>
      <div class="flex items-center gap-2">
        ${stepBtn(-1, 'Kurangi bulan bayar di muka', 'remove')}
        <span class="min-w-14 text-center font-mono text-mono-md tabular-nums">${model.prepaid} Bln</span>
        ${stepBtn(1, 'Tambah bulan bayar di muka', 'add')}
      </div>
    </div>
    <div class="flex flex-wrap items-center gap-1.5 pt-1">${PREPAID_CHIPS.map(chip)}</div>
  </div>`;
}

const metodeOption = (m, on) => html`<label class="flex items-center gap-2.5 p-3 rounded-lg cursor-pointer ${on ? card(true) : card(false) + ' hover:bg-surface-container-low'}">
  <input type="radio" name="metode" value="${m}" ${on ? html`checked` : ''} class="text-primary focus:ring-primary">
  ${icon(METODE_ICON[m] || 'payments', 18, on ? 'text-primary' : 'text-on-surface-variant')}<span class="text-label-md">${m}</span></label>`;

function summaryCard(f) {
  const s = f.santri;
  return html`<article class="bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl overflow-hidden">
    <header class="bg-gradient-to-br from-primary to-primary-container text-on-primary p-gutter-lg flex items-start justify-between gap-gutter-sm">
      <div class="flex items-center gap-3">
        <div class="w-11 h-11 rounded-full bg-white/15 flex items-center justify-center shrink-0"><span class="font-headline text-title-md">${initials(s.nama)}</span></div>
        <div><p class="font-mono text-mono-md text-on-primary-container tabular-nums">NIS ${s.nis}</p><h2 class="font-headline text-title-lg">${s.nama}</h2>
          <p class="text-body-sm text-on-primary-container">${s.unit} • ${rupiah(s.tarif)}/bln</p></div>
      </div>
      ${badge(f.row.kind, f.row.label, 'shrink-0')}
    </header>
    <div class="p-gutter-lg flex flex-col gap-gutter-sm">
      <div class="flex items-center justify-between gap-2"><span id="sum-label" class="text-body-md text-on-surface-variant"></span><span id="sum-sub" class="text-label-lg tabular-nums"></span></div>
      <div id="sum-sisa-row" class="hidden flex items-center justify-between"><span class="text-body-md text-secondary">Sisa Tagihan (Status: Dicicil)</span><span id="sum-sisa" class="text-label-lg text-secondary tabular-nums"></span></div>
      <div class="flex items-center justify-between"><span class="text-body-md text-on-surface-variant">Biaya Administrasi</span><span class="text-body-md tabular-nums">Rp 0</span></div>
      <div class="pt-gutter-sm border-t border-outline-variant flex items-center justify-between"><span class="text-label-lg">Total Dibayar</span><span id="sum-total" class="font-headline text-headline-md text-primary tabular-nums"></span></div>
    </div>
  </article>`;
}

const historyCard = (f) => html`<article class="bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl p-gutter-lg flex flex-col gap-gutter-md">
  <h3 class="font-headline text-title-md">Riwayat 3 Bulan Terakhir</h3>
  ${f.riwayat.length
    ? html`<ul class="divide-y divide-outline-variant/60">${f.riwayat.map((h) => html`<li class="py-2.5 flex items-center justify-between gap-2">
        <div><p class="text-label-md">${h.bulan}</p><p class="text-body-sm tabular-nums ${h.kind === 'belum' ? 'text-error' : 'text-on-surface-variant'}">${h.sub}</p></div>${badge(h.kind, h.label)}</li>`)}</ul>`
    : html`<p class="text-body-sm text-on-surface-variant">Belum ada tagihan.</p>`}
</article>`;

/** Perbarui angka ringkasan tanpa render ulang (dipanggil saat mengetik nominal). */
export function updateSummary(f, model) {
  const { all, total, amount, remaining, prepaidMonths, error } = model;
  const nominal = $('#pay-nominal');
  if (document.activeElement !== nominal) nominal.value = groupDigits(amount);

  const tarif = f.santri.tarif;
  $('#total-view').textContent = rupiah(total);
  $('#total-hint').textContent = !all.length ? 'Belum ada bulan dipilih'
    : all.every((m) => m.sisa === tarif) ? `${all.length} bulan × ${rupiah(tarif)} / bulan` : `${all.length} bulan (termasuk sisa cicilan)`;

  const preview = $('#prepaid-preview');
  if (preview) {
    preview.textContent = prepaidMonths.length ? `Termasuk: ${rangeText(prepaidMonths)} (Lunas di Muka)`
      : f.future.length ? 'Belum ada tambahan bulan ke depan' : 'Sudah lunas di muka s.d. batas 6 bulan ke depan';
  }

  $('#sum-label').textContent = !all.length ? 'Belum ada bulan dipilih' : `${all.length} Bulan Dipilih (${rangeText(all)})`;
  $('#sum-sub').textContent = rupiah(total);
  $('#sum-sisa-row').classList.toggle('hidden', !(remaining > 0 && amount > 0));
  $('#sum-sisa').textContent = rupiah(remaining);
  $('#sum-total').textContent = rupiah(amount);

  const hint = $('#nominal-hint');
  const showErr = error && all.length;
  hint.textContent = showErr ? error : remaining > 0 ? `Bayar sebagian → status Dicicil, sisa ${rupiah(remaining)}` : 'Ubah nominal jika bayar sebagian (cicil)';
  hint.className = 'text-body-sm ' + (showErr ? 'text-error' : remaining > 0 ? 'text-secondary' : 'text-on-surface-variant');
  $('#pay-submit').disabled = Boolean(error);
}
