import { localServices } from '../../src/data/readiness/local-services';
import { readFileSync } from 'node:fs';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ClubProvider, useClub } from '../../src/features/club/provider';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import type { SQLiteDatabase } from 'expo-sqlite';
import { changeLocal, initializeLocalCatalog, LOCAL_GUEST_SCOPE, loadLocal, pendingCount, synchronize } from '../../src/features/club/service';
import { migrateClubSchema } from '../../src/data/local/club-schema';
import { parseSavedSession, validateEntries, validatePreferences, validateSession } from '../../src/features/club/integrity';
import { mkdtempSync, rmSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
let mockDatabase: SQLiteDatabase;
jest.mock('../../src/data/local/database',()=>({openLocalDatabase:async()=>mockDatabase}));
jest.mock('expo-secure-store',()=>({getItemAsync:async()=>null}));
jest.mock('expo-crypto',()=>({randomUUID:()=>jest.requireActual('node:crypto').randomUUID()}));
jest.mock('../../src/data/network/public-config',()=>({readPublicConfig:()=>({apiBaseUrl:'https://example.test'})}));
let native: DatabaseSync;
const cards=[{id:'025-set-a',name:'Pikachu',number:'025/198',expansion:'Set A',rarity:'Comum',image:''},{id:'025-set-b',name:'Pikachu',number:'025/102',expansion:'Set B',rarity:'Comum',image:''}];
function connect(path=':memory:') {
 native=new DatabaseSync(path);
 const adapter={execAsync:async(sql:string)=>{native.exec(sql);},getFirstAsync:async(sql:string,...params:SQLInputValue[])=>native.prepare(sql).get(...params)??null,getAllAsync:async(sql:string,...params:SQLInputValue[])=>native.prepare(sql).all(...params),runAsync:async(sql:string,...params:SQLInputValue[])=>native.prepare(sql).run(...params),withExclusiveTransactionAsync:async(task:(db:SQLiteDatabase)=>Promise<void>)=>{native.exec('BEGIN IMMEDIATE');try{await task(mockDatabase);native.exec('COMMIT');}catch(error){native.exec('ROLLBACK');throw error;}}};
 mockDatabase=adapter as unknown as SQLiteDatabase;
}
function removeTestDirectory(dir:string) { if (!resolve(dir).startsWith(resolve(process.cwd(),'dist') + sep)) throw new Error('Unsafe cleanup path'); rmSync(dir,{recursive:true,force:true}); }
async function seed(quantity=0,user='a') { await migrateClubSchema(mockDatabase); await mockDatabase.runAsync('INSERT OR REPLACE INTO club_cache VALUES(?,?,?)',user,JSON.stringify(cards),JSON.stringify(quantity?[{cardId:cards[0]!.id,quantity}]:[])); }
beforeEach(()=>connect());afterEach(()=>{native.close();jest.restoreAllMocks();});
test('additive migration preserves legacy cache queue favorites and is idempotent',async()=>{
 native.exec('CREATE TABLE club_cache(user_id TEXT PRIMARY KEY,cards TEXT NOT NULL,entries TEXT NOT NULL);CREATE TABLE club_queue(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,card_id TEXT NOT NULL,delta INTEGER NOT NULL);CREATE TABLE club_preferences(user_id TEXT PRIMARY KEY,value TEXT NOT NULL)');
 native.prepare('INSERT INTO club_cache VALUES(?,?,?)').run('a',JSON.stringify(cards),JSON.stringify([{cardId:cards[0]!.id,quantity:2}])); native.prepare('INSERT INTO club_queue VALUES(?,?,?,?)').run('old','a',cards[0]!.id,1); native.prepare('INSERT INTO club_preferences VALUES(?,?)').run('a','{"name":"A","compact":false,"favorites":["025-set-a"]}');
 await migrateClubSchema(mockDatabase);await migrateClubSchema(mockDatabase);
 expect((await loadLocal('a')).entries[0]!.quantity).toBe(2);expect(await pendingCount('a')).toBe(1);expect(native.prepare('SELECT value FROM club_preferences').get()!.value).toContain('025-set-a');expect(native.prepare('SELECT version FROM brick_schema').get()!.version).toBe(1);
});
test('newer schema is rejected without downgrading or erasing rows',async()=>{native.exec("CREATE TABLE brick_schema(component TEXT PRIMARY KEY,version INTEGER NOT NULL);INSERT INTO brick_schema VALUES('club',99)");await expect(migrateClubSchema(mockDatabase)).rejects.toThrow('mais recente');expect(native.prepare('SELECT version FROM brick_schema').get()!.version).toBe(99);});
test('concurrent updates preserve every copy and distinct set IDs',async()=>{await seed();await Promise.all(Array.from({length:20},()=>changeLocal('a',cards[0]!.id,1)));await changeLocal('a',cards[1]!.id,1);expect((await loadLocal('a')).entries).toEqual([{cardId:cards[0]!.id,quantity:20},{cardId:cards[1]!.id,quantity:1}]);expect(await pendingCount('a')).toBe(21);});
test('bounds are no-ops rather than phantom pending operations',async()=>{await seed(999);await changeLocal('a',cards[0]!.id,1);expect(await pendingCount('a')).toBe(0);await seed();await changeLocal('a',cards[0]!.id,-1);expect(await pendingCount('a')).toBe(0);});
test('write failure rolls back both optimistic quantity and queue',async()=>{await seed();native.exec("CREATE TRIGGER reject_cache BEFORE INSERT ON club_cache BEGIN SELECT RAISE(ABORT,'disk failure'); END");await expect(changeLocal('a',cards[0]!.id,1)).rejects.toThrow();expect((await loadLocal('a')).entries).toEqual([]);expect(await pendingCount('a')).toBe(0);});
test('invalid operations and unknown IDs never mutate data',async()=>{await seed(2);for(const delta of [0,2,NaN,Infinity])await expect(changeLocal('a',cards[0]!.id,delta)).rejects.toThrow();await expect(changeLocal('a','foreign',1)).rejects.toThrow();expect((await loadLocal('a')).entries[0]!.quantity).toBe(2);expect(await pendingCount('a')).toBe(0);});
test('account scopes and injected SQL remain isolated',async()=>{await seed(2);await seed(3,"b'; DROP TABLE club_cache;--");await changeLocal("b'; DROP TABLE club_cache;--",cards[0]!.id,-1);expect((await loadLocal('a')).entries[0]!.quantity).toBe(2);expect(await pendingCount('a')).toBe(0);});
test('corrupt cache fails explicitly without replacement',async()=>{await seed();native.prepare('UPDATE club_cache SET entries=? WHERE user_id=?').run('[{"cardId":"025-set-a","quantity":-1}]','a');await expect(changeLocal('a',cards[0]!.id,1)).rejects.toThrow('Nenhum dado');expect(native.prepare('SELECT entries FROM club_cache').get()!.entries).toContain('-1');});
test('duplicate IDs, missing references and invalid preferences/session are rejected',()=>{expect(()=>validateEntries([{cardId:cards[0]!.id,quantity:1},{cardId:cards[0]!.id,quantity:2}],cards)).toThrow();expect(()=>validateEntries([{cardId:'missing',quantity:1}],cards)).toThrow();expect(()=>validatePreferences({name:'A',compact:false,favorites:['x','x']})).toThrow();expect(()=>validateSession({token:'',user:{id:'a',email:'a'}})).toThrow();});
test('network failure retains pending operation and local quantity',async()=>{await seed();await changeLocal('a',cards[0]!.id,1);jest.spyOn(globalThis,'fetch').mockRejectedValue(new Error('offline'));await expect(synchronize({token:'test',user:{id:'a',email:'a'}})).rejects.toThrow('offline');expect((await loadLocal('a')).entries[0]!.quantity).toBe(1);expect(await pendingCount('a')).toBe(1);});
test('collection survives closing and reopening the actual SQLite file',async()=>{native.close();const dir=mkdtempSync(join(process.cwd(),'dist','brick-quality-'));try{const path=join(dir,'test.db');connect(path);await seed(3);await changeLocal('a',cards[0]!.id,-1);native.close();connect(path);expect((await loadLocal('a')).entries[0]!.quantity).toBe(2);expect(await pendingCount('a')).toBe(1);}finally{native.close(); removeTestDirectory(dir);connect();}});

test('migration failure preserves legacy rows and does not mark the schema current',async()=>{native.exec("CREATE TABLE club_preferences(user_id TEXT PRIMARY KEY,legacy TEXT); INSERT INTO club_preferences VALUES('a','keep')");await expect(migrateClubSchema(mockDatabase)).rejects.toThrow('Schema local incompatível');expect(native.prepare('SELECT legacy FROM club_preferences').get()!.legacy).toBe('keep');expect(native.prepare("SELECT name FROM sqlite_master WHERE name='brick_schema'").get()).toBeUndefined();native.exec('ALTER TABLE club_preferences ADD COLUMN value TEXT');await expect(migrateClubSchema(mockDatabase)).resolves.toBeUndefined();});
test('malformed saved session never echoes a credential fragment',()=>{const secret='private-credential-test';expect(()=>parseSavedSession('{"token":"'+secret)).toThrow('Sessão local inválida');try{parseSavedSession('{"token":"'+secret);}catch(error){expect(String(error)).not.toContain(secret);}});
test('invalid legacy queued delta is retained and never sent',async()=>{await seed();native.prepare('INSERT INTO club_queue VALUES(?,?,?,?)').run('bad','a',cards[0]!.id,999);const fetch=jest.spyOn(globalThis,'fetch');await expect(synchronize({token:'test',user:{id:'a',email:'a'}})).rejects.toThrow('pendente inválida');expect(fetch).not.toHaveBeenCalled();expect(await pendingCount('a')).toBe(1);});

test('local collection and favorites survive provider restart without account or HTTP',async()=>{
 await seed(3);const fetch=jest.spyOn(globalThis,'fetch');
 const first=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(first.result.current.loading).toBe(false));
 const card=first.result.current.cards.find(card=>card.number==='203/193')!;expect(card.name).toBe('Magikarp');expect(first.result.current.session).toBeUndefined();
 await act(()=>first.result.current.change(card,1));await act(()=>first.result.current.savePreferences({...first.result.current.preferences,favorites:[card.id]}));
 expect(first.result.current.entries).toEqual([{cardId:card.id,quantity:1}]);await first.unmount();
 const restored=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(restored.result.current.loading).toBe(false));
 expect(restored.result.current.entries).toEqual([{cardId:card.id,quantity:1}]);expect(restored.result.current.preferences.favorites).toEqual([card.id]);
 expect(await pendingCount(LOCAL_GUEST_SCOPE)).toBe(0);expect((await loadLocal('a')).entries[0]!.quantity).toBe(3);expect(fetch).not.toHaveBeenCalled();await restored.unmount();
});
test('reinitializing local catalog never replaces existing collection data',async()=>{await initializeLocalCatalog(LOCAL_GUEST_SCOPE,cards);await changeLocal(LOCAL_GUEST_SCOPE,cards[0]!.id,1);await initializeLocalCatalog(LOCAL_GUEST_SCOPE,[]);expect((await loadLocal(LOCAL_GUEST_SCOPE)).entries[0]!.quantity).toBe(1);await expect(synchronize({token:'none',user:{id:LOCAL_GUEST_SCOPE,email:'none'}})).rejects.toThrow('não é sincronizada');});

