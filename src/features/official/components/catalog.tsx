import { cardArtwork } from '../services/card-artwork';
import { useRef, useState } from 'react';
import { Animated, Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BrickGlassScene, BrickBadge, BrickButton, BrickCard, BrickCardTile, BrickEmptyState, BrickIcon, BrickIconButton, BrickLoadingState, BrickModal, BrickStar, EntryAnimation, useReducedMotion } from '../../../shared/ui/brick';
import { borders, colors, layout, motion, radii, spacing, typography } from '../../../shared/ui/theme';
import { useLibrary } from '../../library/provider';
import { emptyFilters } from '../services/demo-repository';
import type { CatalogCard, CardFilters } from '../types';

export const ui = StyleSheet.create({
  page: { padding: 20, paddingTop: 10, gap: 20, width: '100%', maxWidth: layout.contentMaxWidth, alignSelf: 'center', paddingBottom: spacing.extraLarge },
  display: { ...typography.display, color: colors.text },
  heading: { ...typography.heading2, color: colors.text },
  subheading: { ...typography.heading3, color: colors.text },
  body: { ...typography.body, color: colors.textSecondary },
  caption: { ...typography.caption, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.compact },
  stack: { gap: spacing.medium },
  field: { gap: spacing.small },
});

export function OfficialPage({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return <BrickGlassScene><SafeAreaView edges={['top', 'left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}><ScrollView automaticallyAdjustKeyboardInsets keyboardShouldPersistTaps="handled" contentContainerStyle={[ui.page, { paddingBottom: Math.max(spacing.extraLarge, insets.bottom) }]}>{children}</ScrollView></SafeAreaView></BrickGlassScene>;
}

export function ScreenTitle({ children }: { children: React.ReactNode }) {
  return <Text accessibilityRole="header" style={ui.display}>{children}</Text>;
}
export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text accessibilityRole="header" style={ui.heading}>{children}</Text>;
}
export function DemoNotice() { return null; }
export function DemoFeedback() {
  const { error, message, reload } = useLibrary();
  return error ? <BrickCard><Text accessibilityRole="alert" style={{ ...typography.body, color: colors.danger }}>{error}</Text><BrickButton label="Tentar novamente" secondary onPress={reload} /></BrickCard> : message ? <Text accessibilityLiveRegion="polite" style={ui.caption}>{message}</Text> : null;
}

export function CatalogGrid({ cards, list = false }: { cards: readonly CatalogCard[]; list?: boolean }) {
  const router = useRouter();
  const { snapshot } = useLibrary();
  const { width, fontScale } = useWindowDimensions();
  const columns = list || fontScale >= 1.7 ? 1 : width >= 360 && fontScale < 1.3 ? 3 : 2;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -spacing.xs }}>{cards.map(card => {
    const quantity = snapshot?.collection.find(item => item.cardId === card.id)?.quantity ?? 0;
    const open = () => router.push({ pathname: '/card/[id]', params: { id: card.id } });
    return <EntryAnimation key={card.id} style={{ width: `${100 / columns}%`, padding: spacing.xs, marginBottom: spacing.small }}>
      {list ? <Pressable accessibilityRole="button" accessibilityLabel={`${card.name}, ${quantity} ${quantity === 1 ? 'cópia' : 'cópias'}`} onPress={open} style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: spacing.medium, borderWidth: borders.thin, borderColor: colors.border, borderRadius: radii.medium, padding: spacing.medium, backgroundColor: colors.surface }, pressed && { backgroundColor: colors.surfaceElevated }]}>
        <Image source={cardArtwork(card)} accessible={false} style={{ width: 64, height: 90, resizeMode: 'contain' }} />
        <View style={{ flex: 1, gap: spacing.xs }}><Text style={ui.subheading}>{card.name}</Text><Text style={ui.caption}>{card.number} · {card.set}</Text><Text style={ui.caption}>{quantity} cópias · {card.language}</Text></View>
      </Pressable> : <BrickCardTile title={card.name} number={card.number} image={cardArtwork(card)} quantity={quantity} onPress={open} />}
    </EntryAnimation>;
  })}</View>;
}

