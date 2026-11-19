import type { CatalogCard } from '../official/types';
export type CardSearchSort = 'relevance' | 'name_asc' | 'name_desc' | 'number_asc' | 'number_desc' | 'set';
export interface CardSearchQuery {
  text?: string; setId?: string; setName?: string; series?: string;
  language?: string; rarity?: string; cardType?: string;
  number?: string; total?: string;
  canonicalCardId?: string; variantId?: string; printing?: string;
  sort?: CardSearchSort; limit?: number; offset?: number;
}
export interface CardSearchResult {
  cards: CatalogCard[]; total: number; hasMore: boolean; offset: number; limit: number;
}
export interface CardSearchService {
  search(query: CardSearchQuery, signal?: AbortSignal): Promise<CardSearchResult>;
}
export interface CardCatalogRepository extends CardSearchService {
  getById(id: string): Promise<CatalogCard | null>;
  getBySet(setId: string): Promise<CatalogCard[]>;
}
export interface CardSearchFacets {
  sets: { name: string; id?: string }[]; languages: string[];
  rarities: string[]; cardTypes: string[]; series: string[];
}