test('verified Magikarp number correction keeps legacy IDs quantities favorites and account data',async()=>{const old={...cards[0]!,id:'sv2-199',name:'Magikarp',number:'199/193',image:'https://images.pokemontcg.io/sv2/199.png'};const corrected={...old,number:'203/193',image:'https://images.pokemontcg.io/sv2/203.png'};await initializeLocalCatalog(LOCAL_GUEST_SCOPE,[old]);await changeLocal(LOCAL_GUEST_SCOPE,old.id,1);await mockDatabase.runAsync('INSERT INTO club_preferences VALUES(?,?)',LOCAL_GUEST_SCOPE,'favorites-preserved');await initializeLocalCatalog(LOCAL_GUEST_SCOPE,[corrected]);const actual=await loadLocal(LOCAL_GUEST_SCOPE);expect(actual.cards[0]!.id).toBe(old.id);expect(actual.cards[0]!.number).toBe('203/193');expect(actual.entries).toEqual([{cardId:old.id,quantity:1}]);expect(native.prepare('SELECT value FROM club_preferences WHERE user_id=?').get(LOCAL_GUEST_SCOPE)!.value).toBe('favorites-preserved');await initializeLocalCatalog('account',[old]);await initializeLocalCatalog('account',[corrected]);expect((await loadLocal('account')).cards[0]!.number).toBe('199/193');});

