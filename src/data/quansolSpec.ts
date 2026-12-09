import {
  AnimationVariant,
  BrandColor,
  CustomLensCalibration,
  PalettePreset,
  TimelinePhase,
  VendorListing,
} from '../types/animation';

export const STAGE_WIDTH = 1920;
export const STAGE_HEIGHT = 1080;
export const TOTAL_DURATION = 7.0;
export const TARGET_FPS = 60;
export const TOTAL_FRAMES = Math.round(TOTAL_DURATION * TARGET_FPS); // 420

const assetUrl = (relPath: string): string =>
  `${import.meta.env.BASE_URL}${relPath.replace(/^\/+/, '')}`;

export const SUPPLIED_ASSETS = {
  standaloneQ: assetUrl('assets/aistudio/quansol-q-standalone-transparent_c80d5698.png'),
  appIcon: assetUrl('assets/aistudio/quansol-app-icon-transparent-canvas_a587effd.png'),
  fullLockup: assetUrl('assets/aistudio/Gemini_Generated_Image_z5kjf8z5kjf8z5kj_ccedb274.png'),
  variationsSheet: assetUrl('assets/aistudio/Designing_three_vector_logo_vari__5e0dd0f9_753b9801.png'),
} as const;

export const CHARACTER_PORTRAIT_URLS = [
  assetUrl('src/assets/images/cleaner_pro_brush_1796839408642.jpg'),
  assetUrl('src/assets/images/cleaner_pro_squeegee_1796839409532.jpg'),
  assetUrl('src/assets/images/cleaner_pro_spray_1796839409960.jpg'),
  assetUrl('src/assets/images/cleaner_pro_sprayer_clean_1796839438378.jpg'),
] as const;

export const BRAND_HEX = {
  cobalt: '#1C52D6',
  amber: '#FFB700',
  slate: '#64748B',
  ice: '#E2E8F0',
  navy: '#1E293B',
  midnight: '#0D1427',
  powderBlue: '#EBF3FF',
  lavenderWhite: '#F5F3FF',
  sunsetPeach: '#FFF0E5',
  white: '#FFFFFF',
} as const;

export const PALETTE_PRESETS: PalettePreset[] = [
  {
    id: 'light',
    label: 'Pure White',
    shortLabel: 'White',
    bgHex: BRAND_HEX.white,
    swatchBorder: '#CBD5E1',
    description: 'Primary pure white #FFFFFF brand canvas',
  },
  {
    id: 'powder-blue',
    label: 'Powder Blue',
    shortLabel: 'Powder Blue',
    bgHex: BRAND_HEX.powderBlue,
    swatchBorder: '#BFDBFE',
    description: 'Airy sunlit powder blue #EBF3FF paired with Cobalt & Amber',
  },
  {
    id: 'lavender-white',
    label: 'Soft Lavender White',
    shortLabel: 'Lavender White',
    bgHex: BRAND_HEX.lavenderWhite,
    swatchBorder: '#DDD6FE',
    description: 'Refined soft lavender white #F5F3FF modern consumer backdrop',
  },
  {
    id: 'sunset-peach',
    label: 'Warm Sunset Peach',
    shortLabel: 'Sunset Peach',
    bgHex: BRAND_HEX.sunsetPeach,
    swatchBorder: '#FED7AA',
    description: 'Warm solar sunset peach #FFF0E5 contrasting crisp Cobalt',
  },
  {
    id: 'dark',
    label: 'Dark Midnight',
    shortLabel: 'Dark',
    bgHex: BRAND_HEX.midnight,
    swatchBorder: '#334155',
    description: 'Official dark-background variation #0D1427 (Panel 02)',
  },
  {
    id: 'mono',
    label: 'One-Color',
    shortLabel: 'One-Color',
    bgHex: BRAND_HEX.white,
    swatchBorder: '#1C52D6',
    description: 'Monochrome Cobalt single-color lockup (Panel 03)',
  },
];

export function getPalettePreset(variant: AnimationVariant): PalettePreset {
  return PALETTE_PRESETS.find((p) => p.id === variant) ?? PALETTE_PRESETS[0];
}

export const BRAND_COLORS: BrandColor[] = [
  { name: 'Cobalt', hex: BRAND_HEX.cobalt, usage: 'Primary Q mark, four-cell dividers, vendor profile rim & info band, quanSol wordmark' },
  { name: 'Amber', hex: BRAND_HEX.amber, usage: 'Q stem tip, four-point star inside "o", rating star accent' },
  { name: 'Powder Blue', hex: BRAND_HEX.powderBlue, usage: 'Airy sunlit powder-blue stage background option' },
  { name: 'Soft Lavender White', hex: BRAND_HEX.lavenderWhite, usage: 'Refined soft lavender-white stage background option' },
  { name: 'Warm Sunset Peach', hex: BRAND_HEX.sunsetPeach, usage: 'Warm solar sunset-peach stage background option' },
  { name: 'Midnight', hex: BRAND_HEX.midnight, usage: 'Official dark-background variation canvas (Panel 02)' },
  { name: 'Navy', hex: BRAND_HEX.navy, usage: 'Tagline ink and crisp provider labels' },
  { name: 'White', hex: BRAND_HEX.white, usage: 'Primary clean canvas backdrop and dark-mode tagline' },
];

