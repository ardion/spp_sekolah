/**
 * Controller: terjemahkan input request → panggilan service. Tidak ada logika bisnis di sini.
 * Tiap handler menerima (data, ctx). ctx = { services, petugas, token }.
 */
const Controllers = {
  app: {
    bootstrap: function (data, ctx) {
      const set = ctx.services.repos.master.settings();
      const today = Clock.todayIso();
      return {
        lembaga: set.lembaga,
        aplikasi: set.aplikasi,
        waTu: set.waTu,
        infoBayar: set.infoBayar,
        today: today,
        ym: today.slice(0, 7),
        bulanIni: Period.long(today.slice(0, 7)),
      };
    },
  },

  auth: {
    login: function (data, ctx) { return ctx.services.auth.login(data.password, data.petugas); },
    logout: function (data, ctx) { return ctx.services.auth.logout(ctx.token); },
  },

  portal: {
    cek: function (data, ctx) { return ctx.services.portal.check(data.nis); },
    kuitansi: function (data, ctx) { return ctx.services.receipt.getForSantri(data.nis, data.no); },
  },

  santri: {
    list: function (data, ctx) { return ctx.services.santri.dashboard(); },
    create: function (data, ctx) { return ctx.services.santri.create(data); },
    update: function (data, ctx) { return ctx.services.santri.update(data); },
    setStatus: function (data, ctx) { return ctx.services.santri.setStatus(data.nis, data.aktif === true); },
  },

  pembayaran: {
    form: function (data, ctx) { return ctx.services.payment.form(data.nis); },
    create: function (data, ctx) { return ctx.services.payment.record(data, ctx.petugas); },
  },

  kuitansi: {
    get: function (data, ctx) { return ctx.services.receipt.get(data.no); },
  },

  laporan: {
    bulanan: function (data, ctx) { return ctx.services.report.monthly(data.ym); },
  },
};

/** Dependency container: rakit repository + service untuk satu request. */
const Container = {
  create: function () {
    const repos = createRepositories();
    return {
      repos: repos,
      auth: new AuthService(),
      santri: new SantriService(repos),
      payment: new PaymentService(repos),
      receipt: new ReceiptService(repos),
      report: new ReportService(repos),
      portal: new PortalService(repos),
    };
  },
};
