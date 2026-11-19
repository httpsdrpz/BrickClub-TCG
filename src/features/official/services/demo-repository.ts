import { searchLocalCards } from '../../search/services/local-search';
import { demoCatalog } from '../mocks/catalog';
import type { CatalogCard, CardFilters, DemoRepository, DemoSnapshot } from '../types';

export const emptyFilters: CardFilters = { query: '', set: '', rarity: '', language: '' };
export function filterCards(cards: readonly CatalogCard[], filters: CardFilters) {
  return searchLocalCards(cards, { text: filters.query, setName: filters.set, rarity: filters.rarity, language: filters.language });
}

/** Per-provider memory repository. Never touches SQLite, storage, auth or network. */
export function createDemoRepository(): DemoRepository {
  let state: DemoSnapshot = { cards: demoCatalog, collection: [], favorites: [], recent: [], preferences: { compact: false, notifications: false, collectionUpdates: false } };
  const valid = (id: string) => { if (!state.cards.some(card => card.id === id)) throw new Error('Carta não encontrada.'); };
  return {
    read: async () => state,
    changeQuantity(cardId, delta) {
      valid(cardId);
      const quantity = Math.max(0, Math.min(999, (state.collection.find(item => item.cardId === cardId)?.quantity ?? 0) + delta));
      state = { ...state, collection: [...state.collection.filter(item => item.cardId !== cardId), ...(quantity ? [{ cardId, quantity }] : [])] };
      return state;
    },
    toggleFavorite(cardId) {
      valid(cardId);
      state = { ...state, favorites: state.favorites.includes(cardId) ? state.favorites.filter(id => id !== cardId) : [...state.favorites, cardId] };
      return state;
    },
    recordView(cardId) {
      valid(cardId);
      state = { ...state, recent: [cardId, ...state.recent.filter(id => id !== cardId)].slice(0, 6) };
      return state;
    },
    setPreferences(patch) { state = { ...state, preferences: { ...state.preferences, ...patch } }; return state; },
  };
}
