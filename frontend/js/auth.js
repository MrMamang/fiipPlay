import { apiFetch } from './api.js';
import { escapeHTML } from './ui.js';

const FLASH_KEY = 'flipplay_flash';

export function getSession() {
  const token = localStorage.getItem('token');
  const role = localStorage.getItem('userRole');
  const id = localStorage.getItem('userId');
  const name = localStorage.getItem('userName');
  return {
    token,
    role,
    id: id ? Number(id) : null,
    name,
    isAuthenticated: Boolean(token && id),
    isCreator: Boolean(token && id && role === 'creator'),
  };
}

export function saveSession(user, token) {
  localStorage.setItem('token', token);
  localStorage.setItem('userRole', user.role);
  localStorage.setItem('userId', String(user.id));
  localStorage.setItem('userName', user.name);
}

export function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('userId');
  localStorage.removeItem('userName');
}

export function setFlash(type, message) {
  sessionStorage.setItem(FLASH_KEY, JSON.stringify({ type, message }));
}

export function consumeFlash() {
  const raw = sessionStorage.getItem(FLASH_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(FLASH_KEY);
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function handleExpiredSession() {
  clearSession();
  setFlash('warning', 'Sesi kamu telah berakhir, silakan login kembali.');
  if (!window.location.pathname.endsWith('/login.html')) {
    window.location.href = './login.html';
  }
}

export async function login(email, password) {
  const result = await apiFetch('/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    skipAuthRedirect: true,
    skipAuthHeader: true,
  });

  saveSession(result.user, result.token);
  return result;
}

export async function register(payload) {
  return apiFetch('/register', {
    method: 'POST',
    body: JSON.stringify(payload),
    skipAuthRedirect: true,
    skipAuthHeader: true,
  });
}

export async function logout() {
  try {
    await apiFetch('/logout', { method: 'POST', skipAuthRedirect: true });
  } catch {
    // Tetap hapus token lokal meskipun token di server sudah kedaluwarsa.
  } finally {
    clearSession();
    setFlash('success', 'Kamu berhasil keluar dari akun.');
    window.location.href = './login.html';
  }
}

export function requireAuth() {
  const session = getSession();
  if (!session.isAuthenticated) {
    setFlash('warning', 'Silakan login terlebih dahulu untuk melihat rating pribadi.');
    window.location.href = './login.html';
    return false;
  }
  return true;
}

export function requireCreatorAccess() {
  const session = getSession();
  if (!session.isAuthenticated) {
    setFlash('warning', 'Silakan login terlebih dahulu untuk membuka Creator Studio.');
    window.location.href = './login.html';
    return false;
  }
  if (!session.isCreator) {
    setFlash('error', 'Akses ditolak. Halaman Creator Studio hanya untuk akun dengan role creator.');
    window.location.href = './login.html';
    return false;
  }
  return true;
}

export function initNavbar(activePage) {
  const navSlot = document.getElementById('site-nav');
  if (!navSlot) return;

  const session = getSession();
  const catalogCurrent = activePage === 'catalog' ? ' aria-current="page"' : '';
  const ratingsCurrent = activePage === 'ratings' ? ' aria-current="page"' : '';
  const studioCurrent = activePage === 'studio' ? ' aria-current="page"' : '';
  const loginCurrent = activePage === 'login' ? ' aria-current="page"' : '';
  const registerCurrent = activePage === 'register' ? ' aria-current="page"' : '';

  const ratingsLink = session.isAuthenticated
    ? `<li><a href="./ratings.html" class="nav-link"${ratingsCurrent}>Rating Saya</a></li>`
    : '';

  const studioLink = session.isCreator
    ? `<li><a href="./studio.html" class="nav-link"${studioCurrent}>Creator Studio</a></li>`
    : '';

  const authArea = session.isAuthenticated
    ? `
      <li class="nav-user">
        <span class="nav-user-name">${escapeHTML(session.name || 'Akun')}</span>
        <span class="role-tag role-${escapeHTML(session.role || 'user')}">${escapeHTML(session.role === 'creator' ? 'Creator' : 'User')}</span>
      </li>
      <li><button type="button" id="logout-btn" class="btn btn-ghost btn-sm">Keluar</button></li>
    `
    : `
      <li><a href="./login.html" class="nav-link"${loginCurrent}>Masuk</a></li>
      <li><a href="./register.html" class="btn btn-primary btn-sm"${registerCurrent}>Daftar Akun</a></li>
    `;

  navSlot.innerHTML = `
    <div class="container nav-inner">
      <a href="./index.html" class="brand" aria-label="FlipPlay Beranda">
        <span class="brand-mark" aria-hidden="true"></span>
        <span class="brand-text">FlipPlay</span>
      </a>

      <button type="button" id="nav-toggle" class="nav-toggle" aria-expanded="false" aria-controls="nav-menu">
        Menu
      </button>

      <ul id="nav-menu" class="nav-menu">
        <li><a href="./index.html" class="nav-link"${catalogCurrent}>Katalog</a></li>
        ${ratingsLink}
        ${studioLink}
        ${authArea}
      </ul>
    </div>
  `;

  const toggleBtn = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  toggleBtn?.addEventListener('click', () => {
    const isOpen = menu.classList.toggle('is-open');
    toggleBtn.setAttribute('aria-expanded', String(isOpen));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menu?.classList.contains('is-open')) {
      menu.classList.remove('is-open');
      toggleBtn?.setAttribute('aria-expanded', 'false');
    }
  });

  const logoutBtn = document.getElementById('logout-btn');
  logoutBtn?.addEventListener('click', async () => {
    logoutBtn.disabled = true;
    logoutBtn.textContent = 'Keluar...';
    await logout();
  });
}
