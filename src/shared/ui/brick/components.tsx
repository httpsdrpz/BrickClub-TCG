import { BrickGlassSurface, BrickGlassCard, BrickGlassButton, BrickGlassNavigation, brickSelectionFeedback } from './glass';
import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, findNodeHandle, Image, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ImageSourcePropType, type PressableProps, type TextInputProps, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, spacing as space, radii, typography as type, borders, layout, opacity } from '../theme';
import { BrickStar, brandAssets } from './brand';
import { BrickIcon, LoadingSkeleton, useReducedMotion } from './core';

type Status = 'default' | 'error' | 'success';
const statusColor = (status: Status) => status === 'error' ? colors.danger : status === 'success' ? colors.success : colors.border;

export type BrickButtonProps = Omit<PressableProps, 'children' | 'style'> & { label: string; loading?: boolean; secondary?: boolean; status?: Status; icon?: ReactNode };
export function BrickButton({ label, loading = false, disabled = false, secondary = false, status = 'default', icon, ...props }: BrickButtonProps) {
  return <BrickGlassButton label={label} loading={loading} disabled={disabled} secondary={secondary} status={status} icon={icon} {...props} />;
}

export function BrickCard({ elevated = false, style, ...props }: ViewProps & { elevated?: boolean }) {
  return <BrickGlassCard {...props} style={[elevated && { backgroundColor: colors.surfaceElevated }, style]} />;
}

export type BrickInputProps = TextInputProps & { label?: string; message?: string; status?: Status };
export function BrickInput({ label, message, status = 'default', style, editable = true, accessibilityLabel, ...props }: BrickInputProps) {
  const [focused, setFocused] = useState(false);
  return <View style={{ gap: space.small }}>{label && <Text style={s.caption}>{label}</Text>}
    <TextInput {...props} editable={editable} accessibilityLabel={accessibilityLabel ?? label} accessibilityHint={[props.accessibilityHint, message].filter(Boolean).join('. ') || undefined} accessibilityState={{ ...props.accessibilityState, disabled: !editable }} placeholderTextColor={colors.textSecondary} selectionColor={colors.primary}
      onFocus={event => { setFocused(true); props.onFocus?.(event); }} onBlur={event => { setFocused(false); props.onBlur?.(event); }}
      style={[s.input, { borderColor: status === 'default' && focused ? colors.primary : statusColor(status) }, !editable && s.disabled, style]} />
    {message && <Text accessibilityRole={status === 'error' ? 'alert' : undefined} accessibilityLiveRegion="polite" style={[s.caption, { color: status === 'default' ? colors.textSecondary : statusColor(status) }]}>{message}</Text>}
  </View>;
}

export function BrickSearchBar({ onClear, ...props }: BrickInputProps & { onClear?: () => void }) {
  return <View style={{ gap: space.small }}><BrickInput placeholder="Buscar carta, número ou set…" accessibilityLabel="Buscar cartas" returnKeyType="search" autoCorrect={false} {...props} />
    {!!props.value && onClear && <BrickButton label="Limpar busca" secondary disabled={props.editable === false} onPress={onClear} />}</View>;
}

export function BrickEmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <View style={s.state}><BrickStar /><Text accessibilityRole="header" style={s.heading}>{title}</Text><Text style={s.body}>{detail}</Text>{action}</View>;
}

export function BrickLoadingState({ label = 'Carregando cartas' }: { label?: string }) {
  return <View style={{ gap: space.medium }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: space.small }}><BrickStar size={24} /><Text accessibilityLiveRegion="polite" style={s.caption}>{label}</Text></View><LoadingSkeleton /></View>;
}

export function BrickCardPreview({ title, subtitle, source, quantity = 0, onPress, disabled = false, loading = false, highlighted = false }: { title: string; subtitle?: string; source?: ImageSourcePropType; quantity?: number; onPress?: () => void; disabled?: boolean; loading?: boolean; highlighted?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [source]);
  const copies = `${quantity} ${quantity === 1 ? 'cópia' : 'cópias'}`;
  const content = <><View style={s.art}>{loading ? <BrickLoadingState /> : source && !failed ? <Image source={source} resizeMode="contain" accessibilityLabel={`Carta ${title}`} onError={() => setFailed(true)} style={{ width: '100%', height: '100%' }} /> : <Text style={s.caption}>Imagem indisponível</Text>}</View><Text style={s.heading}>{title}</Text>{subtitle && <Text style={s.caption}>{subtitle}</Text>}{quantity > 0 && <Text style={s.caption}>{copies}</Text>}{highlighted && <BrickStar size={20} />}</>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={`${title}, ${copies}`} accessibilityState={{ disabled: disabled || loading, busy: loading }} disabled={disabled || loading} onPress={onPress} style={({ pressed }) => [s.card, pressed && { opacity: 0.8 }, disabled && s.disabled]}>{content}</Pressable> : <BrickCard>{content}</BrickCard>;
}

