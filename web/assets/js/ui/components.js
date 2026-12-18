import { html } from '../core/html.js';

/** Ikon Material Symbols. */
export const icon = (name, size = 18, cls = '') =>
  html`<span class="material-symbols-outlined text-[${size}px] ${cls}" aria-hidden="true">${name}</span>`;

/** Warna per status: [badge, titik, teks, avatar]. */
const TONES = {
  lunas: ['bg-success-container text-on-success-container', 'bg-success', 'text-success', 'bg-secondary-container text-on-secondary-container'],
  dicicil: ['bg-secondary-container text-on-secondary-container', 'bg-secondary', 'text-secondary', 'bg-warning-container text-on-warning-container'],
  jatuh: ['bg-warning-container text-on-warning-container', 'bg-warning', 'text-warning', 'bg-warning-container text-on-warning-container'],
  belum: ['bg-error-container text-on-error-container', 'bg-error', 'text-error', 'bg-error-container text-on-error-container'],
  nonaktif: ['bg-surface-container text-on-surface-variant', 'bg-outline', 'text-on-surface-variant', 'bg-surface-container text-on-surface-variant'],
};

/** kind dari API (lunas, lunas-n, lunas-dimuka, dicicil, jatuh, belum, nonaktif) → set warna. */
export function tone(kind) {
  const [badge, dot, text, avatar] = TONES[String(kind).startsWith('lunas') ? 'lunas' : kind] || TONES.belum;
  return { badge, dot, text, avatar };
}

export function badge(kind, label, extra = '') {
  const t = tone(kind);
  return html`<span role="status" class="whitespace-nowrap inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full ${t.badge} ${extra}">
    <span class="w-1.5 h-1.5 rounded-full ${t.dot}" aria-hidden="true"></span><span class="font-body text-label-md">${label}</span></span>`;
}

export function kpiCard({ title, iconName, iconTone, body, highlight = false }) {
  const card = highlight
    ? 'bg-gradient-to-br from-primary to-primary-container text-on-primary shadow-md'
    : 'bg-surface-container-lowest border border-outline-variant/60 shadow-sm';
  return html`<article class="h-full ${card} rounded-xl p-gutter-lg flex flex-col justify-between gap-gutter-md">
    <header class="flex items-center justify-between gap-gutter-sm">
      <h2 class="text-label-md ${highlight ? 'text-on-primary-container' : 'text-on-surface-variant'}">${title}</h2>
      <span class="w-10 h-10 rounded-lg ${iconTone} flex items-center justify-center shrink-0">${icon(iconName, 20)}</span>
    </header>
    <div class="flex flex-col gap-gutter-xs">${body}</div>
  </article>`;
}

export const progressBar = (pct, barCls, trackCls = 'bg-surface-container') =>
  html`<div class="w-full h-1.5 rounded-full ${trackCls} overflow-hidden"><div class="h-full rounded-full ${barCls}" style="width:${pct}%"></div></div>`;

export const alertBox = (message, cls = 'bg-error-container text-on-error-container') =>
  html`<p class="p-gutter-md rounded-xl ${cls} flex items-center gap-2">${icon('error')}<span>${message}</span></p>`;

export const spinner = (text = 'Memuat data…') =>
  html`<p class="py-20 text-center text-on-surface-variant">${icon('progress_activity', 20, 'animate-spin')} ${text}</p>`;
