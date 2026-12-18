import { html, mount } from '../../core/html.js';
import { $, busy, showError } from '../../core/dom.js';
import { groupDigits, parseDigits } from '../../core/format.js';
import { alertBox, spinner } from '../../ui/components.js';
import { taskLayout } from '../../ui/layouts.js';
import { PaymentForm } from './pembayaran.model.js';
import { pembayaranView, updateSummary } from './pembayaran.view.js';

/** Route: /bayar/:nis? */
export async function PembayaranPage(ctx) {
  const { root, boot, session, services, router, params, alive, on } = ctx;
  const layout = (content, right = '') => taskLayout({
    title: 'Catat Pembayaran SPP',
    subtitle: `${boot.lembaga} • Pencatatan & Penerbitan Kuitansi`,
    right,
    content,
  });
  mount(root, layout(spinner()));

  let f;
  try {
    f = await services.payment.form(params.nis);
  } catch (err) {
    if (alive()) mount(root, layout(html`<div class="max-w-5xl mx-auto">${alertBox(err.message)}</div>`));
    return;
  }
  if (!alive()) return;
  if (!f.options.length) {
    mount(root, layout(html`<p class="text-center text-on-surface-variant">Belum ada santri aktif. Tambahkan santri terlebih dahulu.</p>`));
    return;
  }

  const model = new PaymentForm(f);
  const right = html`<span class="font-mono text-mono-md text-on-surface-variant tabular-nums">Petugas: ${session.petugas}</span>`;

  // Render ulang seluruh form, tapi pertahankan isian bebas (tanggal & catatan).
  const draw = () => {
    const keep = $('#pay-form') ? { tanggal: $('#pay-tanggal').value, catatan: $('#pay-catatan').value } : null;
    mount(root, layout(pembayaranView(f, model), right));
    if (keep) {
      $('#pay-tanggal').value = keep.tanggal;
      $('#pay-catatan').value = keep.catatan;
    }
    bind();
    updateSummary(f, model);
  };

  const bind = () => {
    $('#pay-santri').addEventListener('change', (e) => router.navigate('/bayar/' + encodeURIComponent(e.target.value), { replace: true }));
    root.querySelectorAll('.month-cb').forEach((cb) =>
      cb.addEventListener('change', () => { model.toggleMonth(cb.dataset.month, cb.checked); draw(); }));
    root.querySelectorAll('input[name="metode"]').forEach((r) =>
      r.addEventListener('change', () => { model.metode = r.value; draw(); }));
    const nominal = $('#pay-nominal');
    nominal.addEventListener('input', () => {
      model.nominal = parseDigits(nominal.value);
      nominal.value = groupDigits(model.nominal);
      updateSummary(f, model);
    });
    $('#pay-form').addEventListener('submit', submit);
  };

  const submit = async (e) => {
    e.preventDefault();
    const done = busy($('#pay-submit'), 'Menyimpan…');
    try {
      const res = await services.payment.create(model.toPayload({ tanggal: $('#pay-tanggal').value, catatan: $('#pay-catatan').value }));
      router.navigate(`/kuitansi/${encodeURIComponent(res.no)}?baru=1`);
    } catch (err) {
      done();
      showError($('#pay-err'), err.message);
    }
  };

  on({
    prepaid: (el) => { model.setPrepaid(Number(el.dataset.val)); draw(); },
    'prepaid-step': (el) => {
      const before = model.prepaid;
      model.setPrepaid(before + Number(el.dataset.val));
      if (model.prepaid !== before) draw();
    },
  });
  draw();
}
