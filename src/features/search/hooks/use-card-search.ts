import { SearchInputError } from '../services/local-search';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { CardSearchQuery, CardSearchResult, CardSearchService } from '../types';
import { SEARCH_PAGE_SIZE } from '../services/local-search';

const empty: CardSearchResult = { cards: [], total: 0, hasMore: false, offset: 0, limit: SEARCH_PAGE_SIZE };
export function useCardSearch(service: CardSearchService | null, query: CardSearchQuery, blocked = false) {
  const [result, setResult] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  const loadLock = useRef(false);
  const controller = useRef<AbortController | undefined>(undefined);
  const serialized = JSON.stringify(query);
  useEffect(() => {
    const current = ++generation.current;
    controller.current?.abort(); controller.current = new AbortController();
    const signal = controller.current.signal;
    loadLock.current = false; setLoadingMore(false); setLoading(true); setError(''); setResult(empty);
    if (!service || blocked) return;
    const timer = setTimeout(() => {
      void service.search({ ...JSON.parse(serialized) as CardSearchQuery, offset: 0 }, signal).then(value => {
        if (current === generation.current && !signal.aborted) setResult(value);
      }).catch((failure: unknown) => {
        if (current === generation.current && !signal.aborted) setError(failure instanceof SearchInputError ? failure.message : 'Não foi possível pesquisar no catálogo local. Tente novamente.');
      }).finally(() => { if (current === generation.current && !signal.aborted) setLoading(false); });
    }, 200);
    return () => { clearTimeout(timer); controller.current?.abort(); };
  }, [service, serialized, blocked, revision]);
  const loadMore = useCallback(() => {
    if (!service || blocked || loading || loadLock.current || !result.hasMore || error) return;
    const current = generation.current;
    const signal = controller.current?.signal;
    loadLock.current = true; setLoadingMore(true);
    void service.search({ ...JSON.parse(serialized) as CardSearchQuery, offset: result.offset + result.cards.length }, signal).then(value => {
      if (current !== generation.current || signal?.aborted) return;
      setResult(previous => ({ ...value, offset: 0, cards: [...previous.cards, ...value.cards.filter(card => !previous.cards.some(item => item.id === card.id))] }));
    }).catch(() => { if (current === generation.current && !signal?.aborted) setError('Não foi possível carregar a próxima página. Tente novamente.'); })
      .finally(() => { if (current === generation.current) { loadLock.current = false; setLoadingMore(false); } });
  }, [service, serialized, blocked, loading, result, error]);
  return { result, loading, loadingMore, error, loadMore, retry: () => setRevision(value => value + 1) };
}
