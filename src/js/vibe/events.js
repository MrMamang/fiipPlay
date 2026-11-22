import { state } from './state.js';
import { fetchAnime } from './api.js';
import { getFilteredItems } from './filter.js';
import { renderGrid, renderSkeleton, renderError, setControlsDisabled } from './render.js';

const grid = document.getElementById('vibe-grid');
const searchInput = document.getElementById('vibe-search');
const auraGroup = document.getElementById('aura-group');
const auraButtons = auraGroup.querySelectorAll('[data-aura]');

function update() {
  renderGrid(getFilteredItems());
}

export async function loadAnime() {
  setControlsDisabled(true);
  renderSkeleton();
  try {
    state.allItems = await fetchAnime();
    setControlsDisabled(false);
    update();
  } catch (err) {
    renderError(['TypeError', 'TimeoutError'].includes(err.name)
      ? 'Tidak dapat terhubung ke server. Periksa koneksi internet kamu.'
      : err.message);
  }
}

export function init() {
  searchInput.addEventListener('input', e => {
    state.searchQuery = e.target.value;
    update();
  });

  auraGroup.addEventListener('click', e => {
    const btn = e.target.closest('[data-aura]');
    if (!btn) return;
    state.activeAura = btn.dataset.aura;
    auraButtons.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    update();
  });

  grid.addEventListener('click', e => {
    if (e.target.closest('#retry-btn')) {
      loadAnime();
    }
  });

  loadAnime();
}
