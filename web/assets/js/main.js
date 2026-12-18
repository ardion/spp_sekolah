/**
 * Composition root: rakit ApiClient → services → router → halaman.
 *
 *   /            panel admin TU (hash route #/santri, #/bayar/:nis, #/kuitansi/:no, #/laporan/:ym)
 *   /portal      portal wali santri, publik (#/ dan #/kuitansi/:nis/:no)
 */
import { API_URL } from './config.js';
import { ApiClient } from './core/api.js';
import { SessionStore } from './core/session.js';
import { Router } from './core/router.js';
import { html, mount } from './core/html.js';
import { closeOverlays } from './core/dom.js';
import { createServices } from './services/index.js';
import { alertBox } from './ui/components.js';
import { LoginPage } from './pages/login/login.page.js';
import { SantriPage } from './pages/santri/santri.page.js';
import { PembayaranPage } from './pages/pembayaran/pembayaran.page.js';
import { KuitansiPage } from './pages/kuitansi/kuitansi.page.js';
import { LaporanPage } from './pages/laporan/laporan.page.js';
import { PortalPage } from './pages/portal/portal.page.js';
import { PortalKuitansiPage } from './pages/portal/portal-kuitansi.page.js';

const ADMIN_ROUTES = [
  { path: '/login', page: LoginPage, guest: true },
  { path: '/santri', page: SantriPage, auth: true },
  { path: '/bayar/:nis?', page: PembayaranPage, auth: true },
  { path: '/kuitansi/:no', page: KuitansiPage, auth: true },
  { path: '/laporan/:ym?', page: LaporanPage, auth: true },
];

const PORTAL_ROUTES = [
  { path: '/', page: PortalPage },
  { path: '/kuitansi/:nis/:no', page: PortalKuitansiPage },
];

const isPortal = /^\/portal\/?$/.test(location.pathname);
const root = document.getElementById('app');
const session = new SessionStore();
let router;

const api = new ApiClient({
  url: API_URL,
  getToken: () => session.token,
  onUnauthorized: () => {
    if (isPortal) return;
    session.clear();
    session.flash('Sesi berakhir, silakan masuk kembali.');
    router.navigate('/login', { replace: true });
  },
});
const services = createServices(api);

// Satu event listener untuk semua elemen [data-act]. Tiap halaman mendaftarkan handler-nya lewat ctx.on().
let actions = {};
const globalActions = {
  print: () => window.print(),
  logout: () => {
    services.auth.logout().catch(() => {}); // sesi lokal tetap dihapus walau server gagal
    session.clear();
    router.navigate('/login', { replace: true });
  },
};
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  const handler = el && (actions[el.dataset.act] || globalActions[el.dataset.act]);
  if (handler) {
    e.preventDefault();
    handler(el, e);
  }
  if (!e.target.closest('#row-menu') && !e.target.closest('[data-act="row-menu"]')) document.getElementById('row-menu')?.remove();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeOverlays(); });

async function start() {
  if (!API_URL || API_URL.includes('XXXX')) {
    mount(root, html`<div class="m-gutter-xl">${alertBox('URL API belum diisi. Isi API_URL di web/assets/js/config.js dengan URL /exec Apps Script.')}</div>`);
    return;
  }

  let boot;
  try {
    boot = await services.app.bootstrap();
  } catch (err) {
    mount(root, html`<div class="m-gutter-xl">${alertBox('Gagal memuat aplikasi: ' + err.message)}</div>`);
    return;
  }
  document.title = (isPortal ? 'Portal Cek SPP — ' : '') + boot.aplikasi;

  router = new Router({
    routes: isPortal ? PORTAL_ROUTES : ADMIN_ROUTES,
    fallback: isPortal ? '/' : '/santri',
    guard: (route) => {
      if (route.auth && !session.isLoggedIn) return '/login';
      if (route.guest && session.isLoggedIn) return '/santri';
      return null;
    },
    onChange: (route, nav) => {
      closeOverlays();
      actions = {};
      window.scrollTo(0, 0);
      route.page({
        root, boot, session, services, router, ...nav,
        on: (map) => Object.assign(actions, map),
      });
    },
  });
  router.start();
}

start();
