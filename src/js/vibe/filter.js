import { AURAS } from './config.js';
import { state } from './state.js';

export function filterItems(items, query, aura) {
  const q = query.trim().toLowerCase();
  return items.filter(item =>
    (item.title || '').toLowerCase().includes(q) && (aura === 'all' || AURAS[aura](item))
  );
}

export function getFilteredItems() {
  return filterItems(state.allItems, state.searchQuery, state.activeAura);
}
