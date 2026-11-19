import type { CatalogCard, CollectionItem, CardLanguage as ExistingLanguage } from '../features/official/types';
/** Compatibility alias: no second display-card model or inferred provider ID. */
export type PokemonCard = CatalogCard;
export type CardLanguage = ExistingLanguage;
export type CardRarity = CatalogCard['rarity'];
export const CARD_CONDITIONS = ['mint','near_mint','lightly_played','moderately_played','heavily_played','damaged','unknown'] as const;
export type CardCondition = typeof CARD_CONDITIONS[number];
export type CardFinish = 'normal' | 'holo' | 'reverse_holo' | 'etched' | 'unknown' | { other: string };
export interface ProviderIdentifier { sourceId: string; providerId: string; verifiedAt: string | null }
export interface PokemonSet { id: string; name: string; series?: string; providerIdentifiers: readonly ProviderIdentifier[] }
export interface CardVariant { id: string; cardId: string; language: CardLanguage; finish: CardFinish; printingReference: string | null; providerIdentifiers: readonly ProviderIdentifier[] }
export interface CatalogVersion { id: string; sourceId: string; schemaVersion: number; checksum: string; publishedAt: string | null; installedAt: string | null }
export interface SyncState { status: 'local_only' | 'pending' | 'syncing' | 'synced' | 'conflict' | 'error'; cursor: string | null; lastSuccessfulSyncAt: string | null; schemaVersion: number }
export interface CollectionEntry extends CollectionItem {
 id: string; identityKind: 'legacy_composite' | 'uuid'; scopeId: string; variantId: string | null;
 condition: CardCondition; favorite: boolean; createdAt: string | null; updatedAt: string | null;
}
export interface PriceSource {
 id: string; name: string; authorization: 'unverified' | 'authorized' | 'revoked'; attribution: string;
 publicDisplayAllowed: boolean; offlineCacheAllowed: boolean;
 freshForSeconds: number | null; retainForSeconds: number | null; minimumRefreshSeconds: number | null;
}
interface QuoteIdentity {
 id: string; cardId: string; variantId: string; condition: Exclude<CardCondition,'unknown'>; currency: string;
 source: PriceSource; observedAt: string | null; fetchedAt: string; providerReference: string;
 matchingConfidence: 'verified_exact'; offerCount?: number;
}
export type CardPriceQuote = QuoteIdentity & (
 { priceKind:'asking'; minimumAskingMinor?:number; averageAskingMinor?:number; maximumAskingMinor?:number } |
 { priceKind:'completed_sales'; minimumSaleMinor?:number; averageSaleMinor?:number; maximumSaleMinor?:number }
);
