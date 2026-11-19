import { cardArtwork } from '../../official/services/card-artwork';
import { MAX_SEARCH_TEXT, SearchInputError, searchLocalCards, searchSorts } from '../../search/services/local-search';
import type { CardSearchSort } from '../../search/types';
import { useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BrickGlassScene, BrickModal, BrickButton, BrickCardTile, BrickEmptyState, BrickFilterChip, BrickIconButton, BrickLoadingState, BrickSearchInput } from '../../../shared/ui/brick';
import { colors, typography } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { DemoFeedback, FilterControls, ui } from '../../official/components/catalog';
import { emptyFilters } from '../../official/services/demo-repository';

export function ReferenceCollection() {
  const { snapshot, loading, account, canSaveLocally, error } = useLibrary();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const [filters, setFilters] = useState({ ...emptyFilters });
  const [category, setCategory] = useState('Todas');
  const [list, setList] = useState(false);
  const [sort, setSort] = useState<CardSearchSort>('name_asc');
  const [sorting, setSorting] = useState(false);
  const owned = snapshot?.cards.filter(card => snapshot.collection.some(item => item.cardId === card.id)) ?? [];
  const categories = ['Todas', 'Pokémon', 'Treinador', ...([...new Set(owned.map(card => card.category ?? 'Outras'))].filter(value => !['Pokémon', 'Treinador'].includes(value)))];
  let filtered: ReturnType<typeof searchLocalCards> = [];
  let searchError = '';
  try {
    filtered = searchLocalCards(owned.filter(card => category === 'Todas' || (card.category ?? 'Outras') === category), { text: filters.query, setName: filters.set, rarity: filters.rarity, language: filters.language, sort });
  } catch (failure) {
    searchError = failure instanceof SearchInputError ? failure.message : 'Tente novamente ou limpe os filtros.';
  }
  const columns = list || fontScale >= 1.7 ? 1 : width >= 360 && fontScale < 1.3 ? 3 : 2;
  const header = <View style={{ gap: 20, paddingBottom: 22 }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}><Text accessibilityRole="header" style={{ ...typography.heading2, color: colors.text }}>Minha Coleção</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><BrickIconButton icon={list ? 'grid' : 'list'} label={list ? 'Visualizar em grid' : 'Visualizar em lista'} filled onPress={() => setList(value => !value)} /><BrickIconButton icon="market" label="Ordenar coleção" onPress={() => setSorting(true)} /><FilterControls compact cards={snapshot?.cards ?? []} filters={filters} onChange={setFilters} /></View></View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>{categories.map(value => <BrickFilterChip key={value} label={`${value} (${value === 'Todas' ? owned.length : owned.filter(card => (card.category ?? 'Outras') === value).length})`} selected={category === value} onPress={() => setCategory(value)} />)}</ScrollView>
    <BrickSearchInput accessibilityLabel="Filtrar coleção" placeholder="Buscar na coleção…" maxLength={MAX_SEARCH_TEXT} value={filters.query} onChangeText={query => setFilters(value => ({ ...value, query }))} onClear={() => setFilters(value => ({ ...value, query: '' }))} />
  </View>;
  return <BrickGlassScene><View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}><FlatList
    key={`${list}-${columns}`} data={filtered} numColumns={columns} keyExtractor={card => card.id}
    contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28, maxWidth: 900, width: '100%', alignSelf: 'center' }}
    columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined} initialNumToRender={12} maxToRenderPerBatch={12} windowSize={5}
    ListHeaderComponent={header}
    renderItem={({ item: card }) => <View style={{ flex: 1 / columns, marginBottom: 22 }}><BrickCardTile title={card.name} number={card.number} image={cardArtwork(card)} quantity={snapshot?.collection.find(item => item.cardId === card.id)?.quantity ?? 0} list={list} onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })} /></View>}
    ListEmptyComponent={loading ? <BrickLoadingState label="Carregando coleção" /> : error ? <DemoFeedback /> : searchError ? <BrickEmptyState title="Não foi possível filtrar a coleção." detail={searchError} action={<BrickButton label="Limpar busca e filtros" onPress={() => { setCategory('Todas'); setFilters({ ...emptyFilters }); }} />} /> : <BrickEmptyState title={owned.length ? 'Nenhuma carta com estes filtros.' : 'Sua coleção começa com uma descoberta.'} detail={account || canSaveLocally ? 'Explore o catálogo e salve sua primeira carta neste aparelho.' : 'Não foi possível acessar seu acervo local.'} action={<BrickButton label={owned.length ? 'Limpar filtros' : account || canSaveLocally ? 'Adicionar carta' : 'Abrir perfil'} onPress={() => { if (owned.length) { setCategory('Todas'); setFilters({ ...emptyFilters }); } else router.push(account || canSaveLocally ? '/search' : '/profile'); }} />} />}
    ListFooterComponent={<View style={{ gap: 14, paddingTop: 10 }}><Text style={ui.caption}>{snapshot?.collection.reduce((sum, item) => sum + item.quantity, 0) ?? 0} cópias · {owned.length} cartas únicas</Text><BrickButton label="Adicionar carta" onPress={() => router.push('/search')} /><BrickButton label={`Favoritos (${snapshot?.favorites.length ?? 0})`} secondary onPress={() => router.push('/favorites')} /><DemoFeedback /></View>}
  /><BrickModal visible={sorting} title="Ordenar coleção" onClose={() => setSorting(false)}>{searchSorts.map(item => <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={item.label} accessibilityState={{ checked: sort === item.value }} onPress={() => { setSort(item.value); setSorting(false); }} style={{ minHeight: 48, padding: 12, borderRadius: 12, backgroundColor: sort === item.value ? colors.surfaceElevated : colors.surface }}><Text style={{ ...typography.body, color: colors.text }}>{item.label}</Text></Pressable>)}</BrickModal></View></BrickGlassScene>;
}
