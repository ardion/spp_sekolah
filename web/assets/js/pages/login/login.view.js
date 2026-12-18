import { html } from '../../core/html.js';
import { portalUrl } from '../../core/format.js';
import { icon } from '../../ui/components.js';

const INPUT = 'w-full px-3.5 py-2.5 rounded-lg border border-outline-variant text-body-md focus:border-primary focus:ring-1 focus:ring-primary';

/** Screen: Login Panel Tata Usaha. */
export function loginView({ boot, flash, lastPetugas }) {
  return html`<main class="min-h-screen flex items-center justify-center p-gutter-md">
    <form id="login-form" class="w-full max-w-sm bg-surface-container-lowest border border-outline-variant/60 shadow-sm rounded-xl overflow-hidden">
      <header class="bg-gradient-to-br from-primary to-primary-container text-on-primary p-gutter-lg flex items-center gap-3">
        <div class="w-11 h-11 rounded-lg bg-secondary text-on-secondary flex items-center justify-center shrink-0">${icon('account_balance', 22)}</div>
        <div><h1 class="font-headline text-title-lg">${boot.aplikasi}</h1><p class="text-body-sm text-on-primary-container">${boot.lembaga} • Panel Tata Usaha</p></div>
      </header>
      <div class="p-gutter-lg flex flex-col gap-gutter-md">
        ${flash ? html`<p class="p-3 rounded-lg bg-warning-container text-on-warning-container text-body-sm">${flash}</p>` : ''}
        <label class="flex flex-col gap-1.5"><span class="text-label-md">Nama Petugas</span>
          <input name="petugas" required autocomplete="name" value="${lastPetugas}" placeholder="Misal: Ust. Hendra Wijaya" class="${INPUT}"></label>
        <label class="flex flex-col gap-1.5"><span class="text-label-md">Password Admin</span>
          <input name="password" type="password" required autocomplete="current-password" class="${INPUT}"></label>
        <p id="login-err" class="hidden text-body-sm text-error" role="alert"></p>
        <button type="submit" class="inline-flex items-center justify-center gap-2 px-gutter-md py-2.5 rounded-lg bg-primary text-on-primary hover:bg-primary-container text-label-lg transition-colors">${icon('login')}<span>Masuk</span></button>
        <a href="${portalUrl()}" target="_blank" rel="noopener" class="text-center text-label-md text-primary underline">Buka Portal Cek SPP Santri</a>
      </div>
    </form>
  </main>`;
}
