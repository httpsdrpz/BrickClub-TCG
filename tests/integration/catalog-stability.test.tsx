import { renderHook } from '@testing-library/react-native';
import { LibraryProvider } from '../../src/features/library/provider';
import { useLocalCatalog } from '../../src/features/search/hooks/use-local-catalog';
const mockCards=[{id:'card',name:'Pikachu',number:'025/198',expansion:'Set',rarity:'Comum',language:'PT',image:''}];
let mockEntries:{cardId:string;quantity:number}[]=[];
jest.mock('../../src/features/club/provider',()=>({ClubProvider:({children}:{children:unknown})=>children,useClub:()=>({cards:mockCards,entries:mockEntries,preferences:{name:'A',compact:false},loading:false,busy:false,error:'',message:''})}));
test('quantity-only updates reuse catalog array and normalized search index',async()=>{mockEntries=[];const hook=await renderHook(()=>useLocalCatalog(),{wrapper:LibraryProvider});const initial=hook.result.current;mockEntries=[{cardId:'card',quantity:1}];await hook.rerender(undefined);expect(hook.result.current.cards).toBe(initial.cards);expect(hook.result.current.repository).toBe(initial.repository);});
