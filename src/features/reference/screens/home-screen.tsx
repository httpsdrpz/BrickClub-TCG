import { cardArtwork } from '../../official/services/card-artwork';
import { useState } from 'react';
import { Image, ImageBackground, Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { BrickGlassHeader, BrickButton, BrickCard, BrickEmptyState, BrickIconButton, BrickLogo, BrickModal, BrickPricePanel, BrickSearchInput, BrickSectionHeader, PremiumIcon } from '../../../shared/ui/brick';
import { colors, radii, spacing, typography } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { CatalogGrid, DemoFeedback, OfficialPage, ui } from '../../official/components/catalog';
import heroArtwork from '../../../../assets/reference/hero-pokeball.png';

export function ReferenceHome() {
  const router = useRouter();
  const { snapshot, account, canSaveLocally, catalogDemonstration, displayName } = useLibrary();
  const [query, setQuery] = useState('');
  const [notice, setNotice] = useState<'notifications' | 'binder' | null>(null);
  const owned = snapshot?.cards.filter(card => snapshot.collection.some(item => item.cardId === card.id)) ?? [];
  const total = snapshot?.collection.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const recent = (snapshot?.recent ?? []).flatMap(id => snapshot?.cards.find(card => card.id === id) ?? []);
  const search = () => router.push({ pathname: '/search', params: { q: query.trim() } });
  const actions = [
    { label: 'Scanner', icon: 'scan', run: () => router.push('/scanner') },
    { label: 'Coleção', icon: 'collection', run: () => router.push('/collection') },
    { label: 'Preços', icon: 'market', run: () => router.push('/search') },
    { label: 'Binder', icon: 'book', run: () => setNotice('binder') },
  ];
  return <OfficialPage>
    <BrickGlassHeader><BrickLogo /><View style={{ flexDirection: 'row', alignItems: 'center' }}><BrickIconButton icon="bell" label="Notificações" onPress={() => setNotice('notifications')} /><Pressable accessibilityRole="button" accessibilityLabel="Abrir perfil" onPress={() => router.push('/profile')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surfaceElevated, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.border }}><Text style={{ ...typography.caption, color: colors.text }}>{account ? displayName.slice(0, 1).toUpperCase() : 'BC'}</Text></Pressable></View></BrickGlassHeader>
    <Text style={ui.caption}>Olá, {displayName}. Encontre, identifique e organize suas cartas.</Text>
    <View style={{ minHeight: 205, aspectRatio: 1.7, overflow: 'hidden', borderRadius: radii.large, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: colors.backgroundSecondary }}>
      <ImageBackground source={heroArtwork} resizeMode="cover" style={{ position: 'absolute', right: 0, top: 0, width: '49%', height: '100%', opacity: 0.7 }} />
      <View style={{ position: 'absolute', top: 0, left: 0, width: '64%', height: '100%', backgroundColor: 'rgba(8,8,8,0.78)' }} />
      <View style={{ padding: 23, flex: 1, justifyContent: 'center', gap: 12 }}><Text accessibilityRole="header" style={{ fontFamily: 'ArchivoBlack_400Regular', fontSize: 25, lineHeight: 26, color: colors.text, fontStyle: 'italic', letterSpacing: -0.6 }}>ESCANEIE,{ '\n' }IDENTIFIQUE{ '\n' }E COLECIONE.</Text><Text style={{ ...typography.caption, color: colors.textSecondary, maxWidth: '70%', lineHeight: 17 }}>Captura e identificação assistida.{ '\n' }Seu acervo, sempre com você.</Text></View>
      <Pressable accessibilityRole="button" accessibilityLabel="Escanear carta" onPress={() => router.push('/scanner')} style={({ pressed }) => ({ position: 'absolute', bottom: 17, right: 15, width: 42, height: 42, backgroundColor: pressed ? colors.primaryPressed : colors.primary, borderRadius: 10, justifyContent: 'center', alignItems: 'center' })}><PremiumIcon name="arrow" size={20} color={colors.background} /></Pressable>
    </View>
    <View style={{ flexDirection: 'row', gap: 12 }}>{actions.map(action => <Pressable key={action.label} accessibilityRole="button" accessibilityLabel={action.label} onPress={action.run} style={({ pressed }) => ({ flex: 1, minHeight: 88, borderRadius: 15, borderWidth: 1, borderColor: colors.borderSubtle, backgroundColor: pressed ? colors.surfaceElevated : colors.surface, alignItems: 'center', justifyContent: 'center', gap: 11 })}><PremiumIcon name={action.icon} size={27} /><Text style={{ ...typography.caption, color: colors.text, fontSize: 11 }}>{action.label}</Text></Pressable>)}</View>
    <BrickCard><BrickSectionHeader title="Minha Coleção" action="Ver tudo" onPress={() => router.push('/collection')} />
      {owned.length ? <View style={{ flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>{owned.slice(0, 3).map(card => <Pressable key={card.id} accessibilityRole="button" accessibilityLabel={`Abrir ${card.name}`} onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })} style={{ flex: 1, aspectRatio: 63 / 88 }}><Image source={cardArtwork(card)} resizeMode="contain" style={{ width: '100%', height: '100%', borderRadius: 7 }} /></Pressable>)}<View style={{ flex: 1, minHeight: 86, backgroundColor: colors.surfaceElevated, borderRadius: 12, justifyContent: 'center', alignItems: 'center' }}><Text style={{ ...typography.heading1, color: colors.text }}>{total}</Text><Text style={ui.caption}>cartas</Text></View></View> : <View style={{ gap: 12 }}><Text style={ui.caption}>{canSaveLocally || account ? 'Adicione sua primeira carta. Seu acervo fica salvo neste aparelho.' : 'Seu acervo ainda não está disponível.'}</Text><BrickButton label={canSaveLocally || account ? 'Explorar cartas' : 'Abrir perfil'} secondary onPress={() => router.push(canSaveLocally || account ? '/search' : '/profile')} /></View>}
    </BrickCard>
    {catalogDemonstration && <Text style={ui.caption}>Catálogo demonstrativo · coleção local no aparelho</Text>}
    <BrickPricePanel title="Valor estimado" compact />
    <BrickSectionHeader title="Explorar Cartas" action="Ver catálogo" onPress={() => router.push('/search')} />
    <BrickSearchInput accessibilityLabel="Buscar cartas" placeholder="Buscar carta, número ou coleção…" value={query} onChangeText={setQuery} onClear={() => setQuery('')} onSubmitEditing={search} />
    <BrickButton label="Buscar no catálogo" secondary onPress={search} />
    {snapshot?.cards.length ? <CatalogGrid cards={snapshot.cards.slice(0, 3)} /> : <BrickEmptyState title="Catálogo conectado" detail="O catálogo será carregado ao conectar sua conta." />}
    {recent.length > 0 && <><BrickSectionHeader title="Acessadas recentemente" /><ScrollView horizontal contentContainerStyle={{ gap: spacing.medium }}>{recent.map(card => <Pressable key={card.id} accessibilityLabel={`Ver ${card.name}`} onPress={() => router.push({ pathname: '/card/[id]', params: { id: card.id } })}><Image source={cardArtwork(card)} style={{ width: 76, height: 106 }} resizeMode="contain" /></Pressable>)}</ScrollView></>}
    <DemoFeedback /><BrickButton label="Sobre o aplicativo" secondary onPress={() => router.push('/about')} />
    <BrickModal visible={notice !== null} title={notice === 'binder' ? 'Binder' : 'Notificações'} onClose={() => setNotice(null)}><Text style={ui.body}>{notice === 'binder' ? 'O serviço de binders ainda não está disponível. Sua coleção e favoritos continuam acessíveis.' : 'Não há serviço de notificações conectado nesta versão.'}</Text>{notice === 'binder' && <BrickButton label="Ver minha coleção" onPress={() => { setNotice(null); router.push('/collection'); }} />}</BrickModal>
  </OfficialPage>;
}
