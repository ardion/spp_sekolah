/** Error dari API (code sama dengan backend: VALIDATION, NOT_FOUND, UNAUTHORIZED, NETWORK, ...). */
export class ApiError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

/**
 * Klien HTTP ke Apps Script (apps-script/Api.gs).
 * Body dikirim sebagai text/plain supaya browser tidak mengirim preflight CORS (Apps Script tidak melayani OPTIONS).
 */
export class ApiClient {
  /**
   * @param {object} opts
   * @param {string} opts.url URL /exec Apps Script
   * @param {() => string} opts.getToken token sesi admin saat ini
   * @param {() => void} opts.onUnauthorized dipanggil saat sesi habis
   */
  constructor({ url, getToken, onUnauthorized }) {
    this.url = url;
    this.getToken = getToken;
    this.onUnauthorized = onUnauthorized;
  }

  async request(action, data = {}) {
    let res;
    try {
      res = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ action, data, token: this.getToken() }),
      });
    } catch {
      throw new ApiError('NETWORK', 'Tidak bisa terhubung ke server. Periksa koneksi internet.');
    }
    if (!res.ok) throw new ApiError('HTTP_' + res.status, `Server tidak merespons (${res.status}).`);

    let body;
    try {
      body = await res.json();
    } catch {
      throw new ApiError('BAD_RESPONSE', 'Respons server tidak valid. Periksa URL API di config.js.');
    }
    if (body.ok) return body.data;

    const err = new ApiError(body.error?.code || 'UNKNOWN', body.error?.message || 'Terjadi kesalahan.');
    if (err.code === 'UNAUTHORIZED') this.onUnauthorized?.();
    throw err;
  }
}
