import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrickButton, BrickCard, BrickEmptyState, BrickIcon, BrickStar } from '../../../shared/ui/brick';
import { colors } from '../../../shared/ui/theme';
import { useState } from 'react';
import { BrickSearchBar } from '../../../shared/ui/brick';
import { useLibrary } from '../../library/provider';
import { CatalogGrid, CatalogState, CollectionHighlight, DemoNotice, OfficialPage, ScreenTitle, SectionTitle, ui } from '../components/catalog';

export function OfficialHome() {
  const router = useRouter();
  const { snapshot } = useLibrary();
  const [query, setQuery] = useState('');
  const recent = (snapshot?.recent ?? []).flatMap(id => snapshot?.cards.find(card => card.id === id) ?? []);
  const search = () => router.push({ pathname: '/search', params: { q: query.trim() } });
  return <OfficialPage>
    <DemoNotice />
    <Text style={ui.caption}>Bem-vindo ao clube.</Text>
    <ScreenTitle>Sua coleção, em um só lugar.</ScreenTitle>
    <BrickSearchBar value={query} onChangeText={setQuery} onClear={() => setQuery('')} onSubmitEditing={search} />
    <BrickButton label="Buscar no catálogo" secondary onPress={search} />
    <BrickCard elevated>
      <View style={ui.row}><BrickIcon name="camera" color={colors.primary} size={32} /><BrickStar size={32} /></View>
      <Text style={ui.heading}>A próxima descoberta está nas suas mãos.</Text>
      <Text style={ui.body}>Conheça o scanner e encontre sua carta pelo nome ou número.</Text>
      <BrickButton label="Escanear carta" onPress={() => router.push('/scanner')} />
    </BrickCard>
    <SectionTitle>Minha Coleção</SectionTitle>
    <CollectionHighlight total={snapshot?.collection.reduce((sum, item) => sum + item.quantity, 0) ?? 0} unique={snapshot?.collection.length ?? 0} />
    <BrickButton label="Ver minha coleção" secondary onPress={() => router.push('/collection')} />
    <SectionTitle>Explorar Cartas</SectionTitle>
    <CatalogState cards={snapshot?.cards.slice(0, 4) ?? []} emptyTitle="Seu próximo achado" emptyDetail="O catálogo de demonstração está sendo preparado." />
    <BrickButton label="Explorar todas as cartas" secondary onPress={() => router.push('/search')} />
    <SectionTitle>Acessadas recentemente</SectionTitle>
    {recent.length ? <CatalogGrid cards={recent} /> : <BrickEmptyState title="Toda descoberta tem um começo." detail="As cartas que você abrir aparecerão aqui." />}
    <BrickButton label="Sobre o aplicativo" secondary onPress={() => router.push('/about')} />
  </OfficialPage>;
}
