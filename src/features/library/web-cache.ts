import type { DemoSnapshot } from '../official/types';
import { validateCards, validateEntries, validatePreferences, validId } from '../club/integrity';
type Pending = {id:string;cardId:string;delta:1|-1};
export function parseWebCache(text: string): {snapshot: DemoSnapshot;watchlist:string[];pending:Pending[]} {
 try {
  const data=JSON.parse(text) as Record<string,unknown>;
  const snapshot=data.snapshot as DemoSnapshot;
  if(!snapshot || !Array.isArray(snapshot.cards))throw new Error();
  const cards=validateCards(snapshot.cards.map(card=>({...card,expansion:card.set})));
  validateEntries(snapshot.collection,cards);validatePreferences({...snapshot.preferences,name:'Web'});
  const known=new Set(cards.map(card=>card.id));
  for(const list of [snapshot.favorites,snapshot.recent,data.watchlist]) {
   if(!Array.isArray(list)||new Set(list).size!==list.length)throw new Error();
   for(const id of list){validId(id);if(!known.has(id))throw new Error();}
  }
  if(!Array.isArray(data.pending))throw new Error();const ids=new Set<string>();
  for(const op of data.pending){validId(op?.id);validId(op?.cardId);if(ids.has(op.id)||!known.has(op.cardId)||(op.delta!==1&&op.delta!==-1))throw new Error();ids.add(op.id);}
  return data as unknown as {snapshot:DemoSnapshot;watchlist:string[];pending:Pending[]};
 } catch {throw new Error('Cache do navegador inválido. Nenhum dado foi apagado.');}
}
