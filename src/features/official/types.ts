export type CardLanguage = string;
export interface CatalogCard {
  id: string;
  /** Production IDs address one printing/language variant; legacy cards may omit these. */
  canonicalCardId?: string;
  variantId?: string;
  printing?: string;
  name: string;
  number: string;
  set: string;
  setId?: string;
  series?: string;
  rarity: string;
  language: CardLanguage;
  image: string;
  description: string;
  category?: string;
  elementType?: string;
}
export interface CardFilters { query: string; set: string; rarity: string; language: string }
export interface CollectionItem { cardId: string; quantity: number }
export interface InterfacePreferences { compact: boolean; notifications: boolean; collectionUpdates: boolean }
export interface DemoSnapshot {
  cards: readonly CatalogCard[];
  collection: readonly CollectionItem[];
  favorites: readonly string[];
  recent: readonly string[];
  preferences: InterfacePreferences;
}
export interface DemoRepository {
  read(): Promise<DemoSnapshot>;
  changeQuantity(cardId: string, delta: 1 | -1): DemoSnapshot;
  toggleFavorite(cardId: string): DemoSnapshot;
  recordView(cardId: string): DemoSnapshot;
  setPreferences(patch: Partial<InterfacePreferences>): DemoSnapshot;
}
