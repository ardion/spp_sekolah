import { html, mount } from '../../core/html.js';
import { toast } from '../../core/dom.js';
import { waLink } from '../../core/format.js';
import { alertBox, spinner } from '../../ui/components.js';
import { taskLayout } from '../../ui/layouts.js';
import { receiptWhatsappText } from '../../ui/receipt.js';
import { kuitansiView, kuitansiActionsView } from './kuitansi.view.js';

/** Route: /kuitansi/:no (?baru=1 setelah pembayaran baru dicatat) */
export async function KuitansiPage({ root, services, params, query, alive, on }) {
  const layout = (content) => taskLayout({
    title: 'Kuitansi Pembayaran SPP',
    subtitle: 'Bukti pembayaran resmi tercatat di sistem',
    backLabel: 'Daftar Santri',
    right: kuitansiActionsView(),
    content: html`<div class="max-w-2xl mx-auto flex flex-col gap-gutter-lg">${content}</div>`,
  });
  mount(root, layout(spinner('Memuat kuitansi…')));

  let k;
  try {
    k = await services.receipt.get(params.no);
  } catch (err) {
    if (alive()) mount(root, layout(alertBox(err.message)));
    return;
  }
  if (!alive()) return;

  mount(root, layout(kuitansiView(k, query.get('baru') === '1')));
  on({
    'kw-wa': () => {
      window.open(waLink(k.waWali, receiptWhatsappText(k)), '_blank', 'noopener');
      if (!k.waWali) toast('No. WhatsApp wali belum diisi — pilih kontak secara manual di WhatsApp.');
    },
  });
}
