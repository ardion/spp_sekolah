/**
 * Lapisan service frontend: satu method = satu endpoint API (lihat ROUTES di apps-script/Api.gs).
 * Halaman tidak pernah memanggil fetch/ApiClient langsung.
 * @param {import('../core/api.js').ApiClient} api
 */
export function createServices(api) {
  return {
    app: {
      bootstrap: () => api.request('app.bootstrap'),
    },
    auth: {
      login: (password, petugas) => api.request('auth.login', { password, petugas }),
      logout: () => api.request('auth.logout'),
    },
    santri: {
      list: () => api.request('santri.list'),
      create: (santri) => api.request('santri.create', santri),
      update: (santri) => api.request('santri.update', santri),
      setStatus: (nis, aktif) => api.request('santri.setStatus', { nis, aktif }),
    },
    payment: {
      form: (nis) => api.request('pembayaran.form', { nis }),
      create: (payload) => api.request('pembayaran.create', payload),
    },
    receipt: {
      get: (no) => api.request('kuitansi.get', { no }),
      getPublic: (nis, no) => api.request('portal.kuitansi', { nis, no }),
    },
    report: {
      monthly: (ym) => api.request('laporan.bulanan', { ym }),
    },
    portal: {
      check: (nis) => api.request('portal.cek', { nis }),
    },
  };
}
