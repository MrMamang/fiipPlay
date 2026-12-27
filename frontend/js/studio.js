import { PLACEHOLDER_COVER } from './config.js';
import { apiFetch } from './api.js';
import { initNavbar, requireCreatorAccess } from './auth.js';
import {
  escapeHTML,
  formatMediaMeta,
  showBanner,
  clearBanner,
  showFieldErrors,
  clearFieldErrors,
  setButtonLoading,
  showToast,
  attachImageFallbacks,
  renderPagination,
} from './ui.js';

if (requireCreatorAccess()) {
  initStudio();
}

function initStudio() {
  initNavbar('studio');

  const bannerEl = document.getElementById('studio-banner');
  const form = document.getElementById('studio-form');
  const formHeading = document.getElementById('form-heading');
  const formSubtitle = document.getElementById('form-subtitle');
  const submitBtn = document.getElementById('studio-submit');
  const cancelEditBtn = document.getElementById('cancel-edit-btn');
  const typeSelect = document.getElementById('type');
  const episodesGroup = document.getElementById('episodes-group');
  const statusGroup = document.getElementById('status-group');
  const durationGroup = document.getElementById('duration-group');
  const fileInput = document.getElementById('file_path');
  const fileNameEl = document.getElementById('file-name');
  const coverPreview = document.getElementById('cover-preview');
  const countBadge = document.getElementById('studio-count-badge');
  const statusEl = document.getElementById('studio-status');
  const listEl = document.getElementById('studio-list');
  const paginationEl = document.getElementById('studio-pagination');
  const confirmDialog = document.getElementById('confirm-dialog');
  const confirmMessage = document.getElementById('confirm-message');
  const confirmOkBtn = document.getElementById('confirm-ok-btn');

  let editingId = null;
  let currentPage = 1;
  let previewObjectUrl = null;
  let itemsById = new Map();
  let pendingDeleteId = null;
  let pendingDeleteTrigger = null;
  let isDeleting = false;

  function updateFileName(text) {
    if (fileNameEl) {
      fileNameEl.textContent = text || 'Belum ada file dipilih';
    }
  }

  function syncTypeFields() {
    const isMovie = typeSelect.value === 'movie';
    durationGroup.hidden = !isMovie;
    episodesGroup.hidden = isMovie;
    statusGroup.hidden = isMovie;
  }

  function resetCoverPreview(src = null) {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    if (src) {
      coverPreview.src = src;
      coverPreview.hidden = false;
    } else {
      coverPreview.hidden = true;
      coverPreview.removeAttribute('src');
    }
  }

  function resetFormMode() {
    editingId = null;
    form.reset();
    form.is_available.checked = true;
    clearFieldErrors(form);
    resetCoverPreview(null);
    updateFileName('');
    syncTypeFields();
    formHeading.textContent = 'Tambah Konten Baru';
    formSubtitle.textContent = 'Lengkapi detail media dan unggah cover opsional (JPG, PNG, atau WebP, maks 2 MB).';
    submitBtn.textContent = 'Tambah Konten';
    delete submitBtn.dataset.originalText;
    cancelEditBtn.hidden = true;
  }

  function startEdit(item) {
    editingId = item.id;
    clearBanner(bannerEl);
    clearFieldErrors(form);
    form.title.value = item.title || '';
    form.type.value = item.type || 'anime';
    form.year.value = item.year ?? '';
    form.genres.value = Array.isArray(item.genres) ? item.genres.join(', ') : '';
    form.score.value = item.score ?? '';
    form.episodes.value = item.episodes ?? '';
    form.status.value = item.status ?? '';
    form.duration_minutes.value = item.duration_minutes ?? '';
    form.is_available.checked = Boolean(item.is_available);
    fileInput.value = '';
    updateFileName(item.file_url ? 'Cover tersimpan saat ini' : '');
    syncTypeFields();
    resetCoverPreview(item.file_url || null);
    formHeading.textContent = `Edit: ${item.title}`;
    formSubtitle.textContent = 'Biarkan gambar cover kosong jika ingin mempertahankan cover yang sudah tersimpan.';
    submitBtn.textContent = 'Simpan Perubahan';
    delete submitBtn.dataset.originalText;
    cancelEditBtn.hidden = false;
    form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function itemTemplate(item) {
    const title = escapeHTML(item.title);
    const cover = escapeHTML(item.file_url || PLACEHOLDER_COVER);
    const meta = escapeHTML(formatMediaMeta(item));
    const statusClass = item.is_available ? 'status-available' : 'status-unavailable';
    const statusLabel = item.is_available ? 'Tersedia' : 'Arsip';
    const fileLink = item.file_url
      ? `<a href="${escapeHTML(item.file_url)}" target="_blank" rel="noopener noreferrer" class="inline-link">Buka cover</a>`
      : '';

    return `
      <article class="studio-item">
        <img src="${cover}" alt="Cover ${title}" width="72" height="108" class="studio-thumb" data-fallback="${PLACEHOLDER_COVER}">
        <div class="studio-item-info">
          <h3 class="studio-item-title">${title}</h3>
          <p class="studio-item-meta">${meta}</p>
          <div class="studio-item-links">
            <span class="status-chip ${statusClass}">${statusLabel}</span>
            ${fileLink}
          </div>
        </div>
        <div class="studio-item-actions">
          <button type="button" class="btn btn-secondary btn-sm" data-edit-id="${item.id}">Edit</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete-id="${item.id}">Hapus</button>
        </div>
      </article>
    `;
  }

  async function loadStudioMedia() {
    listEl.setAttribute('aria-busy', 'true');
    statusEl.textContent = 'Memuat konten milik Anda...';
    paginationEl.innerHTML = '';

    try {
      const result = await apiFetch(`/creator/media?page=${currentPage}`);
      const items = result.data || [];
      const total = result.meta?.total ?? items.length;
      itemsById = new Map(items.map((item) => [item.id, item]));
      listEl.setAttribute('aria-busy', 'false');
      statusEl.textContent = `${total} konten ditemukan`;
      if (countBadge) {
        countBadge.textContent = `${total} konten terdaftar`;
        countBadge.hidden = false;
      }

      if (!items.length) {
        listEl.innerHTML = `
          <div class="state-panel">
            <h3 class="state-title">Belum ada konten di studio</h3>
            <p class="state-text">Gunakan formulir di samping untuk menambahkan anime atau film pertama Anda.</p>
          </div>
        `;
        return;
      }

      listEl.innerHTML = items.map(itemTemplate).join('');
      attachImageFallbacks(listEl);
      renderPagination(paginationEl, result.meta, (page) => {
        currentPage = page;
        loadStudioMedia();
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
          <h3 class="state-title">Konten gagal dimuat</h3>
          <p class="state-text">${escapeHTML(err.message)}</p>
          <button type="button" id="studio-retry-btn" class="btn btn-primary">Coba Lagi</button>
        </div>
      `;
      document.getElementById('studio-retry-btn')?.addEventListener('click', loadStudioMedia);
      if (err.status === 403) {
        showBanner(bannerEl, 'error', 'Akun ini tidak memiliki akses ke Creator Studio.');
      }
    }
  }

  function buildFormData() {
    const formData = new FormData(form);
    formData.set('is_available', form.is_available.checked ? '1' : '0');

    // Hindari mengirim field file kosong agar file lama tetap dipertahankan saat edit.
    const selectedFile = fileInput.files?.[0];
    if (!selectedFile) {
      formData.delete('file_path');
    }

    // Hapus nilai numerik opsional yang kosong agar validasi nullable Laravel bekerja mulus.
    ['score', 'episodes', 'status', 'duration_minutes'].forEach((key) => {
      const value = formData.get(key);
      if (typeof value === 'string' && value.trim() === '') {
        formData.delete(key);
      }
    });

    if (typeSelect.value === 'movie') {
      formData.delete('episodes');
      formData.delete('status');
    } else {
      formData.delete('duration_minutes');
    }

    if (editingId !== null) {
      formData.append('_method', 'PATCH');
    }

    return formData;
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearBanner(bannerEl);
    clearFieldErrors(form);

    const isEditing = editingId !== null;
    const endpoint = isEditing ? `/creator/media/${editingId}` : '/creator/media';
    const formData = buildFormData();

    setButtonLoading(submitBtn, true, 'Menyimpan...');
    try {
      await apiFetch(endpoint, { method: 'POST', body: formData });
      showToast('success', isEditing ? 'Konten berhasil diperbarui.' : 'Konten baru berhasil ditambahkan.');
      resetFormMode();
      await loadStudioMedia();
    } catch (err) {
      if (err.status === 401) return;
      if (err.status === 422 && err.body?.errors) {
        showFieldErrors(form, err.body.errors);
        showBanner(bannerEl, 'error', 'Data belum valid. Periksa pesan di bawah kolom yang ditandai.');
      } else if (err.status === 403) {
        showBanner(bannerEl, 'error', err.message || 'Anda tidak memiliki izin untuk mengubah konten ini.');
      } else {
        showBanner(bannerEl, 'error', err.message);
      }
    } finally {
      setButtonLoading(submitBtn, false);
    }
  });

  listEl.addEventListener('click', async (event) => {
    const editBtn = event.target.closest('[data-edit-id]');
    if (editBtn) {
      const item = itemsById.get(Number(editBtn.dataset.editId));
      if (item) startEdit(item);
      return;
    }

    const deleteBtn = event.target.closest('[data-delete-id]');
    if (deleteBtn) {
      const id = Number(deleteBtn.dataset.deleteId);
      const item = itemsById.get(id);
      pendingDeleteId = id;
      pendingDeleteTrigger = deleteBtn;
      confirmMessage.textContent = `Hapus konten "${item?.title || id}" secara permanen? Tindakan ini tidak dapat dibatalkan.`;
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
      await apiFetch(`/creator/media/${id}`, { method: 'DELETE' });
      showToast('success', 'Konten berhasil dihapus.');
      confirmDialog.close();
      if (editingId === id) resetFormMode();
      await loadStudioMedia();
    } catch (err) {
      if (err.status === 401) return;
      confirmDialog.close();
      showBanner(bannerEl, 'error', err.message);
    } finally {
      isDeleting = false;
      setButtonLoading(confirmOkBtn, false);
    }
  });

  typeSelect.addEventListener('change', syncTypeFields);
  cancelEditBtn.addEventListener('click', resetFormMode);

  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    if (!file) {
      const existing = editingId ? itemsById.get(editingId)?.file_url : null;
      updateFileName(existing ? 'Cover tersimpan saat ini' : '');
      resetCoverPreview(existing || null);
      return;
    }
    updateFileName(file.name);
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    coverPreview.src = previewObjectUrl;
    coverPreview.hidden = false;
  });

  syncTypeFields();
  loadStudioMedia();
}
