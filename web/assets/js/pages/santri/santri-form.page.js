import { mount } from '../../core/html.js';
import { busy, showError, toast, closeOverlays } from '../../core/dom.js';
import { santriFormView } from './santri-form.view.js';

const EMPTY = { nama: '', nis: '', unit: '', tarif: 0, asrama: '', wa: '' };

/**
 * Buka modal tambah / edit santri.
 * @param ctx konteks halaman (services, router, on)
 * @param {{data: object, row?: object}} opts data = respons santri.list, row = santri yang diedit
 */
export function openSantriForm(ctx, { data, row = null }) {
  closeOverlays();
  const edit = Boolean(row);
  const v = row || EMPTY;
  const tarifs = [...data.tarifs];
  if (edit && !tarifs.some((t) => t.nominal === v.tarif)) tarifs.push({ label: 'Tarif saat ini', nominal: v.tarif });

  const modal = document.createElement('div');
  modal.dataset.overlay = '';
  modal.className = 'no-print fixed inset-0 z-50 bg-on-surface/45 flex items-start sm:items-center justify-center p-gutter-md overflow-y-auto';
  mount(modal, santriFormView({ v, edit, units: data.units, tarifs }));
  document.body.appendChild(modal);

  const form = modal.querySelector('form');
  form.nama.focus();
  modal.addEventListener('click', (e) => { if (e.target === modal) closeOverlays(); });
  ctx.on({ 'close-modal': closeOverlays });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const santri = Object.fromEntries(new FormData(form));
    const done = busy(form.querySelector('button[type="submit"]'), 'Menyimpan…');
    try {
      await (edit ? ctx.services.santri.update(santri) : ctx.services.santri.create(santri));
      closeOverlays();
      toast(edit ? 'Data santri diperbarui.' : `${santri.nama} ditambahkan. Tagihan bulan ini sudah dibentuk.`);
      ctx.router.reload();
    } catch (err) {
      done();
      showError(form.querySelector('[data-role="error"]'), err.message);
    }
  });
}
