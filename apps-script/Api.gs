/**
 * Entry point web app (Deploy → Web app → URL /exec).
 *
 * Request  (POST, body text/plain agar tanpa preflight CORS):
 *   { "action": "santri.list", "token": "<dari auth.login>", "data": { ... } }
 * Response:
 *   { "ok": true,  "data": ... }
 *   { "ok": false, "error": { "code": "VALIDATION", "message": "..." } }
 */

/** Daftar endpoint. auth: true → wajib token login admin. Action di luar daftar ini ditolak. */
const ROUTES = Object.freeze({
  'app.bootstrap': { auth: false, handler: 'app.bootstrap' },
  'auth.login': { auth: false, handler: 'auth.login' },
  'auth.logout': { auth: false, handler: 'auth.logout' },
  'portal.cek': { auth: false, handler: 'portal.cek' },
  'portal.kuitansi': { auth: false, handler: 'portal.kuitansi' },
  'santri.list': { auth: true, handler: 'santri.list' },
  'santri.create': { auth: true, handler: 'santri.create' },
  'santri.update': { auth: true, handler: 'santri.update' },
  'santri.setStatus': { auth: true, handler: 'santri.setStatus' },
  'pembayaran.form': { auth: true, handler: 'pembayaran.form' },
  'pembayaran.create': { auth: true, handler: 'pembayaran.create' },
  'kuitansi.get': { auth: true, handler: 'kuitansi.get' },
  'laporan.bulanan': { auth: true, handler: 'laporan.bulanan' },
});

function doPost(e) {
  return Api.respond(Api.handle(e && e.postData ? e.postData.contents : ''));
}

function doGet() {
  return Api.respond({ ok: true, data: { app: 'AmanahSPP API' } });
}

const Api = {
  /** @param {string} body JSON mentah dari request */
  handle: function (body) {
    try {
      const req = Api.parse_(body);
      const route = Object.prototype.hasOwnProperty.call(ROUTES, req.action) ? ROUTES[req.action] : null;
      if (!route) throw new AppError('NOT_FOUND', 'Aksi tidak dikenal.');

      const services = Container.create();
      const ctx = { services: services, token: req.token, petugas: null };
      if (route.auth) ctx.petugas = services.auth.verify(req.token);

      const parts = route.handler.split('.');
      return { ok: true, data: Controllers[parts[0]][parts[1]](req.data, ctx) };
    } catch (err) {
      return Api.error_(err);
    }
  },

  respond: function (payload) {
    return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(ContentService.MimeType.JSON);
  },

  parse_: function (body) {
    let req;
    try { req = JSON.parse(body || '{}'); } catch (e) { throw AppError.validation('Format request tidak valid.'); }
    if (!req || typeof req !== 'object') throw AppError.validation('Format request tidak valid.');
    return {
      action: String(req.action || ''),
      token: req.token ? String(req.token) : '',
      data: req.data && typeof req.data === 'object' ? req.data : {},
    };
  },

  /** Error bisnis → pesan apa adanya. Error lain → dicatat, pesan umum ke pengguna (tanpa detail internal). */
  error_: function (err) {
    if (err instanceof AppError) return { ok: false, error: { code: err.code, message: err.message } };
    console.error(err && err.stack ? err.stack : err);
    return { ok: false, error: { code: 'INTERNAL', message: 'Terjadi kesalahan di server. Coba lagi, atau hubungi admin jika berulang.' } };
  },
};
