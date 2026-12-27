import { initNavbar, consumeFlash, login } from './auth.js';
import { showBanner, clearBanner, showFieldErrors, clearFieldErrors, setButtonLoading } from './ui.js';

initNavbar('login');

const bannerEl = document.getElementById('login-banner');
const form = document.getElementById('login-form');
const submitBtn = document.getElementById('login-submit');

const flash = consumeFlash();
if (flash) {
  showBanner(bannerEl, flash.type, flash.message);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  clearFieldErrors(form);

  const email = form.email.value.trim();
  const password = form.password.value;

  setButtonLoading(submitBtn, true, 'Masuk...');
  try {
    await login(email, password);
    window.location.href = './index.html';
  } catch (err) {
    if (err.status === 422 && err.body?.errors) {
      showFieldErrors(form, err.body.errors);
      showBanner(bannerEl, 'error', 'Periksa kembali email dan password yang Anda masukkan.');
    } else if (err.status === 401) {
      showBanner(bannerEl, 'error', 'Email atau password tidak sesuai.');
    } else {
      showBanner(bannerEl, 'error', err.message);
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
