import type { CatalogCard } from '../../official/types';
import type { CardCatalogRepository, CardSearchFacets, CardSearchQuery, CardSearchResult, CardSearchSort } from '../types';

export const SEARCH_PAGE_SIZE = 24;
export const MAX_SEARCH_TEXT = 160;
export const searchSorts: readonly { value: CardSearchSort; label: string }[] = [
  { value: 'relevance', label: 'Mais relevantes' }, { value: 'name_asc', label: 'Nome A–Z' },
  { value: 'name_desc', label: 'Nome Z–A' }, { value: 'number_asc', label: 'Número crescente' },
  { value: 'number_desc', label: 'Número decrescente' }, { value: 'set', label: 'Coleção' },
];
export class SearchInputError extends Error {}
export const normalizeSearchText = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’‘]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim();
const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
const fold = (value: string) => normalizeSearchText(value).replace(/[-_]/g, ' ');
const withoutPadding = (value: string) => value.replace(/^0+(?=\d)/, '');
export function collectorParts(value: string) {
  const match = value.replace(/\s/g, '').match(/^([a-z]*)(\d+)([a-z]*)(?:\/([a-z]*)(\d+)([a-z]*))?$/i);
  if (!match) return null;
  return { number: `${match[1]}${withoutPadding(match[2]!)}${match[3]}`.toLowerCase(), total: match[5] ? `${match[4]}${withoutPadding(match[5])}${match[6]}`.toLowerCase() : undefined };
}
export function languageKey(value: string) {
  const key = normalizeSearchText(value);
  if (['pt', 'pt-br', 'portugues', 'portuguese'].includes(key)) return 'pt';
  if (['en', 'en-us', 'en-gb', 'ingles', 'english'].includes(key)) return 'en';
  if (['ja', 'jp', 'japones', 'japanese'].includes(key)) return 'ja';
  return key;
}
function stringInput(value: unknown, max: number, field: string) {
  if (value === undefined) return '';
  if (typeof value !== 'string' || value.length > max || Array.from(value).some(char => char.charCodeAt(0) < 32 || char.charCodeAt(0) === 127)) throw new SearchInputError(`${field}: use texto com até ${max} caracteres, sem caracteres de controle.`);
  return value.trim();
}
export function validateSearchQuery(input: CardSearchQuery) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new SearchInputError('Pesquisa inválida.');
  const query = { ...input, text: stringInput(input.text, MAX_SEARCH_TEXT, 'Pesquisa') };
  for (const field of ['setId', 'setName', 'series', 'language', 'rarity', 'cardType', 'number', 'total', 'canonicalCardId', 'variantId', 'printing'] as const) query[field] = stringInput(input[field], 100, field);
  if (query.number && (!collectorParts(query.number) || query.number.includes('/'))) throw new SearchInputError('Número da carta inválido.');
  if (query.total && (!collectorParts(query.total) || query.total.includes('/'))) throw new SearchInputError('Total da coleção inválido.');
  if (query.sort && !searchSorts.some(sort => sort.value === query.sort)) throw new SearchInputError('Ordenação inválida.');
  const limit = input.limit ?? SEARCH_PAGE_SIZE; const offset = input.offset ?? 0;
  if (!Number.isInteger(limit) || limit < 1 || limit > 100 || !Number.isInteger(offset) || offset < 0 || offset > 1000000) throw new SearchInputError('Paginação inválida.');
  return { ...query, sort: query.sort ?? 'relevance', limit, offset };
}

