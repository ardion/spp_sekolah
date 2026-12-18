// Uji escape template html`` (proteksi XSS). Jalankan: node dev/test-html.mjs
import assert from 'node:assert';
import { html, raw } from '../web/assets/js/core/html.js';

const evil = '<img src=x onerror="alert(1)">';
assert.strictEqual(String(html`<p title="${evil}">${evil}</p>`),
  '<p title="&lt;img src=x onerror=&quot;alert(1)&quot;&gt;">&lt;img src=x onerror=&quot;alert(1)&quot;&gt;</p>');
assert.strictEqual(String(html`<ul>${['a<', 'b'].map((x) => html`<li>${x}</li>`)}</ul>`), '<ul><li>a&lt;</li><li>b</li></ul>');
assert.strictEqual(String(html`${null}${undefined}${false}${0}`), '0');
assert.strictEqual(String(html`${raw('<b>ok</b>')}`), '<b>ok</b>');
console.log('OK — html escape');
