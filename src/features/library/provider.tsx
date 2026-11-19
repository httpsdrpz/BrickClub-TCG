import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ClubProvider, useClub } from '../club/provider';
import { LOCAL_GUEST_SCOPE, cardCategory, recentCards, rememberCard } from '../club/service';
import type { DemoSnapshot } from '../official/types';
import { LibraryContext } from './context';
export { useLibrary } from './context';

function ConnectedLibrary({ children }: { children: ReactNode }) {
  const club = useClub();
  const [recent, setRecent] = useState<string[]>([]);
  const userId = club.session?.user.id ?? LOCAL_GUEST_SCOPE;
  useEffect(() => {
    let active = true; setRecent([]);
    if (userId) void recentCards(userId).then(rows => { if (active) setRecent(rows.map(row => row.card_id)); }).catch(() => { /* Optional history never blocks the catalog. */ });
    return () => { active = false; };
  }, [userId]);
  const recordView = useCallback((id: string) => {
    if (!userId) return;
    void rememberCard(userId, id).then(() => setRecent(value => [id, ...value.filter(item => item !== id)].slice(0, 10))).catch(() => { /* History is optional. */ });
  }, [userId]);
  const cards = useMemo(() => club.cards.map(card => ({
      id: card.id, name: card.name, number: card.number, set: card.expansion, rarity: card.rarity,
      language: card.language ?? 'Não informado', setId: card.setId, series: card.series, elementType: card.elementType,
      image: card.image, description: club.session ? 'Informações fornecidas pelo catálogo conectado.' : 'Registro demonstrativo local.',
      category: cardCategory(card) === 'Trainers' ? 'Treinador' : cardCategory(card) ?? 'Outras',
    })), [club.cards, !!club.session]);
  const snapshot = useMemo<DemoSnapshot>(() => ({
    cards,
    collection: club.entries, favorites: club.preferences.favorites ?? [], recent,
    preferences: { compact: club.preferences.compact, notifications: club.preferences.notifications ?? false, collectionUpdates: club.preferences.collectionUpdates ?? false },
  }), [cards, club.entries, club.preferences, recent]);
  const toggle = (key: 'favorites' | 'watchlist', id: string) => {
    const current = club.preferences[key] ?? [];
    void club.savePreferences({ ...club.preferences, [key]: current.includes(id) ? current.filter(item => item !== id) : [...current, id] });
  };
  return <LibraryContext.Provider value={{ snapshot, loading: club.loading, busy: club.busy, error: club.error, message: club.message,
    canSaveLocally: !club.loading && club.cards.length > 0, catalogDemonstration: !club.session,
    account: club.session?.user, displayName: club.preferences.name, watchlist: club.preferences.watchlist ?? [],
    reload: () => { void club.sync(); },
    changeQuantity: (id, delta) => { const card = club.cards.find(item => item.id === id); if (card) void club.change(card, delta); },
    toggleFavorite: id => toggle('favorites', id), toggleWatchlist: id => toggle('watchlist', id), recordView,
    setPreferences: patch => { void club.savePreferences({ ...club.preferences, ...patch }); },
    login: club.login, logout: club.logout,
  }}>{children}</LibraryContext.Provider>;
}
export function LibraryProvider({ children }: { children: ReactNode }) {
  return <ClubProvider><ConnectedLibrary>{children}</ConnectedLibrary></ClubProvider>;
}
