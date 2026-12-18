import { mount } from '../../core/html.js';
import { alertBox, spinner } from '../../ui/components.js';
import { portalLayout } from '../../ui/layouts.js';
import { portalKuitansiView } from './portal.view.js';
import { portalLayoutActions } from './portal.page.js';

/** Route portal: /kuitansi/:nis/:no */
export async function PortalKuitansiPage({ root, boot, services, params, alive, on }) {
  const layout = (content) => portalLayout({ boot, content });
  mount(root, layout(spinner('Memuat kuitansi…')));
  on(portalLayoutActions(boot));

  let k;
  try {
    k = await services.receipt.getPublic(params.nis, params.no);
  } catch (err) {
    if (alive()) mount(root, layout(alertBox(err.message)));
    return;
  }
  if (!alive()) return;
  mount(root, layout(portalKuitansiView(k)));
}
