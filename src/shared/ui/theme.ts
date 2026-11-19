import { Platform } from 'react-native';

export const colors = {
  background: '#0B0B0D', backgroundSecondary: '#101010', surface: '#19191C', surfaceElevated: '#242428',
  primary: '#FF6B00', primaryPressed: '#E65F00', text: '#FFFFFF',
  textSecondary: '#A1A1AA', textMuted: '#85858D', border: '#292929', borderSubtle: '#1C1C1C', success: '#22C55E', danger: '#FF453A',
} as const;
export const spacing = { none: 0, xs: 4, small: 8, compact: 12, medium: 16, large: 24, extraLarge: 32, huge: 48 } as const;
export const radii = { small: 8, medium: 12, large: 18, pill: 999 } as const;
// Fonts are bundled locally and loaded by the root layout.
// The approved wordmark remains a separate image, never rendered as text.
export const fontFamily = Platform.select({ default: 'Inter_400Regular' });
export const typography = {
  display: { fontFamily: 'ArchivoBlack_400Regular', fontSize: 32, lineHeight: 34, fontWeight: '400' },
  heading1: { fontFamily: 'Inter_700Bold', fontSize: 26, lineHeight: 32, fontWeight: '700' },
  heading2: { fontFamily: 'Inter_600SemiBold', fontSize: 22, lineHeight: 28, fontWeight: '600' },
  heading3: { fontFamily: 'Inter_600SemiBold', fontSize: 18, lineHeight: 24, fontWeight: '600' },
  body: { fontFamily, fontSize: 15, lineHeight: 23, fontWeight: '400' },
  caption: { fontFamily: 'Inter_500Medium', fontSize: 12, lineHeight: 17, fontWeight: '500' },
} as const;
export const borders = { thin: 1, focus: 2 } as const;
export const shadows = { elevated: { shadowColor: '#000000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12, elevation: 4 } } as const;
export const motion = { fast: 180, pulse: 650, scannerPulse: 1400 } as const;
export const opacity = { disabled: 0.5, pressed: 0.8, skeleton: 0.4 } as const;
export const layout = { touchTarget: 48, contentMaxWidth: 900, modalMaxWidth: 560 } as const;
export const theme = {
  color: { ...colors, accent: colors.primary, muted: colors.textSecondary },
  space: spacing, radii, typography, borders, shadows, motion, opacity, layout,
  radius: radii.large, type: { label: typography.caption.fontSize, body: typography.body.fontSize, title: typography.display.fontSize },
} as const;
