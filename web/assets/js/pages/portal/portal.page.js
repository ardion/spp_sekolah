import { mount } from '../../core/html.js';
import { $, busy, toast } from '../../core/dom.js';
import { rupiah, waLink } from '../../core/format.js';
import { alertBox, spinner } from '../../ui/components.js';
import { portalLayout } from '../../ui/layouts.js';
import { portalSearchView, portalResultView } from './portal.view.js';

/** NIS yang sedang dilihat disimpan di query (?nis=) supaya link bisa dibagikan ke wali. */
const currentNis = () => new URLSearchParams(location.search).get('nis') || '';
const setNis = (nis) => history.replaceState(null, '', '/portal' + (nis ? '?nis=' + encodeURIComponent(nis) : '') + location.hash);

export function contactTu(boot, text) {
  if (!boot.waTu) {
    toast('Nomor WhatsApp TU belum diatur. Silakan datang langsung ke kantor Tata Usaha.');
    return;
  }
  window.open(waLink(boot.waTu, text), '_blank', 'noopener');
}

/** Aksi tombol di layout portal (dipakai semua screen portal). */
export const portalLayoutActions = (boot) => ({
  'hubungi-tu': () => contactTu(boot, `Assalamu'alaikum TU ${boot.lembaga}, saya ingin bertanya tentang SPP.`),
});

/** Route portal: / */
export function PortalPage({ root, boot, services, router, alive, on }) {
  const nis = currentNis();
  mount(root, portalLayout({ boot, content: portalSearchView(nis) }));

  let data = null;
  const form = $('#portal-form');
  const result = $('#portal-result');

  const check = async (value) => {
    if (!value) return;
    setNis(value);
    const done = busy(form.querySelector('button[type="submit"]'), 'Mencari…');
    mount(result, spinner('Mencari data santri…'));
    try {
      data = await services.portal.check(value);
      if (!alive()) return;
      mount(result, portalResultView(data));
    } catch (err) {
      if (!alive()) return;
      mount(result, alertBox(err.message));
    } finally {
      done();
    }
  };

  form.addEventListener('submit', (e) => { e.preventDefault(); check(form.nis.value.trim()); });
  on({
    ...portalLayoutActions(boot),
    'portal-kw': (el) => router.navigate(`/kuitansi/${encodeURIComponent(data.santri.nis)}/${encodeURIComponent(el.dataset.no)}`),
    'portal-konfirmasi': () => {
      const jenis = data.status.cta === 'pelunasan' ? 'pelunasan sisa' : 'pembayaran';
      contactTu(boot, `Assalamu'alaikum TU ${boot.lembaga}. Saya wali dari ${data.santri.nama} (NIS ${data.santri.nis}). ` +
        `Saya ingin konfirmasi ${jenis} SPP sebesar ${rupiah(data.status.amount)}. Bukti transfer saya lampirkan.`);
    },
  });
  if (nis) check(nis);
}
