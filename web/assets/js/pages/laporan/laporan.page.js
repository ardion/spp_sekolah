import { mount } from '../../core/html.js';
import { $ } from '../../core/dom.js';
import { alertBox, spinner } from '../../ui/components.js';
import { adminLayout } from '../../ui/layouts.js';
import { laporanView } from './laporan.view.js';

/** Route: /laporan/:ym? */
export async function LaporanPage(ctx) {
  const { root, services, router, params, alive } = ctx;
  const layout = (content) => adminLayout({ ...ctx, active: '/laporan', content });
  mount(root, layout(spinner()));

  let L;
  try {
    L = await services.report.monthly(params.ym || '');
  } catch (err) {
    if (alive()) mount(root, layout(alertBox(err.message)));
    return;
  }
  if (!alive()) return;

  mount(root, layout(laporanView(L)));
  $('#lap-periode').addEventListener('change', (e) => router.navigate('/laporan/' + e.target.value));
}
