import type { CardCondition, CardFinish, CardLanguage, CardPriceQuote } from './models';
export interface CardPriceRequest {
 cardId:string;variantId?:string;setId?:string;collectorNumber?:string;name?:string;language?:CardLanguage;finish?:CardFinish;printingReference?:string;condition?:CardCondition;
 providerMapping?:{sourceId:string;providerId:string;cardId:string;variantId:string;verifiedAt:string|null};
}
export interface CardPriceProvider {getPrice(request:CardPriceRequest):Promise<CardPriceQuote|null>}
export interface PriceMatchCandidate {
 cardId:string;variantId:string;setId:string;collectorNumber:string;name:string;language:CardLanguage;finish:CardFinish;printingReference:string;condition:CardCondition;
 sourceId:string;providerReference:string;
}
export type PriceMatchResult = {status:'matched';candidate:PriceMatchCandidate;confidence:'verified_exact'}|{status:'ambiguous';candidates:readonly PriceMatchCandidate[];missingFields:readonly string[]}|{status:'not_found';candidates:readonly []};
