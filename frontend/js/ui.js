export function escapeHTML(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, (ch) => map[ch]);
}

export function formatMediaType(type) {
  return type === 'movie' ? 'Film' : 'Anime';
}

export function formatMediaMeta(item) {
  const parts = [formatMediaType(item.type)];
  if (item.type === 'anime' && item.episodes) {
    parts.push(`${item.episodes} ep`);
  } else if (item.type === 'movie' && item.duration_minutes) {
    parts.push(`${item.duration_minutes} mnt`);
  }
  if (item.year) {
    parts.push(String(item.year));
  }
  return parts.join(' · ');
}

export const RATING_LABELS = {
  1: 'Sangat Buruk',
  2: 'Buruk',
  3: 'Cukup',
  4: 'Baik',
  5: 'Sangat Baik',
};

export function formatRatingLabel(value) {
  return RATING_LABELS[Number(value)] || '-';
}

export function formatScore(score) {
  return score == null ? 'Belum dinilai' : `${Number(score).toFixed(1)} / 10`;
}

export function showBanner(container, type, message) {
  if (!container) return;
  const labels = {
    error: 'Gagal:',
    warning: 'Perhatian:',
    success: 'Berhasil:',
    info: 'Info:',
  };
  const role = type === 'error' ? 'alert' : 'status';
  container.innerHTML = `
    <div class="banner banner-${escapeHTML(type)}" role="${role}">
      <strong class="banner-label">${labels[type] || 'Info:'}</strong>
      <span>${escapeHTML(message)}</span>
    </div>
  `;
}

export function clearBanner(container) {
  if (container) container.innerHTML = '';
}

export function showFieldErrors(form, errors = {}) {
  Object.entries(errors).forEach(([field, messages]) => {
    const baseField = field.split('.')[0];
    const errorEl = form.querySelector(`#error-${baseField}`);
    const inputEl = form.querySelector(`[name="${baseField}"]`);
    if (errorEl) {
      errorEl.textContent = Array.isArray(messages) ? messages[0] : String(messages);
    }
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
    }
  });
}

export function clearFieldErrors(form) {
  form.querySelectorAll('.field-error').forEach((el) => {
    el.textContent = '';
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
  });
}

export function setButtonLoading(button, isLoading, loadingText) {
  if (!button) return;
  if (isLoading) {
    button.dataset.originalText = button.textContent;
    button.disabled = true;
    button.textContent = loadingText;
  } else {
    button.disabled = false;
    button.textContent = button.dataset.originalText || button.textContent;
  }
}

let toastTimer = null;

export function showToast(type, message) {
  let root = document.getElementById('toast-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'toast-root';
    root.className = 'toast-root';
    root.setAttribute('aria-live', 'polite');
    document.body.appendChild(root);
  }
  const labels = { success: 'Berhasil', error: 'Gagal', warning: 'Perhatian', info: 'Info' };
  root.innerHTML = `
    <div class="toast toast-${escapeHTML(type)}" role="${type === 'error' ? 'alert' : 'status'}">
      <strong>${labels[type] || 'Info'}:</strong> ${escapeHTML(message)}
    </div>
  `;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    root.innerHTML = '';
  }, 4000);
}

export function attachImageFallbacks(root) {
  root.querySelectorAll('img[data-fallback]').forEach((img) => {
    img.addEventListener('error', () => {
      if (img.src !== new URL(img.dataset.fallback, window.location.href).href) {
        img.src = img.dataset.fallback;
      }
    }, { once: true });
  });
}

export function renderPagination(container, meta, onPageChange) {
  container.innerHTML = '';
  if (!meta || meta.last_page <= 1) return;

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'btn btn-secondary btn-sm';
  prevBtn.textContent = 'Sebelumnya';
  prevBtn.disabled = meta.current_page <= 1;
  prevBtn.addEventListener('click', () => onPageChange(meta.current_page - 1));

  const info = document.createElement('span');
  info.className = 'pagination-info';
  info.textContent = `Halaman ${meta.current_page} dari ${meta.last_page}`;

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'btn btn-secondary btn-sm';
  nextBtn.textContent = 'Berikutnya';
  nextBtn.disabled = meta.current_page >= meta.last_page;
  nextBtn.addEventListener('click', () => onPageChange(meta.current_page + 1));

  container.append(prevBtn, info, nextBtn);
}
