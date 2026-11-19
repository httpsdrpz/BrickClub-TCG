import { parseWebCache } from '../../src/features/library/web-cache';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { LibraryProvider, useLibrary } from '../../src/features/library/provider.web';
const cards=[{id:'p',name:'Pikachu',number:'025/198',expansion:'Set',rarity:'Comum',image:''}];
let fail=false;const storage=new Map<string,string>();
beforeEach(()=>{fail=false;storage.clear();Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:(key:string)=>storage.get(key)??null,setItem:(key:string,value:string)=>{if(fail)throw Object.assign(new Error('private-storage-path'),{name:'QuotaExceededError'});storage.set(key,value);}}});jest.spyOn(globalThis,'fetch').mockImplementation(async(input)=>({ok:true,json:async()=>String(input).endsWith('/auth/login')?{token:'test',user:{id:'a',email:'a'}}:String(input).endsWith('/cards')?cards:[]} as Response));});
afterEach(()=>jest.restoreAllMocks());
test('browser quota failure does not publish quantity or enqueue a phantom operation',async()=>{
 const hook=await renderHook(()=>useLibrary(),{wrapper:LibraryProvider});await act(()=>hook.result.current.login('a','test',false));fail=true;
 await act(()=>hook.result.current.changeQuantity('p',1));await waitFor(()=>expect(hook.result.current.error).toBe('Armazenamento cheio. Libere espaço e tente novamente.'));
 expect(hook.result.current.snapshot?.collection).toEqual([]);expect(hook.result.current.message).not.toContain('Salvo neste navegador');
 fail=false;await act(()=>hook.result.current.setPreferences({compact:true}));await waitFor(()=>expect(hook.result.current.snapshot?.preferences.compact).toBe(true));expect(JSON.parse(storage.get('brick.web.a')!).pending).toEqual([]);
});
test('favorite and watchlist failures retain their previous visible state',async()=>{const hook=await renderHook(()=>useLibrary(),{wrapper:LibraryProvider});await act(()=>hook.result.current.login('a','test',false));fail=true;await act(()=>hook.result.current.toggleFavorite('p'));expect(hook.result.current.snapshot?.favorites).toEqual([]);await act(()=>hook.result.current.toggleWatchlist('p'));expect(hook.result.current.watchlist).toEqual([]);});

test('corrupt browser cache is rejected rather than trusted by a type assertion',()=>{for(const value of ['{secret',JSON.stringify({snapshot:{cards:[],collection:[{cardId:'missing',quantity:-2}]},pending:[],watchlist:[]})])expect(()=>parseWebCache(value)).toThrow('Nenhum dado foi apagado');});

test('guest collection persists across browser provider restart without HTTP',async()=>{const fetch=jest.mocked(globalThis.fetch);const first=await renderHook(()=>useLibrary(),{wrapper:LibraryProvider});await waitFor(()=>expect(first.result.current.loading).toBe(false));const id=first.result.current.snapshot!.cards[0]!.id;await act(()=>first.result.current.changeQuantity(id,1));await act(()=>first.result.current.toggleFavorite(id));await first.unmount();const restored=await renderHook(()=>useLibrary(),{wrapper:LibraryProvider});await waitFor(()=>expect(restored.result.current.loading).toBe(false));expect(restored.result.current.snapshot?.collection).toEqual([{cardId:id,quantity:1}]);expect(restored.result.current.snapshot?.favorites).toEqual([id]);expect(fetch).not.toHaveBeenCalled();});
