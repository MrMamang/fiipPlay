import { PLACEHOLDER_COVER } from './config.js';
import { apiFetch } from './api.js';
import { getSession, initNavbar, consumeFlash } from './auth.js';
import {
  RATING_LABELS,
  escapeHTML,
  formatMediaType,
  formatMediaMeta,
  formatRatingLabel,
  formatScore,
  showBanner,
  clearBanner,
  showToast,
  setButtonLoading,
  attachImageFallbacks,
  renderPagination,
} from './ui.js';

initNavbar('catalog');

const session = getSession();
const bannerEl = document.getElementById('catalog-banner');
const searchInput = document.getElementById('search-input');
const availableOnly = document.getElementById('available-only');
const viewTabs = document.getElementById('view-tabs');
const statusEl = document.getElementById('catalog-status');
const spotlightEl = document.getElementById('featured-spotlight');
const gridEl = document.getElementById('media-grid');
const paginationEl = document.getElementById('pagination');
const detailDialog = document.getElementById('detail-dialog');
const detailContent = document.getElementById('detail-content');

const state = {
  view: 'all',
  page: 1,
  search: '',
  available: false,
  collectionIds: new Set(),
  ratingsByMediaId: new Map(),
};

const flash = consumeFlash();
if (flash) showBanner(bannerEl, flash.type, flash.message);

if (session.isAuthenticated) {
  viewTabs.hidden = false;
}

function renderSkeleton() {
  gridEl.setAttribute('aria-busy', 'true');
  statusEl.textContent = 'Memuat daftar media...';
  paginationEl.innerHTML = '';
  gridEl.innerHTML = Array.from({ length: 4 }, () => `
    <div class="media-card" aria-hidden="true">
      <div class="poster-frame skeleton-box"></div>
      <div class="card-body">
        <div class="skeleton-box skeleton-line"></div>
        <div class="skeleton-box skeleton-line short"></div>
      </div>
    </div>
  `).join('');
}

function renderSpotlight(items) {
  const showSpotlight = state.view === 'all' && state.page === 1 && !state.search && items.length > 0;
  if (!showSpotlight || !spotlightEl) {
    if (spotlightEl) {
      spotlightEl.hidden = true;
      spotlightEl.innerHTML = '';
    }
    return;
  }

  const availableItems = items.filter((item) => item.is_available);
  const pool = availableItems.length ? availableItems : items;
  const featured = pool.reduce((best, item) => {
    const bestScore = best.score == null ? -1 : Number(best.score);
    const itemScore = item.score == null ? -1 : Number(item.score);
    return itemScore > bestScore ? item : best;
  }, pool[0]);

  const title = escapeHTML(featured.title);
  const cover = escapeHTML(featured.file_url || PLACEHOLDER_COVER);
  const meta = escapeHTML(formatMediaMeta(featured));
  const score = escapeHTML(formatScore(featured.score));
  const genres = (featured.genres || [])
    .slice(0, 3)
    .map((g) => `<span class="spotlight-genre">${escapeHTML(g)}</span>`)
    .join('');

  spotlightEl.innerHTML = `
    <div class="spotlight-poster-wrap">
      <img
        src="${cover}"
        alt="Cover ${title}"
        width="140"
        height="210"
        class="spotlight-poster"
        data-fallback="${PLACEHOLDER_COVER}"
      >
    </div>
    <div class="spotlight-body">
      <p class="spotlight-eyebrow">Pilihan Unggulan</p>
      <h2 class="spotlight-title">${title}</h2>
      <p class="spotlight-meta">
        <span>${meta}</span>
        <span class="spotlight-score">${score}</span>
      </p>
      <div class="spotlight-genres">${genres}</div>
      <div class="spotlight-actions">
        <button type="button" class="btn btn-on-dark btn-sm" data-detail-id="${featured.id}">
          Lihat Detail
        </button>
      </div>
    </div>
  `;
  spotlightEl.hidden = false;
  attachImageFallbacks(spotlightEl);
}

