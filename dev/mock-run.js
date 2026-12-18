// Preview lokal: fetch ke API mock dijawab oleh doPost() backend asli (apps-script/*.gs) dengan database in-memory.
// Data di-reset setiap halaman dimuat ulang.
(function () {
  PropertiesService.getScriptProperties().setProperty('ADMIN_PASSWORD', 'admin123');
  isiDataContoh();
  const MOCK_URL = 'https://mock.local/exec';
  const realFetch = window.fetch.bind(window);
  window.fetch = function (url, opt) {
    if (url !== MOCK_URL) return realFetch(url, opt);
    return new Promise(function (resolve) {
      setTimeout(function () {
        const body = doPost({ postData: { contents: opt.body } }).getContent();
        resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }, 150); // simulasi latensi jaringan
    });
  };
})();
