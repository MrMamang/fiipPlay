export function escapeHTML(value) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value ?? '').replace(/[&<>"']/g, c => map[c]);
}

export function formatScore(score) {
  return escapeHTML(score ?? '–');
}

export function formatMeta(item) {
  const type = escapeHTML(item.type ?? '–');
  const episodes = escapeHTML(item.episodes ?? '–');
  const year = item.year ? ` · ${escapeHTML(item.year)}` : '';
  return `${type} · ${episodes} eps${year}`;
}

export function formatGenres(genres) {
  return (genres || [])
    .slice(0, 2)
    .map(g => `<span class="genre-tag">${escapeHTML(g.name)}</span>`)
    .join('');
}
