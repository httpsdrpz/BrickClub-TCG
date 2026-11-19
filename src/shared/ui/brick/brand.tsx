import { Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { colors, spacing, typography } from '../theme';
import { resolveBrandRendition, type BrandLockup, type BrandResolution, type BrandVariant } from './brand-renditions';
export { approvedBrandRenditions, resolveBrandRendition } from './brand-renditions';
export type { BrandLockup, BrandResolution, BrandVariant } from './brand-renditions';

// Assign only approved, local PNG assets here. Never recreate the wordmark or star.
export const brandAssets: { logo?: ImageSourcePropType; star?: ImageSourcePropType } = {};

export function BrickLogo({ source, width = 170, height = 42, variant = 'white', resolution = 1024, lockup = 'tcg' }: { source?: ImageSourcePropType; width?: number; height?: number; variant?: BrandVariant; resolution?: BrandResolution; lockup?: Exclude<BrandLockup, 'symbol'> }) {
  const approved = source ?? resolveBrandRendition(lockup, variant, resolution) ?? (variant === 'white' ? brandAssets.logo : undefined);
  return approved ? <Image source={approved} resizeMode="contain" accessibilityLabel="BRICK CLUB®" style={{ width, maxWidth: '100%', height }} /> :
    <View style={{ maxWidth: width, minHeight: height, justifyContent: 'center' }}><Text style={{ ...typography.caption, color: colors.textSecondary }}>Logo original pendente</Text></View>;
}

export function BrickStar({ source, size = 32, variant = 'orange', resolution = 512 }: { source?: ImageSourcePropType; size?: number; color?: string; variant?: BrandVariant; resolution?: BrandResolution }) {
  // Retain the old color prop for compatibility; original artwork is never tinted.
  const approved = source ?? resolveBrandRendition('symbol', variant, resolution) ?? (variant === 'orange' ? brandAssets.star : undefined);
  return approved ? <Image source={approved} resizeMode="contain" accessible={false} style={{ width: size, height: size }} /> : null;
}

/** Visual splash composition; native splash activation awaits the approved PNG. */
export function BrickSplashScreen({ label = 'Seu universo TCG.' }: { label?: string }) {
  return <View style={styles.splash}>
    <BrickStar size={64} />
    <BrickLogo width={240} height={72} />
    <Text style={styles.caption}>{label}</Text>
  </View>;
}

const styles = StyleSheet.create({
  splash: { minHeight: 280, flexGrow: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.large, padding: spacing.large, backgroundColor: colors.background },
  caption: { ...typography.caption, color: colors.textSecondary },
});
