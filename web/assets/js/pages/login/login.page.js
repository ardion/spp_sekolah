import { mount } from '../../core/html.js';
import { $, busy, showError } from '../../core/dom.js';
import { loginView } from './login.view.js';

/** Route: /login */
export function LoginPage({ root, boot, session, services, router }) {
  mount(root, loginView({ boot, flash: session.takeFlash(), lastPetugas: session.lastPetugas }));

  const form = $('#login-form');
  (session.lastPetugas ? form.password : form.petugas).focus();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const done = busy(form.querySelector('button[type="submit"]'), 'Memeriksa…');
    try {
      session.start(await services.auth.login(form.password.value, form.petugas.value.trim()));
      router.navigate('/santri', { replace: true });
    } catch (err) {
      done();
      showError($('#login-err'), err.message);
    }
  });
}
