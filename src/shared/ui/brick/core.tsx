import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Pressable, Text, View, type ViewStyle } from 'react-native';
import Svg, { Path, Circle } from 'react-native-svg';
import { colors, spacing, radii, typography, motion, opacity as opacityTokens } from '../theme';

export { BrickStar, BrickLogo, BrickSplashScreen, brandAssets } from './brand';
import { BrickStar, BrickLogo } from './brand';
export function BrickHeader({ title, action, showStar = false }: { title?: string; action?: React.ReactNode; showStar?: boolean }) { return <View style={{ paddingVertical: spacing.small, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.medium }}><View style={{ flex: 1, gap: spacing.small }}><BrickLogo />{title && <Text accessibilityRole="header" style={{ ...typography.heading3, color: colors.text }}>{title}</Text>}</View>{showStar && <BrickStar size={24} />}{action}</View>; }
export function BrickBadge({ label, status = 'default' }: { label: string; status?: 'default' | 'error' | 'success' }) { return <View style={{ alignSelf: 'flex-start', backgroundColor: colors.surfaceElevated, paddingHorizontal: spacing.compact, paddingVertical: spacing.small, borderRadius: radii.small }}><Text style={{ ...typography.caption, color: status === 'error' ? colors.danger : status === 'success' ? colors.success : colors.textSecondary }}>{label}</Text></View>; }
export function PriceDisplay() { return <View style={{ gap: 8 }}><Text style={{ color: colors.textSecondary, fontSize: 12 }}>PREÇO DE MERCADO</Text><Text style={{ color: colors.text, fontSize: 24, fontWeight: '700' }}>Preço indisponível</Text><Text style={{ color: colors.textSecondary, lineHeight: 20 }}>A fonte atual não fornece cotações confiáveis.</Text></View>; }
export function useReducedMotion() {
  const [reduced, setReduced] = useState(true);
  useEffect(() => { let active = true; let changed = false; void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (active && !changed) setReduced(value); }).catch(() => { /* Keep motion disabled if the preference cannot be read. */ }); const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', value => { changed = true; setReduced(value); }); return () => { active = false; sub.remove(); }; }, []);
  return reduced;
}
export function LoadingSkeleton() {
  const opacity = useRef(new Animated.Value(1)).current; const reduced = useReducedMotion();
  useEffect(() => { if (reduced) { opacity.setValue(1); return; } const animation = Animated.loop(Animated.sequence([Animated.timing(opacity, { toValue: opacityTokens.skeleton, duration: motion.pulse, useNativeDriver: true, isInteraction: false }), Animated.timing(opacity, { toValue: 1, duration: motion.pulse, useNativeDriver: true, isInteraction: false })])); animation.start(); return () => { animation.stop(); opacity.setValue(1); }; }, [opacity, reduced]);
  return <Animated.View accessibilityLabel="Carregando cartas" accessibilityRole="progressbar" style={{ opacity, width: '100%', flexDirection: 'row', gap: 12 }}>{[0, 1, 2].map(n => <View key={n} style={{ flex: 1, gap: 12 }}><View style={{ aspectRatio: .716, backgroundColor: colors.surfaceElevated, borderRadius: 16 }} /><View style={{ height: 12, backgroundColor: colors.surfaceElevated, borderRadius: 4 }} /></View>)}</Animated.View>;
}
export function ScannerButton({ onPress, disabled = false, label = 'Abrir scanner', pulse = false }: { onPress: () => void; disabled?: boolean; label?: string; pulse?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current; const reduced = useReducedMotion();
  useEffect(() => { if (!pulse || reduced || disabled) { scale.setValue(1); return; } const animation = Animated.loop(Animated.sequence([Animated.timing(scale, { toValue: 1.04, duration: motion.scannerPulse, useNativeDriver: true, isInteraction: false }), Animated.timing(scale, { toValue: 1, duration: motion.scannerPulse, useNativeDriver: true, isInteraction: false })])); animation.start(); return () => { animation.stop(); scale.setValue(1); }; }, [pulse, reduced, disabled, scale]);
  return <Animated.View style={{ transform: [{ scale }] }}><Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled }} onPress={onPress} disabled={disabled} style={({ pressed }) => ({ width: 72, height: 72, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', borderWidth: 4, borderColor: colors.background, backgroundColor: pressed ? colors.primaryPressed : colors.primary, opacity: disabled ? opacityTokens.disabled : 1 })}><BrickIcon name="scanner" color={colors.text} size={30} /></Pressable></Animated.View>;
}
export function BrickIcon({ name, color = colors.textSecondary, size = 24 }: { name: string; color?: string; size?: number }) {
  const paths: Record<string, string> = { index: 'M3 10L12 3L21 10V21H15V14H9V21H3Z', collection: 'M4 3H16V18H4ZM8 7H20V22H8', search: 'M16 16L21 21', settings: 'M3 6H7M11 6H21M3 12H13M17 12H21M3 18H5M9 18H21', favorite: 'M12 21L3 12C-2 5 6 0 12 7C18 0 26 5 21 12Z', profile: 'M4 22C4 13 20 13 20 22', sets: 'M3 4H21V9H3ZM3 13H10V21H3ZM14 13H21V21H14', camera: 'M3 7H7L9 4H15L17 7H21V21H3Z', scanner: 'M3 7H7L9 4H15L17 7H21V21H3Z' };
  paths.flash = 'M13 2L4 14H11L10 22L20 9H13Z';
  return <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" accessible={false}><Path d={paths[name] || paths.search} />{name === 'search' && <Circle cx="10" cy="10" r="7" />}{name === 'settings' && <><Circle cx="9" cy="6" r="2" /><Circle cx="15" cy="12" r="2" /><Circle cx="7" cy="18" r="2" /></>}{name === 'profile' && <Circle cx="12" cy="7" r="4" />}{(name === 'camera' || name === 'scanner') && <Circle cx="12" cy="13" r="4" />}</Svg>;
}
export function EntryAnimation({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  const opacity = useRef(new Animated.Value(1)).current; const reduced = useReducedMotion();
  useEffect(() => { if (reduced) { opacity.setValue(1); return; } opacity.setValue(0); const animation = Animated.timing(opacity, { toValue: 1, duration: motion.fast, useNativeDriver: true, isInteraction: false }); animation.start(); return () => animation.stop(); }, [reduced, opacity]);
  return <Animated.View style={[style, { opacity }]}>{children}</Animated.View>;
}
