/**
 * Login admin TU: satu password bersama (Script Properties → ADMIN_PASSWORD) + nama petugas.
 * Sesi disimpan di CacheService (token acak, berlaku CONFIG.SESI_DETIK).
 */
class AuthService {
  constructor() {
    this.cache = CacheService.getScriptCache();
  }

  login(password, petugas) {
    const fails = Number(this.cache.get('login_fail') || 0);
    if (fails >= CONFIG.LOGIN_MAKS_GAGAL) throw AppError.rateLimited('Terlalu banyak percobaan gagal. Coba lagi 15 menit lagi.');
    const expected = PropertiesService.getScriptProperties().getProperty('ADMIN_PASSWORD');
    if (!expected || !AuthService.safeEqual_(String(password || ''), expected)) {
      this.cache.put('login_fail', String(fails + 1), CONFIG.LOGIN_KUNCI_DETIK);
      throw AppError.validation('Password salah.');
    }
    const name = Cell.text(petugas, 60) || 'Admin TU';
    const token = Utilities.getUuid();
    this.cache.put('sess_' + token, name, CONFIG.SESI_DETIK);
    return { token: token, petugas: name };
  }

  logout(token) {
    if (token) this.cache.remove('sess_' + token);
    return true;
  }

  /** @return {string} nama petugas pemilik sesi */
  verify(token) {
    const petugas = token ? this.cache.get('sess_' + String(token)) : null;
    if (!petugas) throw AppError.unauthorized();
    return petugas;
  }

  /** Bandingkan string tanpa berhenti di karakter pertama yang beda (mengurangi timing attack). */
  static safeEqual_(a, b) {
    let diff = a.length ^ b.length;
    for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
    return diff === 0;
  }
}
