import { html } from '../core/html.js';
import { initials, portalUrl } from '../core/format.js';
import { icon } from './components.js';

const NAV = [
  { path: '/santri', icon: 'group', label: 'Data Santri & SPP' },
  { path: '/bayar', icon: 'payments', label: 'Catat Pembayaran' },
  { path: '/laporan', icon: 'summarize', label: 'Laporan Bulanan' },
];

/** Layout admin: sidebar + konten. Tombol logout memicu action "logout" (didaftarkan di main.js). */
export function adminLayout({ boot, session, active, content }) {
  return html`<div class="min-h-screen flex flex-col lg:flex-row bg-surface">
    <aside class="no-print lg:w-64 lg:shrink-0 lg:min-h-screen bg-primary text-on-primary flex flex-col justify-between gap-gutter-md p-gutter-md lg:p-gutter-lg">
      <div class="flex flex-col gap-gutter-md lg:gap-gutter-xl">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shrink-0 shadow-sm">${icon('account_balance', 22)}</div>
          <div><p class="font-headline text-title-lg">${boot.aplikasi}</p><p class="text-body-sm text-on-primary-container">${boot.lembaga}</p></div>
        </div>
        <nav aria-label="Navigasi Admin" class="flex flex-row flex-wrap lg:flex-col gap-1.5">
          ${NAV.map((n) => {
            const on = n.path === active;
            return html`<a href="#${n.path}" ${on ? html`aria-current="page"` : ''} class="flex items-center gap-3 px-3.5 py-2.5 rounded-lg transition-colors ${on
              ? 'bg-white/15 text-on-primary border border-white/10'
              : 'text-on-primary-container hover:bg-white/10 hover:text-on-primary'}">${icon(n.icon, 20)}<span class="text-label-lg">${n.label}</span></a>`;
          })}
        </nav>
      </div>
      <div class="flex flex-col gap-gutter-md pt-gutter-md border-t border-white/15">
        <a href="${portalUrl()}" target="_blank" rel="noopener" class="flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-white/10 border border-white/15 hover:bg-white/20 transition-colors">
          <span class="text-label-md">Buka Portal Santri</span>${icon('open_in_new')}</a>
        <div class="flex items-center gap-3 px-1">
          <div class="w-9 h-9 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0 text-label-md">${initials(session.petugas)}</div>
          <div class="flex-1 min-w-0"><p class="text-label-md truncate">${session.petugas}</p><p class="text-body-sm text-on-primary-container">Petugas TU</p></div>
          <button type="button" data-act="logout" title="Keluar" aria-label="Keluar" class="w-8 h-8 rounded-lg hover:bg-white/15 flex items-center justify-center">${icon('logout')}</button>
        </div>
      </div>
    </aside>
    <main class="flex-1 min-w-0 p-gutter-md md:p-gutter-xl"><div class="max-w-[1280px] mx-auto flex flex-col gap-section">${content}</div></main>
  </div>`;
}

/** Layout halaman tugas (Catat Pembayaran, Kuitansi): header dengan tombol kembali. */
export function taskLayout({ title, subtitle = '', backLabel = 'Kembali', backHref = '#/santri', right = '', content }) {
  return html`<header class="no-print bg-surface-container-lowest border-b border-outline-variant px-gutter-md md:px-gutter-xl py-gutter-md">
    <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
      <div class="flex items-center gap-gutter-md">
        <a href="${backHref}" class="inline-flex items-center gap-2 px-3 py-1.5 rounded bg-surface-container-low border border-outline-variant hover:bg-surface-container transition-colors">${icon('arrow_back')}<span class="text-label-md">${backLabel}</span></a>
        <div><h1 class="font-headline text-title-lg">${title}</h1><p class="text-body-sm text-on-surface-variant">${subtitle}</p></div>
      </div>
      ${right}
    </div>
  </header>
  <main class="p-gutter-md md:p-gutter-xl">${content}</main>`;
}

/** Layout portal wali santri (publik). */
export function portalLayout({ boot, content }) {
  return html`<div class="min-h-screen flex flex-col bg-surface">
    <header class="no-print bg-surface-container-lowest border-b border-outline-variant px-gutter-md md:px-gutter-xl py-gutter-md">
      <div class="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
        <a href="#/" class="flex items-center gap-3">
          <div class="w-9 h-9 rounded bg-primary text-on-primary flex items-center justify-center shrink-0">${icon('account_balance', 20)}</div>
          <div><p class="font-headline text-title-md">Portal Cek SPP Santri</p><p class="text-body-sm text-on-surface-variant">${boot.lembaga} • Layanan Wali &amp; Santri</p></div>
        </a>
        <button type="button" data-act="hubungi-tu" class="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-surface-container-low border border-outline-variant/60 text-primary hover:bg-surface-container">${icon('support_agent')}<span class="text-label-md">Hubungi Tata Usaha</span></button>
      </div>
    </header>
    <main class="flex-1 p-gutter-md md:p-gutter-xl"><div class="max-w-5xl mx-auto flex flex-col gap-section">${content}</div></main>
  </div>`;
}
