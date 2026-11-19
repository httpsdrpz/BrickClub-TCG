import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, AppState, Platform, Pressable, StyleSheet, Text, View, type PressableProps, type ViewProps } from 'react-native';
import { BlurTargetView, BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { useFocusEffect } from 'expo-router';
import { colors, spacing, typography } from '../theme';
import { useReducedMotion } from './core';

type Scene = ComponentRef<typeof View>;
const GlassContext = createContext<{ target: React.RefObject<Scene | null> | null; attach?: (scene: Scene | null) => () => void; opaque: boolean; reduced: boolean }>({ target: null, opaque: true, reduced: true });
const GlassDepthContext = createContext(0);
export function BrickGlassProvider({ children }: { children: ReactNode }) {
  const [scene, setScene] = useState<Scene | null>(null); const reducedMotion = useReducedMotion();
  const [foreground,setForeground]=useState(AppState.currentState==='active');
  useEffect(()=>{const sub=AppState.addEventListener('change',state=>setForeground(state==='active'));return()=>sub.remove();},[]);
  const target = useMemo(() => scene ? {current: scene} : null, [scene]);
  const attach = useCallback((next: Scene | null) => {
    setScene(next);
    return () => setScene(current => current === next ? null : current);
  }, []);
  const [opaque, setOpaque] = useState(true);
  useEffect(() => {
    if (Platform.OS === 'web' || typeof AccessibilityInfo.isReduceTransparencyEnabled !== 'function') return;
    let active = true; let changed = false;
    void AccessibilityInfo.isReduceTransparencyEnabled().then(value => { if (active && !changed) setOpaque(value); }).catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', value => { changed = true; setOpaque(value); });
    return () => { active = false; sub.remove(); };
  }, []);
  const value = useMemo(() => ({ target, attach, opaque:opaque||!foreground, reduced:reducedMotion||!foreground }), [target, attach, opaque, reducedMotion, foreground]);
  return <GlassContext.Provider value={value}>{children}</GlassContext.Provider>;
}
/** The Android navigation blurs this focused scene, never its own surface. */
export function BrickGlassScene({ children, style, ...props }: ViewProps) {
  const ref = useRef<Scene>(null); const { attach } = useContext(GlassContext);
  useFocusEffect(useCallback(() => {
    return attach?.(ref.current);
  }, [attach]));
  return <BlurTargetView ref={ref} {...props} style={[{ flex: 1 }, style]}>{children}</BlurTargetView>;
}
export function BrickGlassSurface({ children, style, allowAndroidBlur = false, effect = 'blur', ...props }: ViewProps & { allowAndroidBlur?: boolean; effect?: 'blur'|'tint' }) {
  const { target, opaque } = useContext(GlassContext);
  const depth=useContext(GlassDepthContext);
  const blur = effect==='blur' && depth===0 && !opaque && (Platform.OS === 'ios' || (Platform.OS === 'android' && allowAndroidBlur && !!target));
  return <View {...props} style={[g.surface, !opaque&&{backgroundColor:'transparent'}, style]}>
    {blur && <BlurView testID="brick-native-blur" accessible={false} pointerEvents="none" intensity={40} tint="systemChromeMaterialDark" blurTarget={target ?? undefined} blurMethod={allowAndroidBlur ? 'dimezisBlurViewSdk31Plus' : 'none'} style={StyleSheet.absoluteFill} />}
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: blur ? 'rgba(25,25,28,0.76)' : opaque ? colors.surface : 'rgba(25,25,28,0.94)' }]} />
    <View pointerEvents="none" style={g.reflection} /><GlassDepthContext.Provider value={depth+1}>{children}</GlassDepthContext.Provider>
  </View>;
}
export function BrickGlassCard({ style, ...props }: ViewProps) { return <BrickGlassSurface {...props} effect="tint" style={[g.card, style]} />; }
export function BrickGlassHeader({ style, ...props }: ViewProps) { return <BrickGlassSurface {...props} style={[g.header, style]} />; }
export function BrickGlassNavigation({ style, ...props }: ViewProps) { return <BrickGlassSurface {...props} allowAndroidBlur style={[g.navigation, style]} />; }
export function brickSelectionFeedback() {
  if (Platform.OS === 'android' || Platform.OS === 'ios') void Haptics.selectionAsync().catch(() => {});
}
type GlassButtonProps = Omit<PressableProps, 'children' | 'style'> & { label: string; loading?: boolean; secondary?: boolean; status?: 'default' | 'error' | 'success'; icon?: ReactNode };
export function BrickGlassButton({ label, loading = false, disabled = false, secondary = false, status = 'default', icon, onPress, onPressIn, onPressOut, ...props }: GlassButtonProps) {
  const { reduced } = useContext(GlassContext); const scale = useRef(new Animated.Value(1)).current;
  const blocked = disabled || loading;
  function feedback(value: number) { if (reduced) scale.setValue(1); else Animated.spring(scale, { toValue: value, useNativeDriver: true, speed: 35, bounciness: 0 }).start(); }
  useEffect(()=>{if(reduced){scale.stopAnimation();scale.setValue(1);}},[reduced,scale]);
  useEffect(() => () => scale.stopAnimation(), [scale]);
  return <Animated.View style={{ transform: [{scale}] }}><Pressable {...props} accessibilityRole="button" accessibilityLabel={props.accessibilityLabel ?? label} accessibilityState={{ ...props.accessibilityState, disabled: blocked, busy: loading }} disabled={blocked}
    onPressIn={event => { feedback(0.98); onPressIn?.(event); }} onPressOut={event => { feedback(1); onPressOut?.(event); }} onPress={event => { brickSelectionFeedback(); onPress?.(event); }}
    style={({pressed}) => [g.button, secondary && g.secondary, status !== 'default' && { borderWidth: 1, borderColor: status === 'error' ? colors.danger : colors.success }, pressed && { opacity: 0.8 }, blocked && { opacity: 0.5 }]}>
    {secondary && <View pointerEvents="none" style={g.reflection} />}{icon}<Text style={[typography.body, { color: secondary ? colors.text : colors.background, fontFamily:'Inter_700Bold', textAlign:'center',flexShrink:1 }]}>{loading ? 'Aguarde…' : label}</Text>
  </Pressable></Animated.View>;
}
const g=StyleSheet.create({
  surface:{backgroundColor:colors.surface,borderWidth:1,borderColor:'rgba(255,255,255,0.10)',borderRadius:20,overflow:'hidden'},
  reflection:{position:'absolute',top:0,left:18,right:18,height:1,backgroundColor:'rgba(255,255,255,0.16)'},
  card:{padding:spacing.medium,gap:spacing.compact}, header:{padding:12,minHeight:64,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12},
  navigation:{borderRadius:28,flexDirection:'row',alignItems:'center',padding:6},
  button:{minHeight:50,padding:14,borderRadius:16,backgroundColor:colors.primary,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:8,overflow:'hidden'},
  secondary:{backgroundColor:colors.surfaceElevated,borderWidth:1,borderColor:'rgba(255,255,255,0.10)'},
});
