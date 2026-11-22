import { API_URL, FALLBACK_URL, FALLBACK_QUERY, REQUEST_TIMEOUT } from './config.js';

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(REQUEST_TIMEOUT) });
  if (res.status === 429) throw new Error('Server sedang sibuk. Tunggu beberapa detik lalu coba lagi.');
  if (!res.ok) throw new Error(`Server tidak dapat memproses permintaan (kode ${res.status}).`);
  return res.json();
}

const fromAniList = m => ({
  mal_id: m.id,
  title: m.title?.romaji,
  images: { jpg: { image_url: m.coverImage?.large } },
  score: m.averageScore == null ? null : m.averageScore / 10,
  episodes: m.episodes,
  type: m.format?.replace('_', ' '),
  year: m.seasonYear,
  status: m.status,
  genres: (m.genres || []).map(name => ({ name })),
});

export async function fetchAnime() {
  try {
    const body = await fetchJSON(API_URL);
    return Array.isArray(body.data) ? body.data : [];
  } catch {
    const body = await fetchJSON(FALLBACK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ query: FALLBACK_QUERY }),
    });
    return (body.data?.Page?.media || []).map(fromAniList);
  }
}
