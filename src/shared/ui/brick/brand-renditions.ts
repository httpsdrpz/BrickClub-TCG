import type { ImageSourcePropType } from 'react-native';

export type BrandVariant = 'white' | 'black' | 'orange';
export type BrandResolution = 512 | 1024 | 2048;
export type BrandLockup = 'wordmark' | 'tcg' | 'symbol';
type Renditions = Partial<Record<BrandResolution, ImageSourcePropType>>;
type Variants = Partial<Record<BrandVariant, Renditions>>;

/** Populate only with exports from the approved vector master. No mockup crops. */
export const approvedBrandRenditions: Record<BrandLockup, Variants> = {
  wordmark: {}, tcg: {}, symbol: {},
};

export function resolveBrandRendition(lockup: BrandLockup, variant: BrandVariant, resolution: BrandResolution): ImageSourcePropType | undefined {
  const available = approvedBrandRenditions[lockup][variant];
  // Downscaling an approved larger rendition is safe; never upscale a smaller one.
  for (const size of [512, 1024, 2048] as const) {
    if (size >= resolution && available?.[size]) return available[size];
  }
  return undefined;
}