test('new collection port delegates to real SQLite with stable IDs, idempotent favorites and account isolation',async()=>{await initializeLocalCatalog(LOCAL_GUEST_SCOPE,cards);await seed(3);const catalog=cards.map(card=>({id:card.id,name:card.name,number:card.number,set:card.expansion,rarity:card.rarity,image:card.image,language:'EN',description:'fixture'}));const ports=localServices(LOCAL_GUEST_SCOPE,catalog);await ports.collection.changeQuantity(cards[0]!.id,1);await Promise.all([ports.collection.setFavorite(cards[0]!.id,true),ports.collection.setFavorite(cards[0]!.id,true)]);const entries=await ports.collection.list();expect(entries).toHaveLength(1);expect(entries[0]).toMatchObject({quantity:1,favorite:true,identityKind:'legacy_composite',createdAt:null,variantId:null});expect((await localServices(LOCAL_GUEST_SCOPE,catalog).collection.list())[0]!.id).toBe(entries[0]!.id);expect((await localServices('a',catalog).collection.list())[0]).toMatchObject({quantity:3,favorite:false});await expect(ports.collection.setFavorite('missing',true)).rejects.toThrow('não encontrada');expect(await pendingCount(LOCAL_GUEST_SCOPE)).toBe(0);});
test('local identity migration draft is additive and keeps collection quantities and favorites untouched',async()=>{await seed(2);native.prepare('INSERT INTO club_preferences VALUES(?,?)').run('a','original-preferences');const before=native.prepare('SELECT * FROM club_cache').all();const draft=readFileSync(join(process.cwd(),'docs/backend/sql/local/0002_entry_identity.draft.sql'),'utf8');native.exec(draft);native.exec(draft);expect(native.prepare('SELECT * FROM club_cache').all()).toEqual(before);expect(native.prepare('SELECT value FROM club_preferences').get()!.value).toBe('original-preferences');expect(native.prepare('SELECT count(*) AS n FROM club_entry_identity').get()!.n).toBe(0);});

