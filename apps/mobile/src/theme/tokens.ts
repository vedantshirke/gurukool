/**
 * Design tokens — copied from the Figma variables collection "Gurukool tokens" and the Ubuntu text styles
 * (file UxZMLBSrjCf9c2QuCbfjH2). Figma is the source of truth: change Figma first, then mirror here.
 * Never hard-code a hex value in a component (ESLint blocks it outside this file).
 */
export const colors = {
  ink: '#14172E',
  ink2: '#3B3F5C',
  muted: '#5A5F7A',
  /** Input placeholder text only: lighter than muted so examples never read as filled-in values. */
  placeholder: '#8A8EA3',
  line: '#DAD5C9',
  bg: '#F7F5F0',
  paper: '#EFECE4',
  surface: '#FFFFFF',
  accent: '#D9691F',
  accentText: '#A94C0E',
  accentSoft: '#FBEDE2',
  success: '#1E7B4F',
  successSoft: '#E3F2E8',
  danger: '#B3261E',
  dangerSoft: '#FBE9E7',
  warning: '#8A5A00',
  warningSoft: '#FDF1D8',
  info: '#2F5BB7',
  infoSoft: '#E7EEFB',
  onInk: '#FFFFFF',
  whatsapp: '#17914A',
  /** WhatsApp message bubble (G10 preview, G24 parent message). */
  whatsappSoft: '#DCF3E3',
  scrim: 'rgba(20,23,46,0.45)',
} as const;

export type ColorToken = keyof typeof colors;

/** 4-pt grid (Figma space/4 … space/32). */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

/** Figma radius/sm … radius/full. Cards 16, sheets 28 at the top corners. */
export const radius = { sm: 8, md: 12, lg: 16, xl: 24, sheet: 28, pill: 999 } as const;

/** Ubuntu for Latin; Mukta for Devanagari (Marathi, Hindi), registered by theme/fonts.ts. */
export const fonts = {
  regular: 'Ubuntu-Regular',
  medium: 'Ubuntu-Medium',
  bold: 'Ubuntu-Bold',
  deva: 'Mukta-Medium',
  devaRegular: 'Mukta-Regular',
} as const;

/** Text styles, matching the Figma text styles one for one. */
export const type = {
  display: { fontSize: 26, lineHeight: 32, fontFamily: fonts.medium },
  amount: { fontSize: 32, lineHeight: 38, fontFamily: fonts.bold, letterSpacing: -0.5, fontVariant: ['tabular-nums'] },
  title: { fontSize: 20, lineHeight: 26, fontFamily: fonts.medium },
  subtitle: { fontSize: 16, lineHeight: 22, fontFamily: fonts.medium },
  body: { fontSize: 15, lineHeight: 22, fontFamily: fonts.regular },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontFamily: fonts.medium },
  label: { fontSize: 13, lineHeight: 18, fontFamily: fonts.medium },
  caption: { fontSize: 12, lineHeight: 16, fontFamily: fonts.regular },
  overline: { fontSize: 11, lineHeight: 14, fontFamily: fonts.medium, letterSpacing: 0.9, textTransform: 'uppercase' },
} as const;

export type TypeToken = keyof typeof type;
