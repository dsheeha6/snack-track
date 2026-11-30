import { useColorScheme } from '@/hooks/use-color-scheme';

// Every color the picnic screens use, per mode. Mirrors the design canvas
// (Direction v3). "cal" is the one accent for calories and main buttons; the
// macro colors each mean one nutrient and nothing else.
const light = {
  bg: '#F3ECDD',
  check: 'rgba(217,122,69,0.16)',
  card: '#FBF7EE',
  field: '#FFFFFF',
  ink: '#2A2521',
  /** Input borders: ink at about 70%, so fields read as clean, not hand-drawn. */
  inkSoft: 'rgba(42,37,33,0.7)',
  soft: '#6B6259',
  track: '#E4D9C3',
  cal: '#D97A45',
  calTint: '#F4DCCB',
  /** Coach mode only: the red for going over, and darker red for text on paper. */
  over: '#C2553F',
  overText: '#A9402C',
  proteinTint: '#DDE5CC',
  mustardTint: '#F5E4BC',
  water: '#6E9FBF',
  protein: '#7E9A4E',
  carbs: '#DDAA3B',
  fat: '#C48797',
  fiber: '#9C7A54',
  sugar: '#C98FA8',
  tray: '#C9B08A',
  stitch: '#FBF7EE',
  shadow: '#2A2521',
  onAccent: '#2A2521',
  labelBg: 'rgba(251,247,238,0.88)',
  logoStroke: '#2A2521',
  dim: 'rgba(42,37,33,0.45)',
  dark: false,
};

const dark: typeof light = {
  bg: '#1B1916',
  check: 'rgba(232,146,95,0.09)',
  card: '#26221E',
  field: '#1F1C19',
  ink: '#EFE7D8',
  inkSoft: 'rgba(239,231,216,0.6)',
  soft: '#A99F91',
  track: '#3A332C',
  cal: '#E8925F',
  calTint: '#4A2F20',
  over: '#E07A63',
  overText: '#E07A63',
  proteinTint: '#9DB86B',
  mustardTint: '#3D3322',
  water: '#8FB8D4',
  protein: '#9DB86B',
  carbs: '#E6BE5A',
  fat: '#D9A3B2',
  fiber: '#B8966E',
  sugar: '#D9A3B2',
  tray: '#4A3B2B',
  stitch: '#A99F91',
  shadow: '#000000',
  onAccent: '#1B1916',
  labelBg: 'rgba(27,25,22,0.88)',
  logoStroke: '#EFE7D8',
  dim: 'rgba(0,0,0,0.6)',
  dark: true,
};

export type Picnic = typeof light;

export function usePicnic(): Picnic {
  return useColorScheme() === 'dark' ? dark : light;
}

// Hand-drawn wobble: React Native can't do CSS's elliptical corner radii, so
// each card gets four different corner radii instead. Rotating through a few
// presets keeps neighbouring cards from wobbling identically.
export const WOBBLE = [
  { borderTopLeftRadius: 22, borderTopRightRadius: 17, borderBottomRightRadius: 24, borderBottomLeftRadius: 15 },
  { borderTopLeftRadius: 17, borderTopRightRadius: 23, borderBottomRightRadius: 15, borderBottomLeftRadius: 21 },
  { borderTopLeftRadius: 24, borderTopRightRadius: 15, borderBottomRightRadius: 21, borderBottomLeftRadius: 18 },
  { borderTopLeftRadius: 15, borderTopRightRadius: 21, borderBottomRightRadius: 18, borderBottomLeftRadius: 24 },
] as const;

// Luggage-tag shape for meal cards: round on the hole end, tighter on the other.
export const TAG_RADII = {
  borderTopLeftRadius: 32,
  borderBottomLeftRadius: 32,
  borderTopRightRadius: 14,
  borderBottomRightRadius: 12,
} as const;
