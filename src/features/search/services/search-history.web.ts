import { MAX_SEARCH_TEXT, normalizeSearchText } from './local-search';
const key = (scope: string) => `brick.search.history.${encodeURIComponent(scope)}`;
function read(scope: string): string[] {
  const value: unknown = JSON.parse(localStorage.getItem(key(scope)) ?? '[]');
  if (!Array.isArray(value) || value.some(item => typeof item !== 'string' || item.length > MAX_SEARCH_TEXT)) throw new Error('Histórico local inválido.');
  return value.slice(0, 20);
}
export const searchHistory = {
  async read(scope: string) { return read(scope).slice(0, 8); },
  async remember(scope: string, text: string) {
    const term = text.trim(); if (!term || term.length > MAX_SEARCH_TEXT || Array.from(term).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) return;
    localStorage.setItem(key(scope), JSON.stringify([term, ...read(scope).filter(item => normalizeSearchText(item) !== normalizeSearchText(term))].slice(0, 20)));
  },
  async clear(scope: string) { localStorage.removeItem(key(scope)); },
};
