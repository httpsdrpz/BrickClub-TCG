import type { CardFinish } from '../../domain/models';
import type { CardPriceRequest, PriceMatchCandidate, PriceMatchResult } from '../../domain/pricing';
import { collectorParts, languageKey, normalizeSearchText } from '../../features/search/services/local-search';
const finishKey=(finish:CardFinish|undefined)=>typeof finish==='object'?JSON.stringify({other:finish.other}):finish;
const knownLanguage=(value:string|undefined)=>!!value?.trim()&&!['unknown','nao informado'].includes(normalizeSearchText(value));
const sameNumber=(a:string,b:string)=>{const x=collectorParts(a);const y=collectorParts(b);return !!x&&!!y&&x.number===y.number&&x.total===y.total;};
export function matchPriceCandidates(request:CardPriceRequest,records:readonly PriceMatchCandidate[]):PriceMatchResult {
 const map=request.providerMapping;
 const verified=!!map?.verifiedAt&&Number.isFinite(Date.parse(map.verifiedAt))&&map.cardId===request.cardId&&map.variantId===request.variantId;
 const unique=[...new Map(records.map(candidate=>[JSON.stringify([candidate.sourceId,candidate.providerReference,candidate.cardId,candidate.variantId,candidate.setId,candidate.collectorNumber,candidate.name,candidate.condition,candidate.language,candidate.printingReference,finishKey(candidate.finish)]),candidate])).values()];
 const mapped=verified?unique.filter(candidate=>candidate.sourceId===map!.sourceId&&candidate.providerReference===map!.providerId):[];
 if(mapped.length>1)return {status:'ambiguous',candidates:mapped,missingFields:['conflicting_provider_mapping']};
 const candidates=unique.filter(candidate=>
  candidate.cardId===request.cardId&&(!request.variantId||candidate.variantId===request.variantId)
  &&(!verified||(candidate.sourceId===map!.sourceId&&candidate.providerReference===map!.providerId))
  &&(!request.setId||candidate.setId===request.setId)
  &&(!request.collectorNumber||sameNumber(candidate.collectorNumber,request.collectorNumber))
  &&(!request.name||normalizeSearchText(candidate.name)===normalizeSearchText(request.name))
  &&(!knownLanguage(request.language)||languageKey(candidate.language)===languageKey(request.language!))
  &&(!request.finish||request.finish==='unknown'||finishKey(candidate.finish)===finishKey(request.finish))
  &&(!request.printingReference||candidate.printingReference===request.printingReference)
  &&(!request.condition||request.condition==='unknown'||candidate.condition===request.condition));
 if(!candidates.length)return {status:'not_found',candidates:[]};
 const required={variantId:!!request.variantId,setId:!!request.setId,collectorNumber:!!request.collectorNumber,language:knownLanguage(request.language),finish:!!request.finish&&request.finish!=='unknown',printingReference:!!request.printingReference,condition:!!request.condition&&request.condition!=='unknown',verifiedProviderMapping:verified};
 const missingFields=Object.entries(required).filter(([,present])=>!present).map(([field])=>field);
 if(candidates.length!==1||missingFields.length)return {status:'ambiguous',candidates,missingFields};
 return {status:'matched',candidate:candidates[0]!,confidence:'verified_exact'};
}