export interface BrickNavigationItem { key: string; label: string; icon?: ReactNode; disabled?: boolean; scanner?: boolean; accessibilityLabel?: string }
export function BrickBottomNavigation({ items, selected, onSelect, onLongPress }: { items: readonly BrickNavigationItem[]; selected: string; onSelect: (key: string) => void; onLongPress?: (key: string) => void }) {
  const insets = useSafeAreaInsets();
  return <View style={{ paddingTop: 8, paddingLeft: insets.left + 12, paddingRight: insets.right + 12, paddingBottom: Math.max(insets.bottom, space.small), backgroundColor: colors.background }}><BrickGlassNavigation>{items.map(item => <Pressable key={item.key} accessibilityRole="tab" accessibilityLabel={item.accessibilityLabel ?? item.label} accessibilityState={{ selected: selected === item.key, disabled: !!item.disabled }} disabled={item.disabled} onPress={() => { brickSelectionFeedback(); onSelect(item.key); }} onLongPress={() => onLongPress?.(item.key)} style={({ pressed }) => [s.tab, pressed && { backgroundColor: colors.surfaceElevated }, item.disabled && s.disabled]}>
    {item.scanner ? <View style={[s.scannerEmblem, { backgroundColor: colors.primary }, !!brandAssets.star && { backgroundColor: colors.surfaceElevated }]}>{brandAssets.star ? <BrickStar size={28} /> : <BrickIcon name="camera" color={colors.background} size={28} />}</View> : item.icon ?? <BrickIcon name={item.key} color={selected === item.key ? colors.primary : colors.textSecondary} />}
    <Text numberOfLines={1} style={{ ...type.caption, fontSize: 10, color: selected === item.key ? colors.primary : colors.textSecondary }}>{item.label}</Text></Pressable>)}</BrickGlassNavigation></View>;
}

export function BrickModal({ visible, title, children, onClose }: { visible: boolean; title: string; children: ReactNode; onClose: () => void }) {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const titleRef = useRef<ComponentRef<typeof Text>>(null);
  function focusTitle() {
    const node = findNodeHandle(titleRef.current ?? undefined);
    if (typeof node === 'number') AccessibilityInfo.setAccessibilityFocus(node);
  }
  return <Modal testID="brick-modal" visible={visible} transparent animationType={reduced ? 'none' : 'fade'} onShow={focusTitle} onRequestClose={onClose} onAccessibilityEscape={onClose} statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={[s.overlay, { paddingTop: insets.top + space.medium, paddingBottom: insets.bottom + space.medium }]}>
      <BrickGlassSurface accessibilityViewIsModal importantForAccessibility="yes" style={s.dialog}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.medium, padding: space.large }}><Text ref={titleRef} accessibilityRole="header" style={s.heading}>{title}</Text>{children}<BrickButton label="Fechar" secondary onPress={onClose} /></ScrollView></BrickGlassSurface>
    </KeyboardAvoidingView>
  </Modal>;
}

const s = StyleSheet.create({
  button: { minHeight: layout.touchTarget, padding: space.compact, borderRadius: radii.medium, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.small },
  secondary: { backgroundColor: colors.surfaceElevated, borderWidth: borders.thin, borderColor: colors.border }, disabled: { opacity: opacity.disabled },
  card: { backgroundColor: colors.surface, borderWidth: borders.thin, borderColor: colors.borderSubtle, padding: space.medium, borderRadius: radii.large, gap: space.compact },
  input: { ...type.body, color: colors.text, backgroundColor: colors.surface, borderWidth: borders.focus, borderRadius: radii.medium, padding: space.medium, minHeight: layout.touchTarget },
  caption: { ...type.caption, color: colors.textSecondary }, body: { ...type.body, color: colors.textSecondary }, heading: { ...type.heading3, color: colors.text },
  state: { padding: space.large, gap: space.medium, alignItems: 'center' },
  art: { width: '100%', aspectRatio: 0.716, borderRadius: radii.small, backgroundColor: colors.surfaceElevated, justifyContent: 'center', alignItems: 'center', overflow: 'hidden' },
  navigation: { flexDirection: 'row', flexWrap: 'wrap', borderTopWidth: borders.thin, borderTopColor: colors.border, backgroundColor: colors.background, paddingTop: space.small },
  scannerEmblem: { width: 42, height: 42, borderRadius: 12, backgroundColor: colors.surface, borderWidth: borders.thin, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' },
  tab: { flex: 1, minWidth: 52, minHeight: 52, alignItems: 'center', justifyContent: 'center', padding: space.small, gap: space.xs },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', paddingHorizontal: space.medium },
  dialog: { maxHeight: '100%', width: '100%', maxWidth: layout.modalMaxWidth, alignSelf: 'center', backgroundColor: colors.surface, borderRadius: radii.large, borderWidth: borders.thin, borderColor: colors.border },
});

export const BrickGlassModal = BrickModal;