export const VENDOR_LISTINGS: VendorListing[] = [
  {
    id: 'vendor-01',
    code: '01',
    nameLine1: 'SunCare',
    nameLine2: 'Solar',
    fullName: 'SunCare Solar',
    service: 'Solar Panel Cleaning',
    city: 'Nagpur',
    rating: '4.8',
    reviews: '128 reviews',
    price: '₹30/panel',
  },
  {
    id: 'vendor-02',
    code: '02',
    nameLine1: 'PanelPro',
    nameLine2: 'Services',
    fullName: 'PanelPro Services',
    service: 'Solar Panel Cleaning',
    city: 'Nagpur',
    rating: '4.7',
    reviews: '86 reviews',
    price: '₹28/panel',
  },
  {
    id: 'vendor-03',
    code: '03',
    nameLine1: 'BrightRoof',
    nameLine2: 'Care',
    fullName: 'BrightRoof Care',
    service: 'Solar Panel Cleaning',
    city: 'Nagpur',
    rating: '4.9',
    reviews: '214 reviews',
    price: '₹25/panel',
  },
  {
    id: 'vendor-04',
    code: '04',
    nameLine1: 'ClearRay',
    nameLine2: 'Solar Care',
    fullName: 'ClearRay Solar Care',
    service: 'Solar Panel Cleaning',
    city: 'Nagpur',
    rating: '4.6',
    reviews: '97 reviews',
    price: '₹35/panel',
  },
];

export const TIMELINE_PHASES: TimelinePhase[] = [
  {
    id: 'arrive',
    label: 'Q Arrives',
    shortLabel: 'Q arrives',
    start: 0.0,
    end: 0.7,
    description: 'The supplied transparent 4-cell Q mark glides in from the left and settles cleanly at center.',
    accent: 'cobalt',
  },
  {
    id: 'browse',
    label: 'Browse Cleaners (01 → 04)',
    shortLabel: 'Cleaners 01–04',
    start: 0.7,
    end: 3.4,
    description: 'Four distinct solar-cleaning characters in circular profiles with unique cleaning equipment glide clearly through the Q lens.',
    accent: 'cobalt',
  },
  {
    id: 'return',
    label: 'Lock BrightRoof Care (03)',
    shortLabel: 'Lock 03',
    start: 3.4,
    end: 4.18,
    description: 'Vendor 03 returns from 04 and locks dead-still in the Q center with a primary Cobalt frame—never sliding away.',
    accent: 'cobalt',
  },
  {
    id: 'reveal',
    label: '4-Side Q Cross → quanSol + Blink',
    shortLabel: 'Join & blink',
    start: 4.18,
    end: 5.8,
    description: 'Two intersecting Cobalt lines and 4 corner cells sweep inward from all 4 sides of the circle to meet at center, then the 4-cell Q glides into quanSol and the star in "o" blinks.',
    accent: 'cobalt',
  },
  {
    id: 'hold',
    label: 'Final Hold',
    shortLabel: 'Hold',
    start: 5.8,
    end: 7.0,
    description: 'Completed quanSol brand lockup holds completely still for 1.2 seconds.',
    accent: 'navy',
  },
];

export const KEYFRAME_CHECKPOINTS = [
  { time: 0.55, title: 'Q Arrival', caption: '0.55s · Glides from left' },
  { time: 1.05, title: 'Vendor 01', caption: '1.05s · SunCare Solar' },
  { time: 2.40, title: 'Vendor 03', caption: '2.40s · BrightRoof Care' },
  { time: 3.95, title: 'Locked on 03', caption: '3.95s · Stays locked in Q' },
  { time: 6.40, title: 'Final Lockup', caption: '6.40s · Static hold' },
];

/**
 * Pixel-exact calibration measured from quansol-q-standalone-transparent_c80d5698.png (721 x 890):
 * Inner circular lens center: (361.0, 342.0) => offset (0.0007, -0.1157) from image center (360.5, 445.0)
 * Inner circular lens radius: 155.5 px => 0.1747 of image height (890 px)
 */
export const DEFAULT_CALIBRATION: CustomLensCalibration = {
  offsetX: 0.0007,
  offsetY: -0.1157,
  radiusRatio: 0.1747,
  scale: 1.0,
};

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function norm(t: number, start: number, end: number): number {
  if (end <= start) return t >= end ? 1 : 0;
  return clamp((t - start) / (end - start), 0, 1);
}

export function easeOutCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return t * t * t;
}

export function easeInOutCubic(x: number): number {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutQuart(x: number): number {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 4);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
