import { useMemo } from 'react';
import { useLibrary } from '../../library/provider';
import { demoCatalog } from '../../official/mocks/catalog';
import { LocalCardCatalogRepository } from '../services/local-search';

export function useLocalCatalog() {
  const library = useLibrary();
  const available = library.snapshot?.cards;
  return useMemo(() => {
    const demonstration = !!library.catalogDemonstration || !available?.length;
    const cards = available?.length ? available : demoCatalog;
    try { return { cards, demonstration, repository: new LocalCardCatalogRepository(cards), error: '' }; }
    catch { return { cards: [], demonstration, repository: null, error: 'O catálogo local está inválido. Não foi possível iniciar a busca.' }; }
  }, [available, library.catalogDemonstration]);
}
