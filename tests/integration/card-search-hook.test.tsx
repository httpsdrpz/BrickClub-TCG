import { act, renderHook, waitFor } from '@testing-library/react-native';
import { useCardSearch } from '../../src/features/search/hooks/use-card-search';
import { LocalCardCatalogRepository } from '../../src/features/search/services/local-search';
import { demoCatalog } from '../../src/features/official/mocks/catalog';
import type { CardSearchResult, CardSearchService } from '../../src/features/search/types';
const result = (index: number): CardSearchResult => ({ cards: [demoCatalog[index]!], total: 1, hasMore: false, offset: 0, limit: 24 });
afterEach(() => jest.useRealTimers());
test('200ms debounce cancels intermediate typing and ignores stale responses', async () => {
  jest.useFakeTimers();
  const pending: ((r:CardSearchResult)=>void)[]=[];
  const service: CardSearchService = {search: jest.fn(()=>new Promise(resolve=>pending.push(resolve)))};
  const hook=await renderHook(({text}: {text:string})=>useCardSearch(service,{text}), {initialProps:{text:'p'}});
  await hook.rerender({text:'pi'}); await act(()=>jest.advanceTimersByTime(199)); expect(service.search).not.toHaveBeenCalled();
  await act(()=>jest.advanceTimersByTime(1)); expect(service.search).toHaveBeenCalledTimes(1);
  await hook.rerender({text:'mew'}); await act(()=>jest.advanceTimersByTime(200));
  await act(()=>pending[1]!(result(3))); expect(hook.result.current.result.cards[0]!.name).toBe('Mew ex');
  await act(()=>pending[0]!(result(1))); expect(hook.result.current.result.cards[0]!.name).toBe('Mew ex');
});
test('pagination lock prevents duplicate requests and merges successive pages', async () => {
 const repo=new LocalCardCatalogRepository(demoCatalog); const service={search:jest.fn(repo.search.bind(repo))};
 const hook=await renderHook(()=>useCardSearch(service,{limit:2}));
 await waitFor(()=>expect(hook.result.current.loading).toBe(false));
 await act(()=>{hook.result.current.loadMore();hook.result.current.loadMore();});
 await waitFor(()=>expect(hook.result.current.result.cards).toHaveLength(4));
 expect(service.search).toHaveBeenCalledTimes(2);
 await act(()=>hook.result.current.loadMore());
 await waitFor(()=>expect(hook.result.current.result.cards).toHaveLength(6));
 expect(hook.result.current.result.hasMore).toBe(false);
});
test('storage failure renders an actionable error and retry recovers', async () => {
 const service={search:jest.fn().mockRejectedValueOnce(new Error('private SQL stack/token')).mockResolvedValue(result(0))};
 const hook=await renderHook(()=>useCardSearch(service,{}));
 await waitFor(()=>expect(hook.result.current.error).toBe('Não foi possível pesquisar no catálogo local. Tente novamente.'));
 await act(()=>hook.result.current.retry()); await waitFor(()=>expect(hook.result.current.result.cards).toHaveLength(1)); expect(hook.result.current.error).toBe('');
});
