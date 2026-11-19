import { Animated, StyleSheet, View } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { colors } from '../../../shared/ui/theme';
import { useReducedMotion } from '../../../shared/ui/brick/core';

export function ScannerFrame({ active = true }: { active?: boolean }) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const height = Math.min(size.height * 0.82, size.width * 0.86 * 88 / 63);
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(0.5)).current;
  useEffect(() => {
    if (reduced || !active) { progress.setValue(0.5); return; }
    const loop = Animated.loop(Animated.sequence([Animated.timing(progress, { toValue: 1, duration: 1800, useNativeDriver: true, isInteraction: false }), Animated.timing(progress, { toValue: 0, duration: 1800, useNativeDriver: true, isInteraction: false })]));
    loop.start(); return () => loop.stop();
  }, [progress, reduced, active]);
  return <View pointerEvents="none" style={styles.container} onLayout={({ nativeEvent: { layout } }) => setSize(previous => previous.width === layout.width && previous.height === layout.height ? previous : { width: layout.width, height: layout.height })}><View style={{ height, width: height * 63 / 88 }}>
    {[0, 1, 2, 3].map(index => <View key={index} style={[styles.corner, {
      top: index < 2 ? 0 : undefined, bottom: index >= 2 ? 0 : undefined,
      left: index % 2 === 0 ? 0 : undefined, right: index % 2 === 1 ? 0 : undefined,
      borderTopWidth: index < 2 ? 2 : 0, borderBottomWidth: index >= 2 ? 2 : 0,
      borderLeftWidth: index % 2 === 0 ? 2 : 0, borderRightWidth: index % 2 === 1 ? 2 : 0,
    }]} />)}
    <Animated.View style={{ position: 'absolute', left: -20, right: -20, top: 0, height: 2, backgroundColor: colors.primary, shadowColor: colors.primary, shadowOpacity: 1, shadowRadius: 8, transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [0, height] }) }] }} />
  </View></View>;
}
const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', width: 32, height: 32, borderColor: colors.text, borderRadius: 8 },
});
