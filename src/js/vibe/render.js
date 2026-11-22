import { PLACEHOLDER } from './config.js';
import { escapeHTML, formatScore, formatMeta, formatGenres } from './utils.js';

const grid = document.getElementById('vibe-grid');
const countEl = document.getElementById('vibe-count');
const searchInput = document.getElementById('vibe-search');
const auraButtons = document.querySelectorAll('#aura-group [data-aura]');

function cardTemplate(item) {
  const title = escapeHTML(item.title);
  const image = escapeHTML(item.images?.jpg?.image_url || PLACEHOLDER);

  return `
    <article class="media-card">
      <div class="media-poster-wrap">
        <img src="${image}" alt="Poster ${title}" loading="lazy" class="media-poster">
        <span class="media-score">★ ${formatScore(item.score)}</span>
      </div>
      <div class="media-body">
        <h3 class="media-title" title="${title}">${title}</h3>
        <p class="media-meta">${formatMeta(item)}</p>
        <div class="genre-list">${formatGenres(item.genres)}</div>
      </div>
    </article>`;
}

export function renderEmpty() {
  return `
    <div class="state-box">
      <p class="state-icon">🔍</p>
      <h3 class="state-title">Belum ada yang cocok</h3>
      <p class="state-text">Coba kata kunci lain atau pilih Aura yang berbeda.</p>
    </div>`;
}

export function renderGrid(items) {
  countEl.textContent = `${items.length} judul ditemukan`;
  grid.innerHTML = items.length ? items.map(cardTemplate).join('') : renderEmpty();
}

export function renderSkeleton() {
  countEl.textContent = 'Memuat daftar anime...';
  grid.innerHTML = Array.from({ length: 8 }, () => `
    <div class="media-card skeleton-card" aria-hidden="true">
      <div class="skeleton media-poster-wrap"></div>
      <div class="media-body">
        <div class="skeleton h-4 w-3/4 mb-3"></div>
        <div class="skeleton h-3 w-1/2"></div>
      </div>
    </div>`).join('');
}

export function renderError(message) {
  countEl.textContent = '';
  grid.innerHTML = `
    <div class="state-box" role="alert">
      <p class="state-icon">⚠️</p>
      <h3 class="state-title">Oops, data gagal dimuat</h3>
      <p class="state-text">${escapeHTML(message)}</p>
      <button type="button" id="retry-btn" class="btn mt-6">Coba Lagi</button>
    </div>`;
}

export function setControlsDisabled(disabled) {
  searchInput.disabled = disabled;
  auraButtons.forEach(btn => { btn.disabled = disabled; });
  grid.setAttribute('aria-busy', disabled);
}
