import { CARD_CONDITIONS } from '../../domain/models';
import type { CardPriceQuote, PriceSource } from '../../domain/models';
import type { CardPriceProvider } from '../../domain/pricing';
import { IntegrationUnavailableError } from './repositories';
export class UnavailablePriceProvider implements CardPriceProvider {getPrice:CardPriceProvider['getPrice']=async()=>{throw new IntegrationUnavailableError();};}
export type Freshness={status:'fresh'|'stale'|'expired'|'unknown';ageSeconds:number|null;lastSuccessfulUpdate:string};
const bounded=(value:number|null)=>value!==null&&Number.isSafeInteger(value)&&value>=0;
export function priceFreshness(quote:CardPriceQuote,source:PriceSource,now:number):Freshness {
 const age=(now-Date.parse(quote.observedAt??quote.fetchedAt))/1000;
 const base={ageSeconds:Number.isFinite(age)?Math.max(0,age):null,lastSuccessfulUpdate:quote.fetchedAt};
 if(!Number.isFinite(age)||age<0||!bounded(source.freshForSeconds)||!bounded(source.retainForSeconds))return {...base,status:'unknown'};
 return {...base,status:age>source.retainForSeconds!?'expired':age>source.freshForSeconds!?'stale':'fresh'};
}
export function validatePriceQuote(quote:CardPriceQuote) {
 if(!CARD_CONDITIONS.includes(quote.condition)||!['asking','completed_sales'].includes(quote.priceKind)||!quote.id||!quote.cardId||!quote.variantId||(quote.condition as string)==='unknown'||quote.matchingConfidence!=='verified_exact'||!/^[A-Z]{3}$/.test(quote.currency)||!quote.providerReference||!Number.isFinite(Date.parse(quote.fetchedAt))||(quote.observedAt!==null&&!Number.isFinite(Date.parse(quote.observedAt))))throw new Error('Cotação inválida.');
 const values=quote.priceKind==='asking'?[quote.minimumAskingMinor,quote.averageAskingMinor,quote.maximumAskingMinor]:[quote.minimumSaleMinor,quote.averageSaleMinor,quote.maximumSaleMinor];
 if(!values.some(value=>value!==undefined)||values.some(value=>value!==undefined&&(!Number.isSafeInteger(value)||value<0))||quote.offerCount!==undefined&&(!Number.isSafeInteger(quote.offerCount)||quote.offerCount<0))throw new Error('Valores de cotação inválidos.');
 const present=values.filter((value):value is number=>value!==undefined);if(present.some((value,index)=>index>0&&value<present[index-1]!))throw new Error('Intervalo de cotação inválido.');
}
export function priceCacheKey(quote:Pick<CardPriceQuote,'cardId'|'variantId'|'condition'|'currency'|'source'|'priceKind'>){return JSON.stringify([quote.cardId,quote.variantId,quote.condition,quote.currency,quote.source.id,quote.priceKind]);}
/** Preparation only: never instantiated by current UI. Policies are looked up again to honor revocation. */
export class MemoryPriceQuoteCache {
 private readonly records=new Map<string,CardPriceQuote>();
 constructor(private readonly sourcePolicy:(id:string)=>PriceSource|undefined){}
 put(quote:CardPriceQuote,now=Date.now()){validatePriceQuote(quote);if(Date.parse(quote.fetchedAt)>now||(quote.observedAt!==null&&Date.parse(quote.observedAt)>Date.parse(quote.fetchedAt)))throw new Error('Timestamp de cotação inválido.');const policy=this.sourcePolicy(quote.source.id);if(policy?.id!==quote.source.id||policy.authorization!=='authorized'||policy.offlineCacheAllowed!==true||policy.publicDisplayAllowed!==true||!bounded(policy.retainForSeconds)||!bounded(policy.freshForSeconds)||policy.freshForSeconds!>policy.retainForSeconds!)throw new Error('Cache não autorizado para esta fonte.');const key=priceCacheKey(quote);const previous=this.records.get(key);if(!previous||Date.parse(quote.fetchedAt)>=Date.parse(previous.fetchedAt))this.records.set(key,{...quote,source:{...quote.source}});}
 get(key:string,now:number){const quote=this.records.get(key);if(!quote)return null;const source=this.sourcePolicy(quote.source.id);if(source?.id!==quote.source.id||source.authorization!=='authorized'||source.offlineCacheAllowed!==true||source.publicDisplayAllowed!==true)return null;const freshness=priceFreshness(quote,source,now);if(freshness.status==='expired'||freshness.status==='unknown')return null;return {quote:{...quote,source:{...source}},freshness};}
 invalidate(key:string){this.records.delete(key);}
}