const naturalTokens = (value: string) => normalizeSearchText(value).match(/\d+|\D+/g) ?? [];
function naturalCompare(aa: readonly string[], bb: readonly string[]) {
  for (let index = 0; index < Math.max(aa.length, bb.length); index++) {
    const x = aa[index]; const y = bb[index];
    if (x === undefined || y === undefined) return x === y ? 0 : x === undefined ? -1 : 1;
    const digits = /^\d+$/.test(x) && /^\d+$/.test(y);
    const xx = digits ? withoutPadding(x) : x; const yy = digits ? withoutPadding(y) : y;
    const result = digits ? compare(String(xx.length).padStart(10, '0'), String(yy.length).padStart(10, '0')) || compare(xx, yy) : compare(xx, yy);
    if (result) return result;
  }
  return 0;
}
function numberMatches(cardNumber: string, requested: string) {
  const query = collectorParts(requested);
  if (!query) return false;
  const card = collectorParts(cardNumber);
  return !!card && !!query && card.number === query.number && (!query.total || card.total === query.total);
}
type Document = { numberTokens: string[]; card: CatalogCard; id: string; name: string; fields: string[]; set: string; setId: string; series: string; language: string; rarity: string; type: string };
function document(card: CatalogCard): Document {
  const name = fold(card.name); const set = fold(card.set); const series = fold(card.series ?? ''); const language = languageKey(card.language);
  return { card, numberTokens: naturalTokens(card.number), id: normalizeSearchText(card.id), name, set, setId: normalizeSearchText(card.setId ?? ''), series, language,
    rarity: fold(card.rarity), type: fold(card.elementType ?? card.category ?? ''),
    fields: [name, set, normalizeSearchText(card.setId ?? ''), series, normalizeSearchText(card.language), language, fold(card.rarity), fold(card.elementType ?? ''), fold(card.category ?? '')],
  };
}
function score(doc: Document, query: ReturnType<typeof validateSearchQuery>): number | null {
  if (query.canonicalCardId && doc.card.canonicalCardId !== query.canonicalCardId) return null;
  if (query.variantId && doc.card.variantId !== query.variantId) return null;
  if (query.printing && doc.card.printing !== query.printing) return null;
  if (query.setId && doc.setId !== normalizeSearchText(query.setId)) return null;
  if (query.setName && doc.set !== fold(query.setName)) return null;
  if (query.series && doc.series !== fold(query.series)) return null;
  if (query.language && doc.language !== languageKey(query.language)) return null;
  if (query.rarity && doc.rarity !== fold(query.rarity)) return null;
  if (query.cardType && ![doc.type, fold(doc.card.category ?? '')].includes(fold(query.cardType))) return null;
  if (query.number && !numberMatches(doc.card.number, query.number)) return null;
  if (query.total && collectorParts(doc.card.number)?.total !== collectorParts(query.total)?.number) return null;
  const text = normalizeSearchText(query.text).replace(/\s*\/\s*/g, '/');
  if (!text) return 0;
  if (doc.id === text) return 0;
  if (doc.name === fold(text) || numberMatches(doc.card.number, text)) return 10;
  if (collectorParts(text)) return [doc.set, doc.setId, doc.series].includes(fold(text)) ? 40 : null; // Explicit collection metadata is valid; incidental ID digits are not.
  const terms = fold(text).split(' ');
  if (!terms.every(term => numberMatches(doc.card.number, term) || doc.fields.some(field => field.includes(term)) || (term === languageKey(term) ? false : doc.language === languageKey(term)))) return null;
  if (doc.name.startsWith(fold(text))) return 20;
  if (doc.name.includes(fold(text))) return 30;
  return 40;
}
function order(a: { doc: Document; rank: number }, b: { doc: Document; rank: number }, sort: CardSearchSort) {
  const fallback = () => compare(a.doc.name, b.doc.name) || compare(a.doc.set, b.doc.set) || naturalCompare(a.doc.numberTokens, b.doc.numberTokens) || compare(a.doc.language, b.doc.language) || compare(a.doc.id, b.doc.id) || compare(a.doc.card.id, b.doc.card.id);
  if (sort === 'relevance') return a.rank - b.rank || fallback();
  if (sort === 'name_asc' || sort === 'name_desc') return compare(a.doc.name, b.doc.name) * (sort === 'name_desc' ? -1 : 1) || fallback();
  if (sort === 'number_asc' || sort === 'number_desc') return naturalCompare(a.doc.numberTokens, b.doc.numberTokens) * (sort === 'number_desc' ? -1 : 1) || fallback();
  return compare(a.doc.set, b.doc.set) || fallback();
}
export function searchLocalCards(cards: readonly CatalogCard[], input: CardSearchQuery): CatalogCard[] {
  const query = validateSearchQuery(input);
  return cards.map(document).map(doc => ({ doc, rank: score(doc, query) })).filter((item): item is { doc: Document; rank: number } => item.rank !== null).sort((a, b) => order(a, b, query.sort)).map(item => item.doc.card);
}

