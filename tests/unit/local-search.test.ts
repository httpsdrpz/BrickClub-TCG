import { LocalCardCatalogRepository, searchLocalCards } from '../../src/features/search/services/local-search';
import { ManualRecognitionEngine } from '../../src/features/scanner/services/manual-recognition-engine';
import type { CatalogCard } from '../../src/features/official/types';
const card = (id: string, patch: Partial<CatalogCard> = {}): CatalogCard => ({ id, name: 'Pikachu', number: '025/198', set: 'Escarlate e Violeta', setId: 'sv1', series: 'Escarlate', rarity: 'Comum', language: 'PT', category: 'Pokémon', image: '', description: '', ...patch });
const cards = [card('p1'), card('p2', { set: 'Outra coleção', setId: 'other', number: '025/102', language: 'EN' }), card('p3', { rarity: 'Holo', language: 'JA' }), card('internal-199', { name: 'Magikarp', number: '199/193', rarity: 'Ilustração Rara' }), card('not-number-025', { name: 'Mew ex', number: '205/165' })];
const repo = new LocalCardCatalogRepository(cards);
const ids = (query: Parameters<typeof searchLocalCards>[1]) => searchLocalCards(cards, query).map(c => c.id);
test('case, accents and whitespace normalize while partial names work', () => { expect(ids({ text: '  PÍKA  ' })).toEqual(['p3','p1','p2']); expect(ids({ text: 'evolução inexistente' })).toEqual([]); });
test.each(['025/198', '25/198', ' 025 / 198 '])('collector %s matches numerator and total without changing original', text => { expect(ids({ text })).toEqual(['p3','p1']); expect(cards[0]!.number).toBe('025/198'); });
test.each(['025','25'])('partial collector %s keeps distinct sets and variants', text => { expect(new Set(ids({ text }))).toEqual(new Set(['p1','p2','p3'])); });
test('wrong denominator and incidental ID digits do not match', () => { expect(ids({ text: '025/999' })).toEqual([]); expect(ids({ text: '199' })).toEqual(['internal-199']); });
test('exact internal ID works independently from collector number', async () => { expect(ids({ text: 'not-number-025' })).toEqual(['not-number-025']); expect(await repo.getById('p1')).toBe(cards[0]); expect(await repo.getById('missing')).toBeNull(); });
test('set name, set ID and series are searchable', () => { expect(ids({ text: 'sv1', series: 'escárlate' })).toHaveLength(4); expect(ids({ setName: 'outra coleção' })).toEqual(['p2']); expect(ids({ setId: 'other' })).toEqual(['p2']); });
test('combined language rarity type and set filters use explicit metadata', () => { expect(ids({ text: 'Pikachu', language: 'Português', rarity: 'comum', cardType: 'pokemon', setId: 'sv1' })).toEqual(['p1']); expect(ids({ language: 'EN', rarity: 'Holo' })).toEqual([]); expect(ids({ language: 'japonês' })).toEqual(['p3']); });
test('name and collector sorting are stable across variants', async () => { const asc=await repo.search({sort:'number_asc'}); expect(asc.cards.map(c=>c.number)).toEqual(['025/102','025/198','025/198','199/193','205/165']); expect((await repo.search({sort:'number_desc'})).cards[0]!.number).toBe('205/165'); expect((await repo.search({sort:'name_desc'})).cards[0]!.name).toBe('Pikachu'); });
test('exact ID then exact name then prefix then substring then other fields', () => { const records=[card('prefix',{name:'Mew ex'}),card('exact',{name:'Mew'}),card('substring',{name:'Ancient Mew'}),card('field',{name:'Abra',set:'Mew set'}),card('mew',{name:'Zubat'})]; expect(searchLocalCards(records,{text:'mew'}).map(c=>c.id)).toEqual(['mew','exact','prefix','substring','field']); });
test('pagination has no duplicates or omissions and empty page is safe', async () => { const many=new LocalCardCatalogRepository(Array.from({length:61},(_,i)=>card('item-'+i,{name:'Card '+String(i).padStart(3,'0')}))); const pages=await Promise.all([0,24,48].map(offset=>many.search({offset,limit:24}))); expect(pages.map(p=>p.cards.length)).toEqual([24,24,13]); expect(pages.map(p=>p.hasMore)).toEqual([true,true,false]); expect(new Set(pages.flatMap(p=>p.cards.map(c=>c.id))).size).toBe(61); expect((await many.search({offset:100})).cards).toEqual([]); });
test('facets only expose installed fields, no invented series or type', () => { const facets=new LocalCardCatalogRepository([card('unknown',{series:undefined,category:undefined,setId:undefined,language:'Não informado'})]).facets(); expect(facets.series).toEqual([]); expect(facets.cardTypes).toEqual([]); expect(facets.languages).toEqual([]); expect(facets.sets[0]!.id).toBeUndefined(); });
test('bounded queries and pagination reject invalid input', async () => { for(const q of [{text:'x'.repeat(161)},{text:'bad\u0000'},{offset:-1},{limit:101},{number:'invalid'}]) await expect(repo.search(q)).rejects.toThrow(); });
test('aborted requests stop local processing', async () => { const controller=new AbortController(); controller.abort(); await expect(repo.search({},controller.signal)).rejects.toHaveProperty('name','AbortError'); });
test('shared scanner matching keeps leading zeros and variants', () => { expect(new ManualRecognitionEngine().search({name:'PÍKA',number:'25',total:'198'},cards)).toEqual(searchLocalCards(cards,{text:'pika',number:'025',total:'198'})); });
test('search, facets and details never call HTTP', async () => { const fetch=jest.spyOn(globalThis,'fetch'); try { await repo.search({text:'199/193'}); await repo.getById('p1'); repo.facets(); expect(fetch).not.toHaveBeenCalled(); } finally {fetch.mockRestore();} });
test('duplicate IDs rejected instead of collapsing variants', () => { expect(()=>new LocalCardCatalogRepository([card('same'),card('same')])).toThrow('duplicados'); });

