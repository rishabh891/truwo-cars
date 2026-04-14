import { Platform, TextStyle } from 'react-native';

/**
 * Font family names — must match the keys passed to useFonts() in the root
 * layout. We mirror the web app's three-face system from globals.css:
 *   --font-heading: "Clash Display"     → big display titles
 *   --font-display: "Pathway Extreme"   → body + general UI
 *   --font-mono:    "JetBrains Mono"    → labels, chips, metadata
 *
 * Clash Display is bundled from Fontshare (not Google Fonts).
 */
export const fontFamily = {
  heading: 'ClashDisplay_600Semibold',
  headingBold: 'ClashDisplay_700Bold',
  headingMedium: 'ClashDisplay_500Medium',
  display: 'PathwayExtreme_500Medium',
  displayBold: 'PathwayExtreme_700Bold',
  mono: 'JetBrainsMono_400Regular',
  monoBold: 'JetBrainsMono_500Medium',
  // fallback system for body copy while fonts load
  system: Platform.select({ ios: 'System', android: 'sans-serif', default: 'System' }),
} as const;

type TextPreset = {
  family: string;
  size: number;
  lineHeight: number;
  letterSpacing?: number;
  textTransform?: TextStyle['textTransform'];
};

export const text = {
  // Display / titles — use Clash Display to match the web app's heading face.
  display: {
    family: fontFamily.headingBold,
    size: 44,
    lineHeight: 48,
    letterSpacing: -0.8,
  },
  title: {
    family: fontFamily.headingBold,
    size: 32,
    lineHeight: 36,
    letterSpacing: -0.6,
  },
  heading: {
    family: fontFamily.heading,
    size: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  body: {
    family: fontFamily.display,
    size: 16,
    lineHeight: 24,
  },
  bodyLg: {
    family: fontFamily.display,
    size: 18,
    lineHeight: 26,
  },
  bodySm: {
    family: fontFamily.display,
    size: 14,
    lineHeight: 20,
  },
  // Mono utility (labels, chips, metadata)
  label: {
    family: fontFamily.monoBold,
    size: 11,
    lineHeight: 14,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  labelLg: {
    family: fontFamily.monoBold,
    size: 13,
    lineHeight: 16,
    letterSpacing: 1.2,
    textTransform: 'uppercase' as const,
  },
  meta: {
    family: fontFamily.mono,
    size: 12,
    lineHeight: 16,
    letterSpacing: 0.4,
  },
  hint: {
    family: fontFamily.mono,
    size: 10,
    lineHeight: 14,
    letterSpacing: 1.4,
    textTransform: 'uppercase' as const,
  },
} satisfies Record<string, TextPreset>;

export type TextPresetName = keyof typeof text;
