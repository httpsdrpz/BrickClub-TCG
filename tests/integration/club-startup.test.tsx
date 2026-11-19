import { AppState } from 'react-native';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ClubProvider, useClub } from '../../src/features/club/provider';
const mockSync=jest.fn();const mockChange=jest.fn();const mockLoad=jest.fn();
jest.mock('expo-secure-store',()=>({getItemAsync:async()=>JSON.stringify({token:'test',user:{id:'a',email:'a@example.test'}})}));
jest.mock('../../src/data/local/database',()=>({openLocalDatabase:async()=>({execAsync:async()=>{},getFirstAsync:async()=>null})}));
jest.mock('../../src/features/club/service',()=>({loadLocal:()=>mockLoad(),pendingCount:async()=>0,synchronize:()=>mockSync(),changeLocal:()=>mockChange()}));
beforeEach(()=>{mockLoad.mockReset().mockResolvedValue({cards:[],entries:[]});mockSync.mockReset().mockImplementation(()=>new Promise(()=>{}));mockChange.mockReset();});
test('local screens become available before a stalled network sync completes',async()=>{const hook=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(hook.result.current.loading).toBe(false));expect(hook.result.current.session?.user.id).toBe('a');expect(mockSync).toHaveBeenCalledTimes(1);expect(hook.result.current.busy).toBe(true);});
test('double taps issue only one write and disk failure never reports success',async()=>{mockSync.mockResolvedValue({cards:[],entries:[]});const hook=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(hook.result.current.busy).toBe(false));let reject!:(error:Error)=>void;mockChange.mockImplementation(()=>new Promise((_resolve,no)=>{reject=no;}));await act(()=>{void hook.result.current.change({id:'a'} as never,1);void hook.result.current.change({id:'a'} as never,1);});expect(mockChange).toHaveBeenCalledTimes(1);await act(()=>reject(new Error('disco indisponível')));await waitFor(()=>expect(hook.result.current.error).toBe('Não foi possível concluir a operação. Confira os dados locais e tente novamente.'));expect(hook.result.current.message).not.toBe('Salvo neste aparelho.');});

test('automatic sync has no background interval and removes scheduling on unmount',async()=>{
 jest.useFakeTimers();const handlers=new Set<(state:import('react-native').AppStateStatus)=>void>();
 const sub=jest.spyOn(AppState,'addEventListener').mockImplementation((_event,handler)=>{handlers.add(handler);return {remove:()=>{handlers.delete(handler);}};});
 mockSync.mockResolvedValue({cards:[],entries:[]});
 try{const hook=await renderHook(()=>useClub(),{wrapper:ClubProvider});await waitFor(()=>expect(hook.result.current.busy).toBe(false));const initial=mockSync.mock.calls.length;
 await act(()=>{for(const listener of handlers)listener('background');jest.advanceTimersByTime(90000);});expect(mockSync).toHaveBeenCalledTimes(initial);
 await act(()=>{for(const listener of handlers)listener('active');});expect(mockSync).toHaveBeenCalledTimes(initial+1);
 await act(()=>jest.advanceTimersByTime(30000));expect(mockSync).toHaveBeenCalledTimes(initial+2);
 await hook.unmount();expect(handlers.size).toBe(0);await act(()=>jest.advanceTimersByTime(90000));expect(mockSync).toHaveBeenCalledTimes(initial+2);
 }finally{sub.mockRestore();jest.useRealTimers();}
});