export function CatalogState({ cards, emptyTitle, emptyDetail, action }: { cards: readonly CatalogCard[]; emptyTitle: string; emptyDetail: string; action?: React.ReactNode }) {
  const { loading, error } = useLibrary();
  return loading ? <BrickLoadingState /> : error ? <DemoFeedback /> : cards.length ? <CatalogGrid cards={cards} /> : <BrickEmptyState title={emptyTitle} detail={emptyDetail} action={action} />;
}

export function FilterControls({ cards, filters, onChange, compact = false }: { cards: readonly CatalogCard[]; filters: CardFilters; onChange: (value: CardFilters) => void; compact?: boolean }) {
  const [visible, setVisible] = useState(false);
  const options: { key: 'set' | 'rarity' | 'language'; label: string; values: string[] }[] = [
    { key: 'set', label: 'Coleção', values: [...new Set(cards.map(card => card.set))] },
    { key: 'rarity', label: 'Raridade', values: [...new Set(cards.map(card => card.rarity))] },
    { key: 'language', label: 'Idioma da carta', values: [...new Set(cards.map(card => card.language))] },
  ];
  const active = [filters.set, filters.rarity, filters.language].filter(Boolean);
  return <View style={ui.stack}>
    {compact ? <BrickIconButton icon="filter" label="Filtros" filled onPress={() => setVisible(true)} /> : <BrickButton label={active.length ? `Filtros (${active.length})` : 'Filtros'} secondary onPress={() => setVisible(true)} />}
    {!!active.length && <View style={ui.row}>{active.map(value => <BrickBadge key={value} label={value} />)}</View>}
    <BrickModal visible={visible} title="Filtrar cartas" onClose={() => setVisible(false)}>
      {options.map(option => <View key={option.key} style={ui.stack}><Text accessibilityRole="header" style={ui.subheading}>{option.label}</Text><View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.small }}>{['', ...option.values].map(value => <Pressable key={value} accessibilityRole="radio" accessibilityLabel={`${option.label}: ${value || 'Todas'}`} accessibilityState={{ checked: filters[option.key] === value }} onPress={() => onChange({ ...filters, [option.key]: value })} style={({ pressed }) => ({ minHeight: layout.touchTarget, padding: spacing.compact, borderRadius: radii.small, borderWidth: borders.thin, borderColor: filters[option.key] === value ? colors.primary : colors.border, backgroundColor: pressed ? colors.border : colors.surfaceElevated, justifyContent: 'center' })}><Text style={{ ...typography.body, color: filters[option.key] === value ? colors.primary : colors.text }}>{value || 'Todas'}</Text></Pressable>)}</View></View>)}
      <BrickButton label="Limpar filtros" secondary onPress={() => onChange({ ...emptyFilters, query: filters.query })} />
      <BrickButton label="Aplicar filtros" onPress={() => setVisible(false)} />
    </BrickModal>
  </View>;
}

export function FavoriteButton({ cardId }: { cardId: string }) {
  const { snapshot, toggleFavorite } = useLibrary();
  const selected = snapshot?.favorites.includes(cardId) ?? false;
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  return <Animated.View style={{ transform: [{ scale }] }}><BrickButton label={selected ? 'Remover dos favoritos' : 'Favoritar carta'} secondary accessibilityState={{ selected }} icon={<BrickIcon name="favorite" color={selected ? colors.primary : colors.text} />} onPress={() => {
    toggleFavorite(cardId);
    if (!reduced) Animated.sequence([Animated.timing(scale, { toValue: 1.025, duration: motion.fast / 2, useNativeDriver: true }), Animated.timing(scale, { toValue: 1, duration: motion.fast, useNativeDriver: true })]).start();
  }} /></Animated.View>;
}

export function FutureQuote() {
  return <BrickCard><Text style={ui.caption}>REFERÊNCIA DE MERCADO</Text><Text style={ui.subheading}>Cotação indisponível</Text><Text style={ui.body}>Este espaço receberá preços quando uma fonte real estiver integrada.</Text></BrickCard>;
}

export function CollectionHighlight({ total, unique }: { total: number; unique: number }) {
  return <BrickCard elevated><View style={ui.row}><Text style={ui.subheading}>Seu acervo, sua história.</Text><BrickStar size={24} /></View><Text style={ui.display}>{total} {total === 1 ? 'carta' : 'cartas'}</Text><Text style={ui.body}>{unique} {unique === 1 ? 'carta única' : 'cartas únicas'} · nenhuma avaliação financeira estimada</Text></BrickCard>;
}
