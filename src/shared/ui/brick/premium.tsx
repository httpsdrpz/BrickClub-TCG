import { memo, useState, type ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View, type ImageSourcePropType, type TextInputProps } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors, radii, spacing, typography } from '../theme';
import { BrickCard } from './components';

const paths: Record<string, string> = {
  home: 'M3 10L12 3L21 10V21H15V14H9V21H3Z',
  scan: 'M8 3H5A2 2 0 003 5V8M16 3H19A2 2 0 0121 5V8M3 16V19A2 2 0 005 21H8M16 21H19A2 2 0 0021 19V16M8 9V15M12 8V16M16 9V15',
  collection: 'M12 3L2 8L12 13L22 8ZM3 12L12 17L21 12M3 16L12 21L21 16',
  book: 'M4 3H17A3 3 0 0120 6V21H7A3 3 0 014 18ZM4 18A3 3 0 017 15H20M8 3V15',
  market: 'M3 19L9 12L13 15L21 5M15 5H21V11',
  search: 'M16 16L21 21', back: 'M15 5L8 12L15 19', arrow: 'M4 12H20M14 6L20 12L14 18',
  bell: 'M5 16V10A7 7 0 0119 10V16L21 19H3ZM10 22H14',
  user: 'M4 22C4 13 20 13 20 22',
  grid: 'M3 3H9V9H3ZM15 3H21V9H15ZM3 15H9V21H3ZM15 15H21V21H15',
  list: 'M8 5H21M8 12H21M8 19H21M3 5H4M3 12H4M3 19H4',
  filter: 'M3 5H21M6 11H18M10 17H14',
  heart: 'M12 21L3 12C-2 5 6 0 12 7C18 0 26 5 21 12Z',
  plus: 'M12 4V20M4 12H20', camera: 'M3 7H7L9 4H15L17 7H21V21H3Z',
  gallery: 'M3 3H21V21H3ZM3 17L9 11L14 16L17 12L21 16',
  flash: 'M13 2L4 14H11L10 22L20 9H13Z', more: '', close: 'M5 5L19 19M19 5L5 19',
};
export function PremiumIcon({ name, color = colors.text, size = 23 }: { name: string; color?: string; size?: number }) {
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" accessible={false}>
    <Path d={paths[name] ?? paths.book} />
    {name === 'search' && <Circle cx="10" cy="10" r="7" />}
    {name === 'user' && <Circle cx="12" cy="7" r="4" />}
    {name === 'camera' && <Circle cx="12" cy="13" r="4" />}
    {name === 'gallery' && <Circle cx="8" cy="8" r="1.5" />}
    {name === 'more' && [5, 12, 19].map(cx => <Circle key={cx} cx={cx} cy="12" r="1" fill={color} />)}
  </Svg>;
}
export function BrickIconButton({ icon, label, onPress, active = false, disabled = false, filled = false }: { icon: string; label: string; onPress: () => void; active?: boolean; disabled?: boolean; filled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ selected: active, disabled }} disabled={disabled} onPress={onPress} style={({ pressed }) => [p.iconButton, filled && { backgroundColor: colors.surface }, pressed && { backgroundColor: colors.surfaceElevated }, disabled && { opacity: 0.4 }]}><PremiumIcon name={icon} color={active ? colors.primary : colors.text} /></Pressable>;
}
export function BrickSectionHeader({ title, action, onPress }: { title: string; action?: string; onPress?: () => void }) {
  return <View style={p.section}><Text accessibilityRole="header" style={p.sectionTitle}>{title}</Text>{action && <Pressable accessibilityRole="button" onPress={onPress} style={p.sectionAction}><Text style={p.caption}>{action}</Text><PremiumIcon name="arrow" size={15} color={colors.textSecondary} /></Pressable>}</View>;
}
export function BrickFilterChip({ label, selected = false, onPress }: { label: string; selected?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={({ pressed }) => [p.chip, selected && { borderColor: colors.primary }, pressed && { backgroundColor: colors.surfaceElevated }]}><Text style={[p.caption, { color: colors.text }]}>{label}</Text></Pressable>;
}
export function BrickSearchInput({ onClear, ...props }: TextInputProps & { onClear?: () => void }) {
  return <View style={p.search}><PremiumIcon name="search" size={20} color={colors.textSecondary} /><TextInput placeholderTextColor={colors.textSecondary} {...props} style={[p.searchText, props.style]} />{!!props.value && onClear && <BrickIconButton icon="close" label="Limpar busca" onPress={onClear} />}</View>;
}
export const BrickCardTile = memo(function BrickCardTile({ title, number, image, quantity, onPress, list = false }: { title: string; number: string; image: ImageSourcePropType; quantity: number; onPress: () => void; list?: boolean }) {
  const [failed, setFailed] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${quantity} ${quantity === 1 ? 'cópia' : 'cópias'}`} onPress={onPress} style={({ pressed }) => [p.tile, list && p.listTile, pressed && { opacity: 0.72 }]}>
    <View style={[p.art, list && { width: 64, alignSelf: 'flex-start' }]}>{failed ? <View style={p.artFallback}><PremiumIcon name="book" color={colors.textMuted} /><Text style={p.caption}>Sem imagem</Text></View> : <Image source={image} accessibilityLabel={`Carta ${title}`} resizeMode="contain" style={{ width: '100%', height: '100%' }} onError={() => setFailed(true)} />}{quantity > 0 && <View style={p.quantity}><Text style={p.quantityText}>{quantity}</Text></View>}</View>
    <View style={{ gap: 3, flex: list ? 1 : undefined }}><Text numberOfLines={1} style={p.tileTitle}>{title}</Text><Text numberOfLines={1} style={p.caption}>{number}</Text></View>
  </Pressable>;
});
export function BrickPricePanel({ title = 'Valor de mercado (BR)', compact = false }: { title?: string; compact?: boolean }) {
  // No reliable price/history exists in the current API contract.
  return <BrickCard><Text style={p.caption}>{title}</Text><Text style={[p.price, compact && { fontSize: 19 }]}>Cotação indisponível</Text><Text style={p.caption}>Aguardando uma fonte de preços confiável.</Text></BrickCard>;
}
export function HeaderRow({ title, left, right }: { title?: string; left?: ReactNode; right?: ReactNode }) {
  return <View style={p.header}>{left}<Text accessibilityRole="header" style={p.headerTitle}>{title}</Text>{right}</View>;
}
export const p = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 52, gap: 8 },
  headerTitle: { ...typography.heading3, flex: 1, color: colors.text },
  iconButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: radii.medium },
  section: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionTitle: { ...typography.heading3, fontSize: 17, color: colors.text },
  sectionAction: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  caption: { ...typography.caption, color: colors.textSecondary },
  chip: { borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 13, minHeight: 42, justifyContent: 'center' },
  search: { flexDirection: 'row', alignItems: 'center', paddingLeft: 14, paddingRight: 5, gap: 10, borderRadius: radii.medium, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.borderSubtle, minHeight: 48 },
  searchText: { ...typography.body, flex: 1, color: colors.text, minHeight: 46, paddingVertical: 10, paddingRight: spacing.small },
  tile: { gap: 8, width: '100%' }, listTile: { flexDirection: 'row', alignItems: 'center', gap: 16, padding: 10, backgroundColor: colors.surface, borderRadius: radii.medium },
  art: { width: '100%', aspectRatio: 63 / 88, borderRadius: 9, overflow: 'hidden', backgroundColor: colors.backgroundSecondary },
  artFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  quantity: { position: 'absolute', bottom: 5, right: 5, backgroundColor: '#080808', borderWidth: 1, borderColor: colors.border, borderRadius: 20, minWidth: 24, height: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  quantityText: { ...typography.caption, color: colors.text, fontFamily: 'Inter_700Bold' },
  tileTitle: { ...typography.caption, fontSize: 12, color: colors.text },
  price: { ...typography.heading2, fontSize: 22, color: colors.text },
});
