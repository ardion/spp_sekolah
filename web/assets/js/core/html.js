/**
 * Template HTML yang aman dari XSS: semua nilai yang disisipkan ke html`...` otomatis di-escape,
 * kecuali nilai yang memang HTML (hasil html`` lain atau raw()).
 *
 *   html`<p class="${cls}">${nama}</p>`        // nama di-escape
 *   html`<ul>${items.map((i) => html`<li>${i}</li>`)}</ul>`
 */
class SafeHtml {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ENTITIES[c]);
}

/** Tandai string sebagai HTML tepercaya. Jangan pernah dipakai untuk data dari pengguna/server. */
export function raw(value) {
  return new SafeHtml(String(value));
}

function render(value) {
  if (value === null || value === undefined || value === false) return '';
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(render).join('');
  return escapeHtml(value);
}

export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((v, i) => { out += render(v) + strings[i + 1]; });
  return new SafeHtml(out);
}

/** Pasang hasil html`` ke elemen. */
export function mount(el, view) {
  el.innerHTML = String(view);
}