function cardTemplate(item, index) {
  const title = escapeHTML(item.title);
  const typeLabel = escapeHTML(formatMediaType(item.type));
  const cover = escapeHTML(item.file_url || PLACEHOLDER_COVER);
  const meta = escapeHTML(formatMediaMeta(item));
  const score = escapeHTML(formatScore(item.score));
  const genres = (item.genres || [])
    .slice(0, 3)
    .map((g) => `<span class="genre-chip">${escapeHTML(g)}</span>`)
    .join('');
  const statusClass = item.is_available ? 'status-available' : 'status-unavailable';
  const statusLabel = item.is_available ? 'Tersedia' : 'Arsip';

  return `
    <article class="media-card is-entering">
      <div class="poster-frame">
        <img
          src="${cover}"
          alt="Cover ${title}"
          width="300"
          height="450"
          loading="${index < 4 ? 'eager' : 'lazy'}"
          class="poster-img"
          data-fallback="${PLACEHOLDER_COVER}"
        >
        <span class="poster-type">${typeLabel}</span>
        <span class="poster-score">${score}</span>
      </div>
      <div class="card-body">
        <h2 class="card-title" title="${title}">${title}</h2>
        <p class="card-meta">${meta}</p>
        <div class="genre-row">
          <span class="status-chip ${statusClass}">${statusLabel}</span>
          ${genres}
        </div>
        <div class="card-footer">
          <button type="button" class="btn btn-secondary btn-sm btn-block" data-detail-id="${item.id}">
            Lihat Detail
          </button>
        </div>
      </div>
    </article>
  `;
}

function renderEmpty(isCollectionView) {
  const heading = isCollectionView ? 'Koleksi Anda masih kosong' : 'Tidak ada media yang cocok';
  const description = isCollectionView
    ? 'Buka detail media di katalog untuk menyimpannya ke koleksi akun Anda.'
    : 'Coba kata kunci lain atau nonaktifkan filter yang sedang aktif.';
  const actionLabel = isCollectionView ? 'Lihat Semua Katalog' : 'Reset Filter';

  gridEl.innerHTML = `
    <div class="state-panel">
      <h2 class="state-title">${heading}</h2>
      <p class="state-text">${description}</p>
      <button type="button" id="empty-action-btn" class="btn btn-secondary">${actionLabel}</button>
    </div>
  `;

  document.getElementById('empty-action-btn')?.addEventListener('click', () => {
    if (isCollectionView) {
      state.view = 'all';
      updateTabUI();
    } else {
      state.search = '';
      state.available = false;
      searchInput.value = '';
      availableOnly.checked = false;
    }
    state.page = 1;
    loadCatalog();
  });
}

function renderError(message) {
  statusEl.textContent = '';
  paginationEl.innerHTML = '';
  gridEl.setAttribute('aria-busy', 'false');
  gridEl.innerHTML = `
    <div class="state-panel" role="alert">
      <h2 class="state-title">Data katalog gagal dimuat</h2>
      <p class="state-text">${escapeHTML(message)}</p>
      <button type="button" id="retry-btn" class="btn btn-primary">Coba Lagi</button>
    </div>
  `;
  document.getElementById('retry-btn')?.addEventListener('click', loadCatalog);
}

function updateTabUI() {
  viewTabs.querySelectorAll('[data-view]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.view === state.view));
  });
}

async function syncUserCollection() {
  if (!session.isAuthenticated || !session.id) return [];
  const res = await apiFetch(`/users/${session.id}`);
  const items = res.data?.collection || [];
  state.collectionIds = new Set(items.map((item) => item.id));
  return items;
}

async function syncUserRatings() {
  if (!session.isAuthenticated) return [];
  const res = await apiFetch('/ratings?page=1');
  const items = res.data || [];
  const map = new Map();
  items.forEach((entry) => map.set(Number(entry.media_id), entry));
  state.ratingsByMediaId = map;
  return items;
}

