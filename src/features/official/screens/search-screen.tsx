import { useEffect, useState } from 'react';
import { Text } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { BrickButton, BrickSearchBar } from '../../../shared/ui/brick';
import { useLibrary } from '../../library/provider';
import { emptyFilters, filterCards } from '../services/demo-repository';
import { CatalogState, DemoNotice, FilterControls, OfficialPage, ScreenTitle, ui } from '../components/catalog';

export function OfficialSearch() {
  const { q } = useLocalSearchParams<{ q?: string }>();
  const [filters, setFilters] = useState({ ...emptyFilters, query: q ?? '' });
  const { snapshot } = useLibrary();
  useEffect(() => { setFilters(value => ({ ...value, query: q ?? '' })); }, [q]);
  const cards = filterCards(snapshot?.cards ?? [], filters);
  return <OfficialPage><DemoNotice /><ScreenTitle>Encontre sua próxima carta.</ScreenTitle>
    <Text style={ui.body}>Busque por nome, coleção ou número completo, como 199/193.</Text>
    <BrickSearchBar value={filters.query} onChangeText={query => setFilters(value => ({ ...value, query }))} onClear={() => setFilters(value => ({ ...value, query: '' }))} />
    <FilterControls cards={snapshot?.cards ?? []} filters={filters} onChange={setFilters} />
    <Text accessibilityLiveRegion="polite" style={ui.caption}>{cards.length} resultados · catálogo demonstrativo</Text>
    <CatalogState cards={cards} emptyTitle="Nenhuma carta encontrada." emptyDetail="Experimente outro nome, número ou ajuste os filtros." action={<BrickButton label="Limpar busca e filtros" secondary onPress={() => setFilters({ ...emptyFilters })} />} />
  </OfficialPage>;
}
