import { localCardArtwork } from '../../official/services/card-artwork';
import { memo, useEffect, useRef, useState } from 'react';
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BrickGlassScene, BrickGlassCard, BrickBadge, BrickButton, BrickEmptyState, BrickLogo, BrickLoadingState, BrickModal, BrickSearchInput, PremiumIcon } from '../../../shared/ui/brick';
import { typography, radii } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import type { CatalogCard } from '../../official/types';
import { useLocalCatalog } from '../hooks/use-local-catalog';
import { useCardSearch } from '../hooks/use-card-search';
import { MAX_SEARCH_TEXT, searchSorts } from '../services/local-search';
import { searchHistory } from '../services/search-history';
import type { CardSearchQuery } from '../types';

const palette = { background: '#0B0B0D', card: '#19191C', accent: '#FF6B00', text: '#FFFFFF', secondary: '#A1A1AA', border: '#333337' };
const SearchCard = memo(function SearchCard({ card, quantity, favorite, onPress }: { card: CatalogCard; quantity: number; favorite: boolean; onPress: () => void }) {
  const [failed, setFailed] = useState(false);
  const localImage = localCardArtwork(card);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${card.name}, ${quantity} ${quantity === 1 ? 'cópia' : 'cópias'}`} accessibilityHint={`${card.number}, ${card.set}, ${card.rarity}, ${card.language}. Abrir detalhes.`} onPress={onPress} style={({ pressed }) => [s.result, pressed && { opacity: 0.7 }]}>
    <BrickGlassCard style={{ padding: 0, borderRadius: 12 }}><View style={s.art}>{localImage && !failed ? <Image source={localImage} accessibilityLabel={`Carta ${card.name}`} resizeMode="contain" style={{ width: '100%', height: '100%' }} onError={() => setFailed(true)} /> : <View style={s.imageMissing}><PremiumIcon name="book" color={palette.secondary} /><Text style={[s.caption, { textAlign: 'center', fontSize: 10 }]}>Imagem não instalada</Text></View>}</View></BrickGlassCard>
    <Text style={s.name}>{card.name}</Text><Text style={s.caption}>#{card.number}</Text><Text style={s.caption}>{card.set}{card.setId ? ` · ${card.setId}` : ''}</Text><Text style={s.caption}>{card.rarity} · {card.language}</Text>
    {quantity > 0 && <Text style={s.owned}>Possui {quantity} {quantity === 1 ? 'cópia' : 'cópias'}</Text>}{favorite && <Text style={s.owned}>Favorita</Text>}
  </Pressable>;
});

export function BrickSearchScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const router = useRouter();
  const library = useLibrary();
  const catalog = useLocalCatalog();
  const [query, setQuery] = useState<CardSearchQuery>({ text: typeof params.q === 'string' ? params.q : '', sort: 'relevance' });
  const [modal, setModal] = useState<'filters' | 'sort' | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [historyError, setHistoryError] = useState('');
  const scope = library.account?.id ?? 'local-guest';
  const activeScope = useRef(scope); activeScope.current = scope;
  const search = useCardSearch(catalog.repository, query, library.loading);
  const { width, fontScale } = useWindowDimensions();
  const columns = fontScale >= 1.8 ? 1 : width >= 390 && fontScale < 1.3 ? 3 : 2;
  const facets = catalog.repository?.facets();
  const count = [query.setId || query.setName, query.language, query.rarity, query.cardType, query.series].filter(Boolean).length;
  useEffect(() => { setQuery(value => ({ ...value, text: typeof params.q === 'string' ? params.q : '' })); }, [params.q]);
  useEffect(() => {
    let active = true; setHistory([]); setHistoryError('');
    void searchHistory.read(scope).then(value => { if (active) setHistory(value); }).catch(() => { if (active) setHistoryError('Histórico local indisponível. A busca continua funcionando.'); });
    return () => { active = false; };
  }, [scope]);
  async function remember() {
    const term = query.text?.trim(); if (!term) return;
    try { await searchHistory.remember(scope, term); const value = await searchHistory.read(scope); if (activeScope.current === scope) { setHistory(value); setHistoryError(''); } }
    catch { if (activeScope.current === scope) setHistoryError('Não foi possível salvar o histórico local.'); }
  }
  function clearFilters() { setQuery(value => ({ text: value.text, sort: value.sort })); }
  const sections: { label: string; field: 'setName' | 'language' | 'rarity' | 'cardType' | 'series'; values: string[] }[] = [
    { label: 'Coleção', field: 'setName', values: [...new Set(facets?.sets.map(set => set.name) ?? [])] },
    { label: 'Idioma da carta', field: 'language', values: facets?.languages ?? [] },
    { label: 'Raridade', field: 'rarity', values: facets?.rarities ?? [] },
    { label: 'Tipo', field: 'cardType', values: facets?.cardTypes ?? [] },
    { label: 'Série', field: 'series', values: facets?.series ?? [] },
  ];
  const error = catalog.error || search.error;
  const header = <View style={s.stack}>
    <BrickLogo /><Text accessibilityRole="header" style={s.heading}>Encontre sua próxima carta.</Text>
    <BrickSearchInput accessibilityLabel="Buscar cartas" placeholder="Nome, número, coleção ou ID…" maxLength={MAX_SEARCH_TEXT} value={query.text ?? ''} onChangeText={text => setQuery(value => ({ ...value, text }))} onClear={() => setQuery(value => ({ ...value, text: '' }))} returnKeyType="search" onSubmitEditing={() => void remember()} selectionColor={palette.accent} />
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      <Pressable accessibilityRole="button" accessibilityLabel={count ? `Filtros (${count})` : 'Filtros'} onPress={() => setModal('filters')} style={[s.chip, count > 0 && s.selected]}><Text style={s.chipLabel}>Filtros{count ? ` (${count})` : ''}</Text></Pressable>
      {sections.map(section => <Pressable key={section.field} accessibilityRole="button" accessibilityLabel={section.values.length ? section.label : `${section.label} (sem dados)`} disabled={!section.values.length} onPress={() => setModal('filters')} style={[s.chip, !!query[section.field] && s.selected, !section.values.length && { opacity: 0.5 }]}><Text style={s.chipLabel}>{query[section.field] || section.label}{!section.values.length ? ' · sem dados' : ''}</Text></Pressable>)}
      <Pressable accessibilityRole="button" accessibilityLabel="Ordenar resultados" onPress={() => setModal('sort')} style={s.chip}><Text style={s.chipLabel}>{searchSorts.find(item => item.value === query.sort)?.label ?? 'Mais relevantes'}</Text></Pressable>
    </ScrollView>
    {catalog.demonstration ? <View style={{gap:6}}><BrickBadge label="CATÁLOGO DEMONSTRATIVO LOCAL" /><Text style={s.caption}>Artes ilustrativas em inglês. Confira o idioma de cada registro.</Text></View> : <Text style={s.caption}>Catálogo armazenado no aparelho · busca sem HTTP</Text>}
    <Text accessibilityLiveRegion="polite" style={s.caption}>{search.loading || library.loading ? 'Pesquisando no catálogo local…' : `${search.result.total} resultados · ${count} filtros ativos`}</Text>
    {!query.text?.trim() && history.length > 0 && <View style={s.stack}><Text style={s.subheading}>Pesquisas recentes</Text><ScrollView horizontal contentContainerStyle={{ gap: 8 }}>{history.map(term => <Pressable accessibilityRole="button" accessibilityLabel={`Pesquisar novamente: ${term}`} key={term} style={s.chip} onPress={() => setQuery(value => ({ ...value, text: term }))}><Text style={s.chipLabel}>{term}</Text></Pressable>)}</ScrollView><BrickButton label="Limpar histórico" secondary onPress={() => { void searchHistory.clear(scope).then(() => { if (activeScope.current === scope) setHistory([]); }).catch(() => setHistoryError('Não foi possível limpar o histórico.')); }} /></View>}
    {!!historyError && <Text style={s.caption}>{historyError}</Text>}
  </View>;
  return <BrickGlassScene><SafeAreaView edges={['top', 'left', 'right']} style={s.screen}>
    <FlatList key={columns} data={search.loading || error || library.loading ? [] : search.result.cards} numColumns={columns} keyExtractor={card => card.id}
      contentContainerStyle={s.content} columnWrapperStyle={columns > 1 ? { gap: 12 } : undefined} ListHeaderComponent={header}
      initialNumToRender={12} maxToRenderPerBatch={12} windowSize={5} keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => <View style={{ flex: 1 / columns, marginBottom: 16 }}><SearchCard card={item} quantity={library.snapshot?.collection.find(entry => entry.cardId === item.id)?.quantity ?? 0} favorite={library.snapshot?.favorites.includes(item.id) ?? false} onPress={() => { void remember(); router.push({ pathname: '/card/[id]', params: { id: item.id, offline: '1' } }); }} /></View>}
      onEndReached={search.loadMore} onEndReachedThreshold={0.4}
      ListEmptyComponent={error ? <View style={s.stack}><Text accessibilityRole="alert" style={s.chipLabel}>{error}</Text><BrickButton label="Tentar busca novamente" secondary onPress={search.retry} /></View> : search.loading || library.loading ? <BrickLoadingState label="Pesquisando cartas locais" /> : <BrickEmptyState title="Nenhuma carta encontrada no catálogo local." detail="Revise o texto ou os filtros. Ausência neste catálogo não significa que a carta não existe no Pokémon TCG." action={<BrickButton label="Limpar busca e filtros" secondary onPress={() => setQuery({ text: '', sort: query.sort })} />} />}
      ListFooterComponent={search.loadingMore ? <BrickLoadingState label="Carregando mais resultados locais" /> : search.result.hasMore && !search.loading && !error ? <BrickButton label="Carregar mais resultados" secondary onPress={search.loadMore} /> : undefined}
    />
    <BrickModal visible={modal !== null} title={modal === 'sort' ? 'Ordenar resultados' : 'Filtrar cartas'} onClose={() => setModal(null)}>
      {modal === 'sort' ? searchSorts.map(item => <Pressable key={item.value} accessibilityRole="radio" accessibilityLabel={item.label} accessibilityState={{ checked: query.sort === item.value }} style={[s.chip, query.sort === item.value && s.selected]} onPress={() => { setQuery(value => ({ ...value, sort: item.value })); setModal(null); }}><Text style={s.chipLabel}>{item.label}</Text></Pressable>) : <>{sections.map(section => <View key={section.field} style={s.stack}><Text accessibilityRole="header" style={s.subheading}>{section.label}</Text>{section.values.length ? <View style={s.options}>{['', ...section.values].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${section.label}: ${value || 'Todas'}`} accessibilityState={{ checked: (query[section.field] ?? '') === value }} style={[s.chip, (query[section.field] ?? '') === value && s.selected]} onPress={() => setQuery(current => ({ ...current, [section.field]: value || undefined, ...(section.field === 'setName' ? { setId: undefined } : {}) }))}><Text style={s.chipLabel}>{value || 'Todas'}</Text></Pressable>)}</View> : <Text style={s.caption}>Sem dados no catálogo instalado.</Text>}</View>)}<BrickButton label="Limpar filtros" secondary onPress={clearFilters} /><BrickButton label="Aplicar filtros" onPress={() => setModal(null)} /></>}
    </BrickModal>
  </SafeAreaView></BrickGlassScene>;
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.background }, content: { padding: 20, paddingBottom: 32, maxWidth: 900, width: '100%', alignSelf: 'center' },
  heading: { ...typography.heading2, color: palette.text }, subheading: { ...typography.heading3, color: palette.text },
  stack: { gap: 14, marginBottom: 16 }, options: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, borderColor: palette.border, borderRadius: radii.small, backgroundColor: palette.card, justifyContent: 'center' },
  selected: { borderColor: palette.accent }, chipLabel: { ...typography.body, color: palette.text }, caption: { ...typography.caption, color: palette.secondary },
  result: { padding: 10, borderRadius: radii.medium, backgroundColor: palette.card, gap: 5, borderWidth: 1, borderColor: palette.border },
  art: { width: '100%', aspectRatio: 63 / 88, borderRadius: radii.small, overflow: 'hidden', backgroundColor: palette.background, marginBottom: 5 },
  imageMissing: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 6 },
  name: { ...typography.body, fontFamily: 'Inter_700Bold', color: palette.text }, owned: { ...typography.caption, color: palette.accent },
});
