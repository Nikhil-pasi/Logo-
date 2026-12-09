export interface BrandColor {
  name: string;
  hex: string;
  usage: string;
}

export interface VendorListing {
  id: string;
  code: string;
  nameLine1: string;
  nameLine2: string;
  fullName: string;
  service: string;
  city: string;
  rating: string;
  reviews: string;
  price: string;
}

export interface TimelinePhase {
  id: string;
  label: string;
  shortLabel: string;
  start: number;
  end: number;
  description: string;
  accent: 'cobalt' | 'amber' | 'navy';
}

export interface CustomLensCalibration {
  /** Horizontal offset of inner circular opening relative to image center (-0.25..0.25 of image width) */
  offsetX: number;
  /** Vertical offset of inner circular opening relative to image center (-0.25..0.25 of image height) */
  offsetY: number;
  /** Radius of inner circular opening relative to image height (0.15..0.48) */
  radiusRatio: number;
  /** Scale multiplier for the Q overlay in the 1080p stage (0.6..1.3) */
  scale: number;
}

export type AnimationVariant =
  | 'light'
  | 'powder-blue'
  | 'lavender-white'
  | 'sunset-peach'
  | 'dark'
  | 'mono';

export interface PalettePreset {
  id: AnimationVariant;
  label: string;
  shortLabel: string;
  bgHex: string;
  swatchBorder: string;
  description: string;
}

export interface PreparedCharacterMedia {
  media: HTMLImageElement | HTMLCanvasElement;
  isBadge: boolean;
}

export interface CustomAssets {
  standaloneQ: HTMLImageElement | null;
  standaloneQUrl: string | null;
  standaloneQName: string | null;
  standaloneQIsDefault: boolean;
  qRingOnly: HTMLCanvasElement | null;
  monoQ: HTMLCanvasElement | null;
  monoQRingOnly: HTMLCanvasElement | null;
  fullLockup: HTMLImageElement | HTMLCanvasElement | null;
  fullLockupUrl: string | null;
  fullLockupName: string | null;
  fullLockupIsDefault: boolean;
  darkLockup: HTMLCanvasElement | null;
  monoLockup: HTMLCanvasElement | null;
  characterImages: (PreparedCharacterMedia | null)[];
  characterImageUrls: (string | null)[];
  characterImageNames: (string | null)[];
  calibration: CustomLensCalibration;
}

export type WordmarkVersion = 'v1.1' | 'v1.2';

export interface RenderOptions {
  variant?: AnimationVariant;
  wordmarkVersion?: WordmarkVersion;
  showSafeArea?: boolean;
  customAssets?: CustomAssets;
}