test('malformed schema version is rejected without rewriting metadata',async()=>{native.exec("CREATE TABLE brick_schema(component TEXT PRIMARY KEY,version INTEGER NOT NULL); INSERT INTO brick_schema VALUES('club','corrupt')");await expect(migrateClubSchema(mockDatabase)).rejects.toThrow('Versão local inválida');expect(native.prepare('SELECT version FROM brick_schema').get()!.version).toBe('corrupt');});

test('ambiguous schema metadata is rejected before selecting an older version or modifying rows',async()=>{
 native.exec("CREATE TABLE brick_schema(component TEXT,version INTEGER NOT NULL); INSERT INTO brick_schema VALUES('club',1),('club',99)");
 await expect(migrateClubSchema(mockDatabase)).rejects.toThrow('Schema local incompatível');
 expect(native.prepare('SELECT version FROM brick_schema ORDER BY version').all().map(row=>row.version)).toEqual([1,99]);
 expect(native.prepare("SELECT name FROM sqlite_master WHERE name='club_cache'").get()).toBeUndefined();
});

test('offline guest quantities and favorites survive a real provider and SQLite file restart',async()=>{
 native.close();const dir=mkdtempSync(join(process.cwd(),'dist','brick-quality-'));const network=jest.spyOn(globalThis,'fetch').mockRejectedValue(new Error('offline'));
 try{
  const path=join(dir,'test.db');connect(path);
  const first=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(first.result.current.loading).toBe(false));
  const card=first.result.current.cards[0]!;expect(card).toBeDefined();
  await act(()=>first.result.current.change(card,1));
  await act(()=>first.result.current.savePreferences({...first.result.current.preferences,favorites:[card.id]}));
  expect(first.result.current.error).toBe('');await first.unmount();native.close();connect(path);
  const reopened=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(reopened.result.current.loading).toBe(false));
  expect(reopened.result.current.entries).toEqual([{cardId:card.id,quantity:1}]);
  expect(reopened.result.current.preferences.favorites).toEqual([card.id]);
  await act(()=>reopened.result.current.change(card,1));expect(reopened.result.current.entries[0]!.quantity).toBe(2);
  expect(await pendingCount(LOCAL_GUEST_SCOPE)).toBe(0);expect(network).not.toHaveBeenCalled();await reopened.unmount();
 }finally{native.close();removeTestDirectory(dir);connect();}
});
test('legacy tables without uniqueness are rejected while their rows remain untouched',async()=>{native.exec("CREATE TABLE club_cache(user_id TEXT,cards TEXT NOT NULL,entries TEXT NOT NULL); INSERT INTO club_cache VALUES('a','[]','[]'); INSERT INTO club_cache VALUES('a','[]','[]')");await expect(migrateClubSchema(mockDatabase)).rejects.toThrow('Schema local incompatível');expect(native.prepare('SELECT count(*) AS n FROM club_cache').get()!.n).toBe(2);});

test('recent-card lookup uses the covering index with deterministic ties and scope isolation',async()=>{await seed();native.prepare('INSERT INTO club_recent VALUES(?,?,?)').run('a',cards[1]!.id,100);native.prepare('INSERT INTO club_recent VALUES(?,?,?)').run('a',cards[0]!.id,100);native.prepare('INSERT INTO club_recent VALUES(?,?,?)').run('b','private',999);const query='SELECT card_id FROM club_recent WHERE user_id=? ORDER BY viewed_at DESC,card_id ASC LIMIT 10';const plan=native.prepare('EXPLAIN QUERY PLAN '+query).all('a').map(row=>row.detail).join(' ');expect(plan).toContain('COVERING INDEX club_recent_user_viewed');expect(plan).not.toContain('TEMP');expect(native.prepare(query).all('a').map(row=>row.card_id)).toEqual([cards[0]!.id,cards[1]!.id]);});
