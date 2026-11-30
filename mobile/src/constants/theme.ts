/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

// Muted "picnic" palette, picked by Danny 2026-11-29 on the design canvas
// (https://claude.ai/artifact/3wFj1FdF1vKqtujifkyvtA, page "Direction v3").
// The old bright keys are kept so screens not yet restyled still compile and
// pick up the muted shades: green = matcha, coral = tangerine, blue/teal = sky.
// The full per-mode token set for restyled screens is in components/picnic/tokens.ts.
export const Brand = {
  cream: '#F3ECDD',
  paper: '#FBF7EE',
  ink: '#2A2521',
  green: '#7E9A4E',
  lime: '#DDE5CC',
  yellow: '#DDAA3B',
  coral: '#D97A45',
  pink: '#C48797',
  teal: '#6E9FBF',
  blue: '#6E9FBF',
  purple: '#9C7A54',
  clay: '#C2553F',
} as const;

export const Colors = {
  light: {
    text: Brand.ink,
    background: Brand.cream,
    backgroundElement: Brand.paper,
    backgroundSelected: '#F4DCCB',
    textSecondary: '#6B6259',
  },
  dark: {
    text: '#EFE7D8',
    background: '#1B1916',
    backgroundElement: '#26221E',
    backgroundSelected: '#4A2F20',
    textSecondary: '#A99F91',
  },
} as const;

// Loaded in app/_layout.tsx from @expo-google-fonts. Numbers always use the
// body family (the design's rule: numbers are never hand-drawn).
export const Type = {
  display: 'ShantellSans_700Bold',
  displaySemi: 'ShantellSans_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
  note: 'Caveat_700Bold',
  logo: 'BagelFatOne_400Regular',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
