/**
 * KHAATA Mobile Design System — Fresh Rebuild (ag-kit mobile-design)
 * Palette: Pure White + Soft Paper Neutral + Crimson (#B92732) + Gold (#E9B84B)
 * Strictly NO Dark Navy anywhere.
 */

export const Colors = {
  // Brand
  primary: '#B92732',
  primaryDeep: '#961E27',
  primarySoft: '#FBECEF',
  primaryBorder: '#F2C9CE',

  gold: '#E9B84B',
  goldSoft: '#FCF4DF',
  goldBorder: '#EDD393',
  goldInk: '#6E4B00',

  // Surfaces (pure white first)
  bg: '#FFFFFF',
  bgGrouped: '#F6F4F0',
  surface: '#FFFFFF',
  surfaceTinted: '#FAF8F5',

  // Ink (WCAG AAA contrast on white)
  ink: '#1A1614',
  inkSecondary: '#5B534D',
  inkMuted: '#7A716A',

  // Dividers
  divider: '#EAE5DD',
  border: '#DDD6CC',

  // Semantic (always paired with icon + text label)
  success: '#15803D',
  successSoft: '#EAF7EE',
  successBorder: '#BBE5C8',

  warning: '#B45309',
  warningSoft: '#FEF4E4',
  warningBorder: '#F3D29A',

  danger: '#B92732',
  dangerSoft: '#FBECEF',

  scrim: 'rgba(26, 22, 20, 0.42)',
  white: '#FFFFFF',
} as const;

export const Fonts = {
  displayBold: 'Poppins_700Bold',
  displaySemiBold: 'Poppins_600SemiBold',
  displayMedium: 'Poppins_500Medium',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const Space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

/** Fitts' Law touch target tokens (ag-kit touch-psychology.md) */
export const Touch = {
  min: 48,
  cta: 54,
  voiceFab: 62,
} as const;

export const IconSize = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  stroke: 1.9,
} as const;

export const Motion = {
  press: 90,
  enter: 220,
  pulse: 900,
} as const;

export const Elevation = {
  subtle: {
    elevation: 2,
    shadowColor: '#2A1D16',
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  floating: {
    elevation: 8,
    shadowColor: '#961E27',
    shadowOpacity: 0.28,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  bar: {
    elevation: 6,
    shadowColor: '#1A1614',
    shadowOpacity: 0.08,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -2 },
  },
} as const;
