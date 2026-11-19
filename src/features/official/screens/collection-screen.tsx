import { useState } from 'react';
import { Text } from 'react-native';
import { useRouter } from 'expo-router';
import { BrickButton, BrickEmptyState, BrickLoadingState, BrickSearchBar } from '../../../shared/ui/brick';
import { useLibrary } from '../../library/provider';
import { emptyFilters, filterCards } from '../services/demo-repository';
import { CatalogGrid, CollectionHighlight, DemoFeedback, DemoNotice, FilterControls, OfficialPage, ScreenTitle, ui } from '../components/catalog';

export function OfficialCollection() {
  const router = useRouter();
  const { snapshot, loading } = useLibrary();
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [list, setList] = useState(false);
  const owned = snapshot?.cards.filter(card => snapshot.collection.some(item => item.cardId === card.id)) ?? [];
  const cards = filterCards(owned, filters);
  return <OfficialPage><DemoNotice /><ScreenTitle>Minha Coleção</ScreenTitle>
    <CollectionHighlight total={snapshot?.collection.reduce((sum, item) => sum + item.quantity, 0) ?? 0} unique={owned.length} />
    <BrickButton label="Adicionar carta" onPress={() => router.push('/search')} />
    <BrickButton label={`Favoritos (${snapshot?.favorites.length ?? 0})`} secondary onPress={() => router.push('/favorites')} />
    <BrickSearchBar accessibilityLabel="Filtrar coleção" placeholder="Buscar na coleção…" value={filters.query} onChangeText={query => setFilters(value => ({ ...value, query }))} onClear={() => setFilters(value => ({ ...value, query: '' }))} />
    <FilterControls cards={snapshot?.cards ?? []} filters={filters} onChange={setFilters} />
    <BrickButton label={list ? 'Visualizar em grid' : 'Visualizar em lista'} secondary onPress={() => setList(value => !value)} />
    {loading ? <BrickLoadingState label="Carregando coleção" /> : cards.length ? <CatalogGrid cards={cards} list={list} /> : <BrickEmptyState title={owned.length ? 'Nenhuma carta com estes filtros.' : 'Sua coleção começa com uma descoberta.'} detail={owned.length ? 'Ajuste a busca ou os filtros para reencontrar suas cartas.' : 'Explore o catálogo e adicione sua primeira carta.'} action={owned.length ? <BrickButton label="Limpar busca e filtros" secondary onPress={() => setFilters({ ...emptyFilters })} /> : <BrickButton label="Explorar cartas" onPress={() => router.push('/search')} />} />}
    <DemoFeedback /><Text style={ui.caption}>Nesta prévia, as alterações duram enquanto o aplicativo está aberto.</Text>
  </OfficialPage>;
}
