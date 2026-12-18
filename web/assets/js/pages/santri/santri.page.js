import { mount } from '../../core/html.js';
import { $, toast, closeOverlays } from '../../core/dom.js';
import { alertBox, spinner } from '../../ui/components.js';
import { adminLayout } from '../../ui/layouts.js';
import { santriView, rowsView, rowMenuView, STATUS_TABS } from './santri.view.js';
import { openSantriForm } from './santri-form.page.js';

// Filter bertahan selama tab terbuka (kembali dari Catat Bayar tidak me-reset filter).
const filter = { status: 'all', q: '', unit: 'all' };

/** Route: /santri */
export async function SantriPage(ctx) {
  const { root, services, router, alive, on } = ctx;
  const layout = (content) => adminLayout({ ...ctx, active: '/santri', content });
  mount(root, layout(spinner()));

  let data;
  try {
    data = await services.santri.list();
  } catch (err) {
    if (alive()) mount(root, layout(alertBox(err.message)));
    return;
  }
  if (!alive()) return;

  const findRow = (nis) => data.rows.find((r) => r.nis === nis);

  const drawRows = () => {
    const rows = applyFilter(data.rows);
    mount($('#santri-tbody'), rowsView(rows));
    $('#row-count').textContent = `Menampilkan ${rows.length} dari ${data.rows.length} santri`;
  };

  const draw = () => {
    mount(root, layout(santriView(data, filter, countByStatus(data.rows))));
    $('#search-santri').addEventListener('input', (e) => { filter.q = e.target.value; drawRows(); });
    $('#filter-program').addEventListener('change', (e) => { filter.unit = e.target.value; drawRows(); });
    drawRows();
  };

  const changeStatus = async (nis, aktif) => {
    closeOverlays();
    const r = findRow(nis);
    const question = aktif
      ? `Aktifkan kembali ${r.nama}? Tagihan SPP dibentuk lagi mulai bulan ini.`
      : `Non-aktifkan ${r.nama}? Tagihan SPP berhenti mulai bulan depan. Riwayat & tunggakan lama tetap tersimpan.`;
    if (!confirm(question)) return;
    try {
      await services.santri.setStatus(nis, aktif);
      toast(r.nama + (aktif ? ' diaktifkan kembali.' : ' dinonaktifkan.'));
      router.reload();
    } catch (err) {
      toast(err.message, { error: true });
    }
  };

  on({
    filter: (el) => { filter.status = el.dataset.status; draw(); },
    'row-menu': (el) => openRowMenu(el),
    'add-santri': () => openSantriForm(ctx, { data }),
    'edit-santri': (el) => openSantriForm(ctx, { data, row: findRow(el.dataset.nis) }),
    deactivate: (el) => changeStatus(el.dataset.nis, false),
    activate: (el) => changeStatus(el.dataset.nis, true),
  });
  draw();
}

function countByStatus(rows) {
  const counts = Object.fromEntries(STATUS_TABS.map(([key]) => [key, 0]));
  rows.forEach((r) => { counts[r.filter]++; if (r.aktif) counts.all++; });
  return counts;
}

function applyFilter(rows) {
  const q = filter.q.toLowerCase().trim();
  return rows.filter((r) =>
    (filter.status === 'all' ? r.aktif : r.filter === filter.status) &&
    (filter.unit === 'all' || r.unit === filter.unit) &&
    (!q || r.nama.toLowerCase().includes(q) || r.nis.toLowerCase().includes(q)));
}

function openRowMenu(button) {
  const nis = button.dataset.nis;
  const old = document.getElementById('row-menu');
  closeOverlays();
  if (old && old.dataset.nis === nis) return; // klik kedua = tutup

  const rect = button.getBoundingClientRect();
  const menu = document.createElement('div');
  Object.assign(menu, { id: 'row-menu', className: 'fixed z-50 w-52 rounded-xl bg-surface-container-lowest border border-outline-variant shadow-xl py-1.5' });
  menu.dataset.nis = nis;
  menu.dataset.overlay = '';
  menu.setAttribute('role', 'menu');
  menu.style.top = rect.bottom + 6 + 'px';
  menu.style.left = Math.max(12, rect.right - 208) + 'px';
  mount(menu, rowMenuView(nis));
  document.body.appendChild(menu);
  menu.querySelector('button').focus();
}
