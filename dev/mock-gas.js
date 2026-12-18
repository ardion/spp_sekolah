// Mock layanan Google Apps Script (in-memory) untuk uji lokal di Node & browser. Bukan untuk produksi.
(function (g) {
  const sheets = {};
  function makeSheet(name) {
    const data = [];
    const sh = {
      _data: data,
      getName: () => name,
      getLastRow: () => data.length,
      getMaxRows: () => Math.max(1000, data.length),
      setFrozenRows: () => {},
      getRange: (r, c, nr, nc) => ({
        setValues: (vals) => {
          vals.forEach((row, i) => {
            const rr = r - 1 + i;
            while (data.length <= rr) data.push([]);
            row.forEach((v, j) => { data[rr][c - 1 + j] = v; });
          });
        },
        getValues: () => {
          const out = [];
          for (let i = 0; i < nr; i++) {
            const row = [];
            for (let j = 0; j < nc; j++) row.push((data[r - 1 + i] || [])[c - 1 + j] ?? '');
            out.push(row);
          }
          return out;
        },
        setNumberFormat: () => {},
        setNotes: (notes) => { sh._notes = notes; },
      }),
    };
    return sh;
  }
  const ss = {
    getSheetByName: (n) => sheets[n] || null,
    insertSheet: (n) => (sheets[n] = makeSheet(n)),
  };
  const props = {};
  const cache = {};
  g.__mock = { sheets, props, cache, today: null };
  g.SpreadsheetApp = { getActiveSpreadsheet: () => ss };
  g.PropertiesService = { getScriptProperties: () => ({ getProperty: (k) => props[k] ?? null, setProperty: (k, v) => { props[k] = v; } }) };
  g.CacheService = { getScriptCache: () => ({ get: (k) => cache[k] ?? null, put: (k, v) => { cache[k] = v; }, remove: (k) => { delete cache[k]; } }) };
  g.LockService = { getScriptLock: () => ({ tryLock: () => true, releaseLock: () => {} }) };
  g.Session = { getScriptTimeZone: () => 'Asia/Jakarta' };
  g.Logger = { log: (...a) => console.log('[Logger]', ...a) };
  g.Utilities = {
    getUuid: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, () => ((Math.random() * 16) | 0).toString(16)),
    formatDate: (d, tz, fmt) => {
      const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(d).map((x) => [x.type, x.value]));
      return fmt.replace('yyyy', p.year).replace('MM', p.month).replace('dd', p.day);
    },
  };
  g.ContentService = { MimeType: { JSON: 'json' }, createTextOutput: (t) => ({ setMimeType() { return this; }, getContent: () => t }) };
})(typeof globalThis !== 'undefined' ? globalThis : window);
