import { html, mount } from './html.js';
import { icon } from '../ui/components.js';

const $ = (sel, root = document) => root.querySelector(sel);
export { $ };

let toastTimer;
export function toast(message, { error = false } = {}) {
  const el = $('#toast');
  el.className = 'no-print fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] max-w-[90vw] px-gutter-md py-3 rounded-xl shadow-lg font-body text-label-md flex items-center gap-2 ' +
    (error ? 'bg-error text-white' : 'bg-primary text-on-primary');
  mount(el, html`${icon(error ? 'error' : 'task_alt', 18)}<span>${message}</span>`);
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), error ? 6000 : 3500);
}

/** Tombol dalam keadaan memproses (disabled + spinner). Kembalikan fungsi untuk memulihkan. */
export function busy(button, label = 'Memproses…') {
  if (!button) return () => {};
  const original = button.innerHTML;
  button.disabled = true;
  mount(button, html`${icon('progress_activity', 18, 'animate-spin')}<span>${label}</span>`);
  return () => {
    if (!button.isConnected) return;
    button.disabled = false;
    button.innerHTML = original;
  };
}

/** Tampilkan pesan error di elemen (dan buka elemennya). */
export function showError(el, message) {
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
}

/** Hapus overlay (menu baris, modal) yang menempel di body. */
export function closeOverlays() {
  document.querySelectorAll('[data-overlay]').forEach((el) => el.remove());
}
