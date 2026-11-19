import { cardArtwork, hasReferenceArtwork, localCardArtwork } from '../../official/services/card-artwork';
import { useLocalCatalog } from '../../search/hooks/use-local-catalog';
import { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BrickBadge, BrickButton, BrickCard, BrickEmptyState, BrickIconButton, BrickLoadingState, BrickModal, BrickPricePanel, PremiumIcon } from '../../../shared/ui/brick';
import { colors, typography } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { CatalogGrid, DemoFeedback, OfficialPage, ui } from '../../official/components/catalog';

export function ReferenceCardDetail() {
  const { id, offline } = useLocalSearchParams<{ id: string; offline?: string }>();
  const router = useRouter();
  const library = useLibrary();
  const { snapshot, loading, busy, changeQuantity, recordView } = library;
  const [tab, setTab] = useState('Detalhes');
  const [menu, setMenu] = useState(false);
  const [failed, setFailed] = useState(false);
  const catalog = useLocalCatalog();
  const card = catalog.cards.find(item => item.id === id);
  const remoteUnavailable = offline === '1' && (!card || !localCardArtwork(card));
  const linked = !!snapshot?.cards.some(item => item.id === id);
  const quantity = snapshot?.collection.find(item => item.cardId === id)?.quantity ?? 0;
  const favorite = snapshot?.favorites.includes(id) ?? false;
  const listed = library.watchlist?.includes(id) ?? false;
  useEffect(() => { setFailed(false); if (card && linked) recordView(card.id); }, [card?.id, linked]);
  function back() { if (router.canGoBack()) router.back(); else router.replace('/search'); }
  if (loading) return <OfficialPage><BrickLoadingState /></OfficialPage>;
  if (!card) return <OfficialPage><BrickIconButton icon="back" label="Voltar" onPress={back} /><BrickEmptyState title="Carta não encontrada." detail="Carregue o catálogo conectado ou volte à busca." action={<BrickButton label="Voltar à busca" onPress={() => router.replace('/search')} />} /></OfficialPage>;
  return <OfficialPage>
    <View style={ui.row}><BrickIconButton icon="back" label="Voltar" onPress={back} /><View style={{ flexDirection: 'row' }}><BrickIconButton icon="heart" label={favorite ? 'Remover dos favoritos' : 'Favoritar carta'} active={favorite} disabled={busy || !linked} onPress={() => library.toggleFavorite(card.id)} /><BrickIconButton icon="more" label="Opções da carta" onPress={() => setMenu(true)} /></View></View>
    <View style={{ gap: 20, alignItems: 'center' }}>
      <View style={{ width: '68%', maxWidth: 280, aspectRatio: 63 / 88, backgroundColor: colors.surface, borderRadius: 18, overflow: 'hidden' }}>{remoteUnavailable || failed ? <View style={{ flex: 1, padding: 12, justifyContent: 'center', alignItems: 'center', gap: 10 }}><PremiumIcon name="book" color={colors.textMuted} /><Text style={[ui.caption, { textAlign: 'center' }]}>{remoteUnavailable ? 'Modo offline: a imagem remota não será carregada.' : 'Imagem indisponível'}</Text></View> : <Image source={cardArtwork(card)} accessibilityLabel={`Carta ${card.name}`} resizeMode="contain" style={{ width: '100%', height: '100%' }} onError={() => setFailed(true)} />}</View>
      <BrickCard style={{ width: '100%', gap: 12 }}><Text accessibilityRole="header" style={{ ...typography.heading1, color: colors.text, fontSize: 25 }}>{card.name}</Text><Text style={{ ...typography.heading3, color: colors.textSecondary, fontSize: 20 }}>{card.number}</Text><View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><PremiumIcon name="collection" size={15} color={colors.textSecondary} /><Text style={[ui.caption, { flex: 1 }]}>{card.set}</Text></View><BrickBadge label={card.rarity} /></BrickCard>
    </View>
    {hasReferenceArtwork(card) && <Text style={ui.caption}>Imagem ilustrativa em inglês. O idioma do registro consta nos detalhes.</Text>}
    {catalog.demonstration && <BrickBadge label="Registro demonstrativo local" />}
    {!linked && <Text style={ui.caption}>Adicionar e favoritar exigem uma carta vinculada ao catálogo da conta.</Text>}
    <BrickPricePanel />
    <View style={{ flexDirection: 'row', gap: 10 }}><View style={{ flex: 2.2 }}><BrickButton label="Adicionar à coleção" loading={busy} icon={<PremiumIcon name="plus" size={16} color={colors.background} />} disabled={!linked || quantity >= 999} onPress={() => changeQuantity(card.id, 1)} /></View><View style={{ flex: 1 }}><BrickButton label={listed ? 'Na lista' : 'Lista'} secondary disabled={busy || !linked} icon={<PremiumIcon name="plus" size={16} />} onPress={() => library.toggleWatchlist?.(card.id)} /></View></View>
    <View style={{ flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}>{['Detalhes', 'Preços', 'Histórico', 'Variações'].map(value => <Pressable key={value} accessibilityRole="tab" accessibilityState={{ selected: value === tab }} onPress={() => setTab(value)} style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: tab === value ? colors.primary : 'transparent' }}><Text style={{ ...typography.caption, color: value === tab ? colors.text : colors.textSecondary, fontSize: 11 }}>{value}</Text></Pressable>)}</View>
    {tab === 'Detalhes' ? <View>{[['Número', card.number], ['Coleção', card.set], ['Raridade', card.rarity], ['Tipo', card.elementType ?? 'Não informado'], ['Idioma', card.language]].map(([label, value]) => <View key={label} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 16, paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: colors.borderSubtle }}><Text style={ui.caption}>{label}</Text><Text style={[ui.caption, { color: colors.text, textAlign: 'right', flex: 1 }]}>{value}</Text></View>)}</View> : tab === 'Preços' ? <BrickPricePanel /> : tab === 'Histórico' ? <BrickEmptyState title="Histórico indisponível" detail="Nenhuma fonte de histórico de preços está conectada." /> : <>{snapshot?.cards.some(item => item.name === card.name && item.id !== card.id) ? <CatalogGrid cards={snapshot.cards.filter(item => item.name === card.name && item.id !== card.id)} /> : <BrickEmptyState title="Nenhuma variação cadastrada" detail="O catálogo atual não informa outras versões desta carta." />}</>}
    <Text accessibilityLiveRegion="polite" style={ui.caption}>Na sua coleção: {quantity} {quantity === 1 ? 'cópia' : 'cópias'}</Text><DemoFeedback />
    <BrickModal visible={menu} title="Opções da carta" onClose={() => setMenu(false)}><BrickButton label="Ver favoritos" secondary onPress={() => { setMenu(false); router.push('/favorites'); }} />{quantity > 0 && <BrickButton label="Remover uma cópia" secondary disabled={busy} onPress={() => { changeQuantity(card.id, -1); setMenu(false); }} />}<BrickCard><Text style={ui.body}>Lista de interesse: {library.watchlist?.length ?? 0} cartas salvas nas preferências desta conta.</Text></BrickCard></BrickModal>
  </OfficialPage>;
}
