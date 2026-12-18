/**
 * Sesi login admin. Token di sessionStorage (hilang saat tab ditutup),
 * nama petugas terakhir di localStorage (untuk mengisi form login).
 */
export class SessionStore {
  constructor(storage = window.sessionStorage, persistent = window.localStorage) {
    this.storage = storage;
    this.persistent = persistent;
    this.flashMessage = '';
  }

  get token() { return this.storage.getItem('spp_token') || ''; }
  get petugas() { return this.storage.getItem('spp_petugas') || ''; }
  get isLoggedIn() { return Boolean(this.token); }

  get lastPetugas() { return this.persistent.getItem('spp_last_petugas') || ''; }

  start({ token, petugas }) {
    this.storage.setItem('spp_token', token);
    this.storage.setItem('spp_petugas', petugas);
    this.persistent.setItem('spp_last_petugas', petugas);
  }

  clear() {
    this.storage.removeItem('spp_token');
    this.storage.removeItem('spp_petugas');
  }

  /** Pesan sekali tampil (mis. "Sesi berakhir") untuk halaman berikutnya. */
  flash(message) { this.flashMessage = message; }

  takeFlash() {
    const m = this.flashMessage;
    this.flashMessage = '';
    return m;
  }
}
