import { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { BrickButton, BrickCard, BrickEmptyState, BrickLoadingState } from '../../../shared/ui/brick';
import { spacing } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { DemoFeedback, DemoNotice, FavoriteButton, FutureQuote, OfficialPage, ScreenTitle, SectionTitle, ui } from '../components/catalog';

export function OfficialCardDetail() {
  const { id, offline } = useLocalSearchParams<{ id: string; offline?: string }>();
  const router = useRouter();
  const { snapshot, loading, changeQuantity, recordView } = useLibrary();
  const card = snapshot?.cards.find(item => item.id === id);
  const [imageFailed, setImageFailed] = useState(false);
  const quantity = snapshot?.collection.find(item => item.cardId === id)?.quantity ?? 0;
  useEffect(() => { setImageFailed(false); if (card) recordView(card.id); }, [card?.id]); // The identity changes only when opening another card.
  if (loading) return <OfficialPage><BrickLoadingState /></OfficialPage>;
  if (!card) return <OfficialPage><BrickEmptyState title="Carta não encontrada." detail="Esta carta não faz parte do catálogo demonstrativo." action={<BrickButton label="Voltar à busca" onPress={() => router.replace('/search')} />} /></OfficialPage>;
  return <OfficialPage><DemoNotice />
    <View style={{ width: '100%', maxWidth: 360, alignSelf: 'center' }}><BrickCard elevated>{imageFailed || offline === '1' ? <View style={{ minHeight: 300, justifyContent: 'center' }}><Text style={ui.body}>{offline === '1' ? 'Modo offline: a imagem remota não será carregada. Os detalhes estão disponíveis no catálogo local.' : 'Imagem indisponível. Os detalhes continuam disponíveis.'}</Text></View> : <Image source={{ uri: card.image }} accessibilityLabel={`Carta ${card.name}`} resizeMode="contain" style={{ width: '100%', aspectRatio: 0.716 }} onError={() => setImageFailed(true)} />}</BrickCard></View>
    <ScreenTitle>{card.name}</ScreenTitle><Text style={ui.body}>{card.number} · {card.set}</Text>
    <BrickButton label="Adicionar à coleção" disabled={quantity >= 999} onPress={() => changeQuantity(card.id, 1)} />
    <FavoriteButton cardId={card.id} />
    <Text accessibilityLiveRegion="polite" style={ui.body}>Na sua coleção: {quantity} {quantity === 1 ? 'cópia' : 'cópias'}</Text>
    {quantity > 0 && <BrickButton label="Remover uma cópia" secondary onPress={() => changeQuantity(card.id, -1)} />}
    <SectionTitle>Informações da carta</SectionTitle>
    <BrickCard>{[['Número', card.number], ['Coleção', card.set], ['Idioma', card.language], ['Raridade', card.rarity]].map(([label, value]) => <View key={label} style={ui.row}><Text style={ui.caption}>{label}</Text><Text style={[ui.body, { flexShrink: 1 }]}>{value}</Text></View>)}<Text style={ui.body}>{card.description}</Text></BrickCard>
    <FutureQuote />
    <DemoFeedback /><Text style={[ui.caption, { marginBottom: spacing.small }]}>Catálogo demonstrativo. As imagens remotas são referências em inglês e podem diferir do idioma selecionado.</Text>
  </OfficialPage>;
}
