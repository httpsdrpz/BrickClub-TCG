import { LocalCardCatalogRepository } from '../../features/search/services/local-search';
import { changeLocal, readLocalCollectionSnapshot, setLocalFavorite } from '../../features/club/service';
import type { PokemonCard } from '../../domain/models';
import { createOfflineServices, LocalCollectionRepository } from './repositories';

/** Optional composition root for application services; never imports remote adapters or SDKs. */
export function localServices(scopeId:string,cards:readonly PokemonCard[]) {
  return createOfflineServices(new LocalCardCatalogRepository(cards),new LocalCollectionRepository(scopeId,{
    read:readLocalCollectionSnapshot,changeQuantity:changeLocal,setFavorite:setLocalFavorite,
  }));
}