test('numeric collection names remain searchable without matching incidental ID digits',()=>{const records=[card('internal-151',{number:'7/198',set:'Base Set'}),card('actual-collection',{number:'25/165',set:'151'})];expect(searchLocalCards(records,{text:'151'}).map(c=>c.id)).toEqual(['actual-collection']);});

test('case-distinct IDs have stable ties independently from input order',()=>{const records=[card('P1'),card('p1')];expect(searchLocalCards(records,{}).map(c=>c.id)).toEqual(searchLocalCards([...records].reverse(),{}).map(c=>c.id));});

test('exact indexes and cached empty pages preserve full matcher semantics across all sorts',async()=>{
 const records=Array.from({length:210},(_,i)=>card('index-'+i,{name:i%2?'Pikachu':'Magikarp',number:String(i%30).padStart(3,'0')+'/198',set:i%3?'Other':'151',setId:i%2?'sv1':'SV2',language:i%3?'EN':'JA'}));
 records.push(card('25',{name:'Porygon2',number:'099/200',set:'25',setId:'sv1'}),card('numeric-name',{name:'025',number:'010/100'}));
 const repository=new LocalCardCatalogRepository(records);
 const queries=[{},{text:'025'},{text:'25/198'},{text:'025 / 0198'},{text:'151'},{text:'sv1'},{text:'porygon2'},{number:'025'},{total:'198'},{text:'pikachu',total:'198'},{text:'0 25 / 0198'}];
 for(const sort of ['relevance','name_asc','name_desc','number_asc','number_desc','set'] as const)for(const query of queries){const expected=searchLocalCards(records,{...query,sort});const result=await repository.search({...query,sort,limit:100});expect(result.cards.map(c=>c.id)).toEqual(expected.slice(0,100).map(c=>c.id));expect(result.total).toBe(expected.length);}
 const first=await repository.search({limit:4});first.cards.length=0;expect((await repository.search({limit:4})).cards).toHaveLength(4);
 expect((await repository.getBySet('SV2')).every(c=>c.setId==='SV2')).toBe(true);expect(await repository.getBySet('sv2')).toEqual([]);
});
