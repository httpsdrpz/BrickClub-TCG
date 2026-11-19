import type { CardCatalogRepository } from '../../features/search/types';
import type { CollectionEntry } from '../../domain/models';
import type { CollectionRepository, LocalCollectionStore } from '../../domain/repositories';
import { validId } from '../../features/club/integrity';
export class IntegrationUnavailableError extends Error {
 readonly code='INTEGRATION_DISABLED';
 constructor(){super('Integração remota desativada nesta fase.');}
}
/** No client, environment lookup, HTTP or fallback pretending remote success. */
export class FutureRemoteCardCatalogAdapter implements CardCatalogRepository {
 getById:CardCatalogRepository['getById']=async()=>{throw new IntegrationUnavailableError();};
 getBySet:CardCatalogRepository['getBySet']=async()=>{throw new IntegrationUnavailableError();};
 search:CardCatalogRepository['search']=async()=>{throw new IntegrationUnavailableError();};
}
export function legacyEntryId(scopeId:string,cardId:string){validId(scopeId);validId(cardId);return 'legacy:'+encodeURIComponent(scopeId)+':'+encodeURIComponent(cardId);}
/** Preserves existing quantity/favorite storage; null never fabricates old timestamps/variants. */
export class LocalCollectionRepository implements CollectionRepository {
 constructor(private readonly scopeId:string,private readonly store:LocalCollectionStore){validId(scopeId);}
 async list():Promise<CollectionEntry[]>{const snapshot=await this.store.read(this.scopeId);const ids=new Set<string>();for(const entry of snapshot.entries){validId(entry.cardId);if(ids.has(entry.cardId)||!Number.isInteger(entry.quantity)||entry.quantity<1||entry.quantity>999)throw new Error('Coleção local inválida.');ids.add(entry.cardId);}return snapshot.entries.map(entry=>({id:legacyEntryId(this.scopeId,entry.cardId),identityKind:'legacy_composite',scopeId:this.scopeId,cardId:entry.cardId,variantId:null,quantity:entry.quantity,condition:'unknown',favorite:snapshot.favorites.includes(entry.cardId),createdAt:null,updatedAt:null}));}
 async changeQuantity(cardId:string,delta:1|-1){validId(cardId);await this.store.changeQuantity(this.scopeId,cardId,delta);return this.list();}
 async setFavorite(cardId:string,favorite:boolean){validId(cardId);if(typeof favorite!=='boolean')throw new Error('Favorito inválido.');await this.store.setFavorite(this.scopeId,cardId,favorite);}
}
export function createOfflineServices(catalog:CardCatalogRepository,collection:CollectionRepository){return Object.freeze({catalog,collection});}