export class LocalCardCatalogRepository implements CardCatalogRepository {
  private readonly documents: Document[];
  private readonly ids: Map<string, CatalogCard>;
  private readonly exact = new Map<string, Document[]>();
  private readonly sets = new Map<string, Document[]>();
  private readonly unfiltered = new Map<CardSearchSort, Document[]>();
  constructor(cards: readonly CatalogCard[]) {
    this.ids = new Map(); this.documents = [];
    for (const card of cards) {
      if (this.ids.has(card.id)) throw new Error('O catálogo contém identificadores duplicados. Cada variante deve ter seu próprio ID.');
      const doc=document(card); this.ids.set(card.id, card); this.documents.push(doc);
      const parts=collectorParts(card.number);
      const keys=new Set<string>();
      // Only tokens eligible for the numeric fast path need secondary buckets.
      if(collectorParts(doc.id))keys.add('id:'+doc.id);
      if(collectorParts(doc.name))keys.add('name:'+doc.name);
      for(const value of [doc.set,doc.setId,doc.series])if(collectorParts(value))keys.add('meta:'+value);
      if(parts){keys.add('number:'+parts.number);if(parts.total){keys.add('collector:'+parts.number+'/'+parts.total);keys.add('total:'+parts.total);}}
      for(const key of keys){const rows=this.exact.get(key)??[];rows.push(doc);this.exact.set(key,rows);}
      if(card.setId){const rows=this.sets.get(card.setId)??[];rows.push(doc);this.sets.set(card.setId,rows);}
    }
  }
  async getById(id: string) { return this.ids.get(id) ?? null; }
  async getBySet(setId: string) {
    if (typeof setId !== 'string' || !setId.trim() || setId.length > 200) throw new SearchInputError('Identificador de coleção inválido.');
    return (this.sets.get(setId)??[]).map(doc => doc.card);
  }
  facets(): CardSearchFacets {
    const unique = (values: string[]) => [...new Set(values.filter(Boolean))].sort((a, b) => compare(fold(a), fold(b)));
    const sets = new Map<string, { name: string; id?: string }>();
    for (const { card } of this.documents) sets.set(`${card.setId ?? ''}\0${card.set}`, { name: card.set, id: card.setId });
    return { sets: [...sets.values()].sort((a, b) => compare(fold(a.name), fold(b.name))), languages: unique(this.documents.map(doc => doc.card.language).filter(value => !['nao informado', 'unknown'].includes(normalizeSearchText(value)))), rarities: unique(this.documents.map(doc => doc.card.rarity)), cardTypes: unique(this.documents.flatMap(doc => [doc.card.elementType ?? '', doc.card.category ?? ''])), series: unique(this.documents.map(doc => doc.card.series ?? '')) };
  }
  async search(input: CardSearchQuery, signal?: AbortSignal): Promise<CardSearchResult> {
    const query = validateSearchQuery(input);
    if(signal?.aborted)throw Object.assign(new Error('Pesquisa cancelada.'),{name:'AbortError'});
    if(!query.text&&!query.setId&&!query.setName&&!query.series&&!query.language&&!query.rarity&&!query.cardType&&!query.number&&!query.total&&!query.canonicalCardId&&!query.variantId&&!query.printing){
      let rows=this.unfiltered.get(query.sort);
      if(!rows){rows=this.documents.map(doc=>({doc,rank:0})).sort((a,b)=>order(a,b,query.sort)).map(item=>item.doc);this.unfiltered.set(query.sort,rows);}
      return {cards:rows.slice(query.offset,query.offset+query.limit).map(doc=>doc.card),total:rows.length,hasMore:query.offset+query.limit<rows.length,offset:query.offset,limit:query.limit};
    }
    let documents=this.documents;
    const text=normalizeSearchText(query.text).replace(/\s*\/\s*/g,'/');
    const number=collectorParts(query.number||text);
    if(query.number&&number)documents=this.exact.get('number:'+number.number)??[];
    else if(query.total)documents=this.exact.get('total:'+collectorParts(query.total)!.number)??[];
    else if(number){
      const key=number.total?'collector:'+number.number+'/'+number.total:'number:'+number.number;
      documents=[...new Set([...(this.exact.get(key)??[]),...(this.exact.get('id:'+text)??[]),...(this.exact.get('name:'+fold(text))??[]),...(this.exact.get('meta:'+fold(text))??[])])];
    }
    const matches: { doc: Document; rank: number }[] = [];
    let lastYield = performance.now();
    for (let index = 0; index < documents.length; index++) {
      if (signal?.aborted) throw Object.assign(new Error('Pesquisa cancelada.'), { name: 'AbortError' });
      const doc = documents[index]!; const rank = score(doc, query);
      if (rank !== null) matches.push({ doc, rank });
      if (index > 0 && index % 400 === 0 && performance.now() - lastYield >= 8) {
        await new Promise(resolve => setTimeout(resolve, 0));
        lastYield = performance.now();
      }
    }
    if (signal?.aborted) throw Object.assign(new Error('Pesquisa cancelada.'), { name: 'AbortError' });
    matches.sort((a, b) => order(a, b, query.sort));
    return { cards: matches.slice(query.offset, query.offset + query.limit).map(item => item.doc.card), total: matches.length, hasMore: query.offset + query.limit < matches.length, offset: query.offset, limit: query.limit };
  }
}
