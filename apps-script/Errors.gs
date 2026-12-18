/**
 * Error yang pesannya aman ditampilkan ke pengguna. Error lain dianggap bug:
 * dicatat di log Apps Script dan dikirim ke frontend sebagai pesan umum (INTERNAL).
 */
class AppError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }

  static validation(message) { return new AppError('VALIDATION', message); }
  static notFound(message) { return new AppError('NOT_FOUND', message); }
  static conflict(message) { return new AppError('CONFLICT', message); }
  static unauthorized() { return new AppError('UNAUTHORIZED', 'Sesi berakhir, silakan masuk kembali.'); }
  static rateLimited(message) { return new AppError('RATE_LIMITED', message); }
  static busy() { return new AppError('BUSY', 'Server sedang sibuk, coba lagi.'); }
  static setup(message) { return new AppError('SETUP', message); }
}
