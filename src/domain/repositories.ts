import type { CollectionEntry } from './models';
export type { CardCatalogRepository, CardSearchQuery, CardSearchResult } from '../features/search/types';
export interface CollectionRepository {
 list(): Promise<CollectionEntry[]>;
 changeQuantity(cardId: string, delta: 1 | -1): Promise<CollectionEntry[]>;
 setFavorite(cardId: string, favorite: boolean): Promise<void>;
}
export interface LocalCollectionStore {
 read(scopeId: string): Promise<{entries:readonly {cardId:string;quantity:number}[];favorites:readonly string[]}>;
 changeQuantity(scopeId:string,cardId:string,delta:1|-1):Promise<unknown>;
 setFavorite(scopeId:string,cardId:string,favorite:boolean):Promise<void>;
}
