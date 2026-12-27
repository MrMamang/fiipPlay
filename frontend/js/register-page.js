import { initNavbar, register, setFlash } from './auth.js';
import { showBanner, clearBanner, showFieldErrors, clearFieldErrors, setButtonLoading } from './ui.js';

initNavbar('register');

const bannerEl = document.getElementById('register-banner');
const form = document.getElementById('register-form');
const submitBtn = document.getElementById('register-submit');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearBanner(bannerEl);
  clearFieldErrors(form);

  const payload = {
    name: form.name.value.trim(),
    email: form.email.value.trim(),
    password: form.password.value,
    role: form.role.value,
  };

  setButtonLoading(submitBtn, true, 'Mendaftarkan...');
  try {
    await register(payload);
    setFlash('success', 'Registrasi berhasil. Silakan masuk dengan akun yang baru dibuat.');
    window.location.href = './login.html';
  } catch (err) {
    if (err.status === 422 && err.body?.errors) {
      showFieldErrors(form, err.body.errors);
      showBanner(bannerEl, 'error', 'Pendaftaran belum berhasil. Periksa kolom yang ditandai.');
    } else {
      showBanner(bannerEl, 'error', err.message);
    }
  } finally {
    setButtonLoading(submitBtn, false);
  }
});