function buildRatingSection(item) {
  if (!session.isAuthenticated) {
    return `
      <div class="rating-box">
        <p class="rating-hint">Masuk ke akun Anda untuk memberikan rating pribadi (1 sampai 5).</p>
      </div>
    `;
  }

  const existing = state.ratingsByMediaId.get(Number(item.id));
  const selectedVal = existing ? Number(existing.rating) : 0;
  const statusPill = existing
    ? `<span class="rating-pill">${escapeHTML(existing.rating)} / 5 · ${escapeHTML(existing.rating_label || formatRatingLabel(existing.rating))}</span>`
    : `<span class="rating-hint">Belum diberi rating</span>`;

  const options = Object.entries(RATING_LABELS)
    .map(([value, label]) => {
      const checked = Number(value) === selectedVal ? ' checked' : '';
      return `
        <label class="rating-choice">
          <input type="radio" name="rating" value="${value}"${checked}>
          <span class="rating-choice-num">${value}</span>
          <span class="rating-choice-label">${escapeHTML(label)}</span>
        </label>
      `;
    })
    .join('');

  const deleteBtn = existing
    ? `<button type="button" id="rating-delete-btn" class="btn btn-danger btn-sm">Hapus Rating</button>`
    : '';

  return `
    <div class="rating-box">
      <div class="rating-header">
        <h3 class="rating-title">Rating Saya</h3>
        ${statusPill}
      </div>
      <form id="detail-rating-form" class="rating-form" novalidate>
        <fieldset class="rating-fieldset">
          <legend class="sr-only">Pilih nilai rating dari 1 sampai 5</legend>
          <div class="rating-scale">
            ${options}
          </div>
        </fieldset>
        <p id="error-rating" class="field-error" role="alert"></p>
        <div class="form-actions">
          <button type="submit" id="rating-submit-btn" class="btn btn-primary btn-sm">
            ${existing ? 'Perbarui Rating' : 'Simpan Rating'}
          </button>
          ${deleteBtn}
        </div>
      </form>
    </div>
  `;
}

async function loadCatalog() {
  clearBanner(bannerEl);
  renderSkeleton();

  try {
    if (state.view === 'collection') {
      renderSpotlight([]);
      const items = await syncUserCollection();
      gridEl.setAttribute('aria-busy', 'false');
      const filtered = items.filter((item) => {
        const matchesQuery = !state.search || item.title.toLowerCase().includes(state.search.toLowerCase());
        const matchesAvail = !state.available || item.is_available;
        return matchesQuery && matchesAvail;
      });
      statusEl.textContent = `${filtered.length} media di koleksi Anda`;
      paginationEl.innerHTML = '';
      if (!filtered.length) {
        renderEmpty(true);
        return;
      }
      gridEl.innerHTML = filtered.map(cardTemplate).join('');
      attachImageFallbacks(gridEl);
      return;
    }

    const params = new URLSearchParams({ page: String(state.page) });
    if (state.search) params.set('search', state.search);
    if (state.available) params.set('available', 'true');

    const result = await apiFetch(`/media?${params.toString()}`, { skipAuthRedirect: true });
    const items = result.data || [];
    const total = result.meta?.total ?? items.length;

    gridEl.setAttribute('aria-busy', 'false');
    statusEl.textContent = total ? `Menampilkan ${items.length} dari ${total} media` : '0 media ditemukan';
    renderSpotlight(items);

    if (!items.length) {
      renderEmpty(false);
      paginationEl.innerHTML = '';
      return;
    }

    gridEl.innerHTML = items.map(cardTemplate).join('');
    attachImageFallbacks(gridEl);
    renderPagination(paginationEl, result.meta, (page) => {
      state.page = page;
      loadCatalog();
    });
  } catch (err) {
    renderSpotlight([]);
    renderError(err.message);
  }
}

