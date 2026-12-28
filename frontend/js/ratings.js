import { PLACEHOLDER_COVER } from './config.js';
import { apiFetch } from './api.js';
import { initNavbar, requireAuth } from './auth.js';
import {
  RATING_LABELS,
  escapeHTML,
  formatMediaMeta,
  formatRatingLabel,
  showBanner,
  clearBanner,
  setButtonLoading,
  showToast,
  attachImageFallbacks,
  renderPagination,
} from './ui.js';

if (requireAuth()) {
  initRatingsPage();
}

function initRatingsPage() {
  initNavbar('ratings');

  const bannerEl = document.getElementById('ratings-banner');
  const countBadge = document.getElementById('ratings-count-badge');
  const statusEl = document.getElementById('ratings-status');
  const listEl = document.getElementById('ratings-list');
  const paginationEl = document.getElementById('ratings-pagination');
  const confirmDialog = document.getElementById('confirm-dialog');
  const confirmMessage = document.getElementById('confirm-message');
  const confirmOkBtn = document.getElementById('confirm-ok-btn');

  let currentPage = 1;
  let itemsById = new Map();
  let pendingDeleteId = null;
  let pendingDeleteTrigger = null;
  let isDeleting = false;

  function ratingOptionsMarkup(selectedValue) {
    return Object.entries(RATING_LABELS)
      .map(([value, label]) => {
        const selected = Number(value) === Number(selectedValue) ? ' selected' : '';
        return `<option value="${value}"${selected}>${value} - ${escapeHTML(label)}</option>`;
      })
      .join('');
  }

  function itemTemplate(entry) {
    const media = entry.media || {};
    const title = escapeHTML(media.title || `Media #${entry.media_id}`);
    const cover = escapeHTML(media.file_url || PLACEHOLDER_COVER);
    const meta = escapeHTML(formatMediaMeta(media));
    const label = escapeHTML(entry.rating_label || formatRatingLabel(entry.rating));

    return `
      <article class="rating-item" data-rating-card="${entry.id}">
        <img
          src="${cover}"
          alt="Cover ${title}"
          width="76"
          height="114"
          class="studio-thumb"
          data-fallback="${PLACEHOLDER_COVER}"
        >
        <div class="rating-item-info">
          <h2 class="studio-item-title">${title}</h2>
          <p class="studio-item-meta">${meta}</p>
          <span class="rating-pill">${escapeHTML(entry.rating)} / 5 · ${label}</span>
        </div>
        <div class="rating-item-controls">
          <label for="rating-select-${entry.id}" class="sr-only">Ubah rating untuk ${title}</label>
          <select id="rating-select-${entry.id}" class="field-select rating-select" data-rating-select="${entry.id}">
            ${ratingOptionsMarkup(entry.rating)}
          </select>
          <div class="rating-item-buttons">
            <button type="button" class="btn btn-primary btn-sm" data-save-rating-id="${entry.id}">Simpan</button>
            <button type="button" class="btn btn-danger btn-sm" data-delete-rating-id="${entry.id}">Hapus</button>
          </div>
        </div>
      </article>
    `;
  }

  async function loadRatings() {
    clearBanner(bannerEl);
    listEl.setAttribute('aria-busy', 'true');
    statusEl.textContent = 'Memuat daftar rating pribadi...';
    paginationEl.innerHTML = '';

    try {
      const result = await apiFetch(`/ratings?page=${currentPage}`);
      const items = result.data || [];
      const total = result.meta?.total ?? items.length;
      itemsById = new Map(items.map((item) => [item.id, item]));
      listEl.setAttribute('aria-busy', 'false');
      statusEl.textContent = `${total} rating tersimpan`;

      if (countBadge) {
        countBadge.textContent = `${total} rating tersimpan`;
        countBadge.hidden = false;
      }

      if (!items.length) {
        listEl.innerHTML = `
          <div class="state-panel">
            <h2 class="state-title">Belum ada rating yang diberikan</h2>
            <p class="state-text">Pilih anime atau film dari katalog FlipPlay untuk memberikan penilaian pertama Anda.</p>
            <a href="./index.html" class="btn btn-primary">Jelajahi Katalog</a>
          </div>
        `;
        return;
      }

      listEl.innerHTML = items.map(itemTemplate).join('');
      attachImageFallbacks(listEl);
      renderPagination(paginationEl, result.meta, (page) => {
        currentPage = page;
        loadRatings();
      });
    } catch (err) {
      if (err.status === 401) return;
      listEl.setAttribute('aria-busy', 'false');
      statusEl.textContent = '';
      if (countBadge) {
        countBadge.hidden = true;
        countBadge.textContent = '';
      }
      listEl.innerHTML = `
        <div class="state-panel" role="alert">
          <h2 class="state-title">Daftar rating gagal dimuat</h2>
          <p class="state-text">${escapeHTML(err.message)}</p>
          <button type="button" id="ratings-retry-btn" class="btn btn-primary">Coba Lagi</button>
        </div>
      `;
      document.getElementById('ratings-retry-btn')?.addEventListener('click', loadRatings);
    }
  }

  listEl.addEventListener('click', async (event) => {
    const saveBtn = event.target.closest('[data-save-rating-id]');
    if (saveBtn) {
      const id = Number(saveBtn.dataset.saveRatingId);
      const selectEl = listEl.querySelector(`[data-rating-select="${id}"]`);
      const nextRating = Number(selectEl?.value);
      clearBanner(bannerEl);

      setButtonLoading(saveBtn, true, 'Menyimpan...');
      try {
        await apiFetch(`/ratings/${id}`, {
          method: 'PATCH',
          body: JSON.stringify({ rating: nextRating }),
        });
        showToast('success', 'Rating berhasil diperbarui.');
        await loadRatings();
      } catch (err) {
        if (err.status === 401) return;
        const msg = err.body?.errors?.rating?.[0] || err.message;
        showBanner(bannerEl, err.status === 403 ? 'error' : 'warning', msg);
        setButtonLoading(saveBtn, false);
      }
      return;
    }

    const deleteBtn = event.target.closest('[data-delete-rating-id]');
    if (deleteBtn) {
      const id = Number(deleteBtn.dataset.deleteRatingId);
      const entry = itemsById.get(id);
      const mediaTitle = entry?.media?.title || `Media #${entry?.media_id ?? id}`;
      pendingDeleteId = id;
      pendingDeleteTrigger = deleteBtn;
      confirmMessage.textContent = `Hapus rating Anda (${entry?.rating} / 5) untuk "${mediaTitle}"?`;
      confirmDialog.showModal();
    }
  });

  confirmDialog?.addEventListener('click', (event) => {
    if (isDeleting) return;
    if (event.target === confirmDialog || event.target.closest('[data-cancel-confirm]')) {
      confirmDialog.close();
    }
  });

  confirmDialog?.addEventListener('cancel', (event) => {
    if (isDeleting) event.preventDefault();
  });

  confirmDialog?.addEventListener('close', () => {
    const trigger = pendingDeleteTrigger;
    pendingDeleteId = null;
    pendingDeleteTrigger = null;
    if (trigger && trigger.isConnected) {
      trigger.focus();
    }
  });

  confirmOkBtn?.addEventListener('click', async () => {
    if (pendingDeleteId === null || isDeleting) return;
    const id = pendingDeleteId;
    isDeleting = true;
    setButtonLoading(confirmOkBtn, true, 'Menghapus...');

    try {
      await apiFetch(`/ratings/${id}`, { method: 'DELETE' });
      showToast('success', 'Rating berhasil dihapus.');
      confirmDialog.close();
      await loadRatings();
    } catch (err) {
      if (err.status === 401) return;
      confirmDialog.close();
      showBanner(bannerEl, 'error', err.message);
    } finally {
      isDeleting = false;
      setButtonLoading(confirmOkBtn, false);
    }
  });

  loadRatings();
}
