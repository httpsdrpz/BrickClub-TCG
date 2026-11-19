import { useState, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type TextInputProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, typography, spacing, radii, layout, borders } from '../../shared/ui/theme';
import { BrickEmptyState, BrickLoadingState, BrickButton, BrickCard, BrickInput } from '../../shared/ui/brick';
import type { Card } from './service';
export const color = { bg: colors.background, panel: colors.surface, line: colors.border, text: colors.text, muted: colors.textSecondary, orange: colors.primary };
export function Page({ children }: { children: ReactNode }) { const insets = useSafeAreaInsets(); return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.page, { paddingLeft: Math.max(24, insets.left), paddingRight: Math.max(24, insets.right), paddingBottom: Math.max(36, insets.bottom) }]}>{children}</ScrollView>; }
export function Title({ children }: { children: ReactNode }) { return <Text accessibilityRole="header" style={styles.title}>{children}</Text>; }
export function Eyebrow({ children }: { children: ReactNode }) { return <Text style={styles.eyebrow}>{children}</Text>; }
export function Copy({ children }: { children: ReactNode }) { return <Text style={styles.copy}>{children}</Text>; }
export const Panel = BrickCard;
export const Button = BrickButton;
export function Field(props: TextInputProps) { return <BrickInput {...props} />; }
export function Empty({ title, detail, loading = false }: { title: string; detail: string; loading?: boolean }) { return loading ? <View style={styles.empty}><BrickLoadingState label={title} /><Copy>{detail}</Copy></View> : <BrickEmptyState title={title} detail={detail} />; }
export function CardArt({ card }: { card: Card }) { const [failed, setFailed] = useState(false); return <View style={styles.art}>{failed ? <View style={styles.empty}><Text style={{ color: color.muted }}>Imagem indisponível</Text></View> : <Image source={{ uri: card.image }} accessibilityLabel={`Carta ${card.name}`} style={{ width: '100%', height: '100%' }} resizeMode="contain" onError={() => setFailed(true)} />}</View>; }
export function Tile({ card, quantity, onPress, compact, list = false }: { card: Card; quantity: number; onPress: () => void; compact?: boolean; list?: boolean }) { return <Pressable accessibilityRole="button" accessibilityLabel={`${card.name}, ${quantity} cópias, número ${card.number}`} onPress={onPress} style={({ pressed }) => ({ flex: 1, opacity: pressed ? .7 : 1, gap: 8, flexDirection: list ? 'row' : 'column', alignItems: list ? 'center' : undefined, minHeight: 44 })}><View style={{ width: list ? 72 : '100%', backgroundColor: colors.surfaceElevated, borderRadius: 16, padding: compact ? 8 : 12 }}><CardArt card={card} />{quantity > 0 && <View style={{ position: 'absolute', top: 8, right: 8, backgroundColor: color.text, borderRadius: 5, padding: 5 }}><Text style={{ color: color.bg, fontWeight: '800', fontSize: 11 }}>×{quantity}</Text></View>}</View><View style={{ flex: list ? 1 : undefined, gap: 4 }}><Text numberOfLines={1} style={{ color: color.text, fontWeight: '700', marginTop: 6 }}>{card.name}</Text><Text style={styles.small} numberOfLines={1}>{card.expansion} · #{card.number}</Text></View></Pressable>; }
export const styles = StyleSheet.create({
  page: { padding: spacing.large, gap: spacing.large, paddingBottom: spacing.extraLarge, maxWidth: layout.contentMaxWidth, width: '100%', alignSelf: 'center' },
  title: { color: color.text, ...typography.display },
  eyebrow: { ...typography.caption, color: color.orange, letterSpacing: 2.2 },
  copy: { ...typography.body, color: color.muted },
  panel: { backgroundColor: color.panel, borderColor: color.line, borderWidth: borders.thin, borderRadius: radii.large, padding: spacing.large, gap: spacing.medium },
  button: { backgroundColor: color.orange, borderRadius: radii.medium, padding: spacing.medium, minHeight: layout.touchTarget, alignItems: 'center', justifyContent: 'center' },
  field: { ...typography.body, color: color.text, backgroundColor: color.panel, borderColor: color.line, borderWidth: borders.thin, borderRadius: radii.medium, padding: spacing.medium, minHeight: layout.touchTarget },
  section: { color: color.text, ...typography.heading2 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.compact },
  small: { ...typography.caption, color: color.muted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.medium },
  art: { width: '100%', aspectRatio: .716, borderRadius: radii.small, overflow: 'hidden' },
  empty: { padding: spacing.large, gap: spacing.medium, alignItems: 'center' },
  error: { ...typography.body, color: colors.danger },
});

export { Button as BrickButton, Panel as BrickCard, Field as BrickInput, Empty as EmptyState, Tile as PokemonCardTile };