async function openDetail(mediaId) {
  detailContent.innerHTML = `
    <div class="dialog-header">
      <h2 id="detail-title" class="dialog-title">Memuat detail...</h2>
      <button type="button" class="btn btn-ghost btn-sm" data-close-dialog aria-label="Tutup detail">Tutup</button>
    </div>
    <p class="status-line">Mengambil data media dari server...</p>
  `;
  if (!detailDialog.open) detailDialog.showModal();

  try {
    const [mediaRes] = await Promise.all([
      apiFetch(`/media/${mediaId}`, { skipAuthRedirect: true }),
      session.isAuthenticated ? syncUserCollection().catch(() => null) : Promise.resolve(null),
      session.isAuthenticated ? syncUserRatings().catch(() => null) : Promise.resolve(null),
    ]);

    const item = mediaRes.data;
    const title = escapeHTML(item.title);
    const cover = escapeHTML(item.file_url || PLACEHOLDER_COVER);
    const isSaved = state.collectionIds.has(item.id);
    const creatorName = item.creator?.name ? escapeHTML(item.creator.name) : 'Tidak tercatat';
    const collectors = (item.users || []).map((u) => escapeHTML(u.name)).join(', ') || 'Belum ada kolektor';
    const genres = (item.genres || []).map((g) => escapeHTML(g)).join(', ') || '-';
    const extraRow = item.type === 'anime'
      ? `<dt>Episode</dt><dd>${escapeHTML(item.episodes ?? '-')}</dd><dt>Status</dt><dd>${escapeHTML(item.status ?? '-')}</dd>`
      : `<dt>Durasi</dt><dd>${item.duration_minutes ? `${escapeHTML(item.duration_minutes)} menit` : '-'}</dd>`;
    const fileLink = item.file_url
      ? `<p class="cover-link-wrap"><a href="${escapeHTML(item.file_url)}" target="_blank" rel="noopener noreferrer" class="inline-link">Buka gambar cover asli</a></p>`
      : '';

    const collectionAction = session.isAuthenticated
      ? `<button type="button" id="collection-toggle-btn" class="btn ${isSaved ? 'btn-danger' : 'btn-primary'}">${isSaved ? 'Hapus dari Koleksi' : 'Simpan ke Koleksi'}</button>`
      : `<a href="./login.html" class="btn btn-primary">Masuk untuk Menyimpan Koleksi</a>`;

    detailContent.innerHTML = `
      <div class="dialog-header">
        <h2 id="detail-title" class="dialog-title">${title}</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-dialog aria-label="Tutup detail">Tutup</button>
      </div>
      <div id="detail-banner"></div>
      <div class="dialog-grid">
        <div>
          <img src="${cover}" alt="Cover ${title}" width="300" height="450" class="dialog-poster" data-fallback="${PLACEHOLDER_COVER}">
          ${fileLink}
        </div>
        <div>
          <dl class="meta-list">
            <dt>Jenis</dt><dd>${escapeHTML(formatMediaType(item.type))}</dd>
            <dt>Tahun</dt><dd>${escapeHTML(item.year)}</dd>
            <dt>Skor</dt><dd>${escapeHTML(formatScore(item.score))}</dd>
            <dt>Genre</dt><dd>${genres}</dd>
            ${extraRow}
            <dt>Ketersediaan</dt><dd>${item.is_available ? 'Tersedia' : 'Arsip'}</dd>
            <dt>Kreator</dt><dd>${creatorName}</dd>
            <dt>Dikoleksi oleh</dt><dd>${collectors}</dd>
          </dl>
          <div class="form-actions">
            ${collectionAction}
          </div>
          ${buildRatingSection(item)}
        </div>
      </div>
    `;

    attachImageFallbacks(detailContent);

    const toggleBtn = document.getElementById('collection-toggle-btn');
    toggleBtn?.addEventListener('click', () => toggleCollection(item.id, isSaved, toggleBtn));

    const ratingForm = document.getElementById('detail-rating-form');
    ratingForm?.addEventListener('submit', (event) => {
      event.preventDefault();
      submitRating(item.id, ratingForm);
    });

    const deleteRatingBtn = document.getElementById('rating-delete-btn');
    deleteRatingBtn?.addEventListener('click', () => deleteRating(item.id, deleteRatingBtn));
  } catch (err) {
    detailContent.innerHTML = `
      <div class="dialog-header">
        <h2 id="detail-title" class="dialog-title">Detail tidak dapat dimuat</h2>
        <button type="button" class="btn btn-ghost btn-sm" data-close-dialog aria-label="Tutup detail">Tutup</button>
      </div>
      <div class="banner banner-error" role="alert"><strong>Gagal:</strong> ${escapeHTML(err.message)}</div>
    `;
  }
}

