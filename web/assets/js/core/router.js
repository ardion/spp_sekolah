/**
 * Hash router: "#/bayar/20260118?x=1" → route "/bayar/:nis?" dengan params { nis } dan query URLSearchParams.
 * Tombol Back/Forward browser berfungsi karena tiap halaman punya URL sendiri.
 */
export class Router {
  /**
   * @param {object} opts
   * @param {{path: string, page: Function, auth?: boolean, guest?: boolean}[]} opts.routes
   * @param {string} opts.fallback path jika route tidak dikenal
   * @param {(route) => string|null} [opts.guard] kembalikan path untuk redirect, atau null
   * @param {(route, nav) => void} opts.onChange dipanggil saat route aktif berubah
   */
  constructor({ routes, fallback, guard, onChange }) {
    this.routes = routes.map((r) => ({ ...r, ...compile(r.path) }));
    this.fallback = fallback;
    this.guard = guard;
    this.onChange = onChange;
    this.visit = 0;
  }

  start() {
    window.addEventListener('hashchange', () => this.resolve());
    this.resolve();
  }

  /** Pindah halaman. replace: ganti entri history (tidak bisa di-Back). */
  navigate(path, { replace = false } = {}) {
    const url = '#' + path;
    if (replace) history.replaceState(null, '', url);
    else if (location.hash !== url) history.pushState(null, '', url);
    this.resolve();
  }

  /** Muat ulang halaman aktif tanpa menambah history. */
  reload() { this.resolve(); }

  resolve() {
    const [pathname, search = ''] = (location.hash.slice(1) || this.fallback).split('?');
    let route = null;
    let params = {};
    for (const r of this.routes) {
      const m = r.regex.exec(pathname);
      if (m) {
        route = r;
        r.keys.forEach((k, i) => { params[k] = m[i + 1] ? decodeURIComponent(m[i + 1]) : ''; });
        break;
      }
    }
    if (!route) return this.navigate(this.fallback, { replace: true });

    const redirect = this.guard?.(route);
    if (redirect && redirect !== pathname) return this.navigate(redirect, { replace: true });

    const visit = ++this.visit;
    this.onChange(route, {
      path: pathname,
      params,
      query: new URLSearchParams(search),
      // false jika pengguna sudah pindah halaman: hasil fetch lama tidak boleh menimpa layar baru
      alive: () => visit === this.visit,
    });
  }
}

/** "/bayar/:nis?" → regex + nama parameter. */
function compile(path) {
  const keys = [];
  const pattern = path.replace(/\/:(\w+)(\?)?/g, (_, key, optional) => {
    keys.push(key);
    return optional ? '(?:/([^/]+))?' : '/([^/]+)';
  });
  return { regex: new RegExp('^' + pattern + '/?$'), keys };
}
