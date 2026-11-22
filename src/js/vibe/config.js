export const API_URL = 'https://api.jikan.moe/v4/anime?limit=24&order_by=members&sort=desc&sfw=true';
export const FALLBACK_URL = 'https://graphql.anilist.co';
export const FALLBACK_QUERY = `{ Page(perPage: 24) { media(type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
  id title { romaji } coverImage { large } averageScore episodes format seasonYear status genres } } }`;
export const REQUEST_TIMEOUT = 8000;
export const PLACEHOLDER = './assets/placeholder.svg';

const hasGenre = (item, names) => (item.genres || []).some(g => names.includes(g.name));

export const AURAS = {
  high: item => hasGenre(item, ['Action', 'Adventure', 'Sports', 'Comedy']),
  melancholy: item => hasGenre(item, ['Drama', 'Romance', 'Suspense', 'Slice of Life']),
  binge: item => (item.episodes ?? 0) >= 24,
  top: item => (item.score ?? 0) >= 8,
};