async function submitRating(mediaId, form) {
  const detailBanner = document.getElementById('detail-banner');
  const errorEl = document.getElementById('error-rating');
  const submitBtn = document.getElementById('rating-submit-btn');
  const checked = form.querySelector('input[name="rating"]:checked');

  clearBanner(detailBanner);
  if (errorEl) errorEl.textContent = '';

  if (!checked) {
    if (errorEl) errorEl.textContent = 'Pilih salah satu nilai rating (1 sampai 5).';
    return;
  }

  const value = Number(checked.value);
  const existing = state.ratingsByMediaId.get(Number(mediaId));
  setButtonLoading(submitBtn, true, 'Menyimpan...');

  try {
    if (existing) {
      await apiFetch(`/ratings/${existing.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ rating: value }),
      });
      showToast('success', 'Rating berhasil diperbarui.');
    } else {
      await apiFetch('/ratings', {
        method: 'POST',
        body: JSON.stringify({ media_id: Number(mediaId), rating: value }),
      });
      showToast('success', 'Rating berhasil disimpan.');
    }
    await openDetail(mediaId);
  } catch (err) {
    if (err.status === 401) return;
    if (err.status === 422 && err.body?.errors?.rating) {
      if (errorEl) errorEl.textContent = err.body.errors.rating[0];
    } else {
      showBanner(detailBanner, err.status === 409 ? 'warning' : 'error', err.message);
    }
    setButtonLoading(submitBtn, false);
  }
}

async function deleteRating(mediaId, button) {
  const detailBanner = document.getElementById('detail-banner');
  const existing = state.ratingsByMediaId.get(Number(mediaId));
  if (!existing) return;

  setButtonLoading(button, true, 'Menghapus...');
  try {
    await apiFetch(`/ratings/${existing.id}`, { method: 'DELETE' });
    state.ratingsByMediaId.delete(Number(mediaId));
    showToast('success', 'Rating berhasil dihapus.');
    await openDetail(mediaId);
  } catch (err) {
    if (err.status === 401) return;
    showBanner(detailBanner, 'error', err.message);
    setButtonLoading(button, false);
  }
}

async function toggleCollection(mediaId, isSaved, button) {
  const detailBanner = document.getElementById('detail-banner');
  setButtonLoading(button, true, isSaved ? 'Menghapus...' : 'Menyimpan...');
  try {
    if (isSaved) {
      await apiFetch(`/users/${session.id}/collection/${mediaId}`, { method: 'DELETE' });
      state.collectionIds.delete(mediaId);
      showToast('success', 'Media berhasil dihapus dari koleksi.');
    } else {
      await apiFetch(`/users/${session.id}/collection`, {
        method: 'POST',
        body: JSON.stringify({ media_id: mediaId }),
      });
      state.collectionIds.add(mediaId);
      showToast('success', 'Media berhasil disimpan ke koleksi.');
    }
    await openDetail(mediaId);
    if (state.view === 'collection') {
      loadCatalog();
    }
  } catch (err) {
    if (err.status === 401) return;
    showBanner(detailBanner, err.status === 409 ? 'warning' : 'error', err.message);
    setButtonLoading(button, false);
  }
}

let searchTimer = null;
searchInput.addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = e.target.value.trim();
    state.page = 1;
    loadCatalog();
  }, 250);
});

availableOnly.addEventListener('change', (e) => {
  state.available = e.target.checked;
  state.page = 1;
  loadCatalog();
});

viewTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-view]');
  if (!btn) return;
  state.view = btn.dataset.view;
  state.page = 1;
  updateTabUI();
  loadCatalog();
});

gridEl.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-detail-id]');
  if (btn) openDetail(Number(btn.dataset.detailId));
});

spotlightEl?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-detail-id]');
  if (btn) openDetail(Number(btn.dataset.detailId));
});

detailDialog.addEventListener('click', (e) => {
  if (e.target === detailDialog || e.target.closest('[data-close-dialog]')) {
    detailDialog.close();
  }
});

loadCatalog();
