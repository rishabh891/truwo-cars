/**
 * Truwo color tokens — ported from web globals.css.
 * Dark-first. Mint punctuates, doesn't flood.
 */
export const colors = {
  // Paper / surfaces
  paper: '#0a0a0a',
  paperStrong: '#111111',
  surface: 'rgba(255,255,255,0.06)',
  surfaceStrong: 'rgba(255,255,255,0.10)',

  // Ink / text
  ink: '#F5F2ED',
  inkSoft: 'rgba(245,242,237,0.66)',
  inkMuted: 'rgba(245,242,237,0.48)',
  inkFaint: 'rgba(245,242,237,0.34)',
  inkGhost: 'rgba(245,242,237,0.18)',

  // Accent
  mint: '#7ECEB0',
  mintStrong: '#3ECFA5',
  mintDim: 'rgba(126,206,176,0.10)',
  mintGlow: 'rgba(126,206,176,0.18)',

  // Semantic
  danger: '#E05C52',
  amber: '#D4A24C',

  // Borders
  border: 'rgba(245,242,237,0.10)',
  borderStrong: 'rgba(245,242,237,0.16)',
} as const;

export type ColorToken = keyof typeof colors;
