import { Platform, Text as RNText, type TextProps } from 'react-native';
import { useTranslation } from 'react-i18next';

import { padForAndroidLayout } from '@/lib/devanagari';
import { colors, fonts, type ColorToken, type TypeToken, type as typeTokens } from '@/theme/tokens';

type Props = TextProps & { variant?: TypeToken; color?: ColorToken };

/** The only way to render text: token style, colour token, font scale capped at 1.3×, Mukta for Devanagari. */
export function Text({ variant = 'body', color = 'ink', style, children, ...rest }: Props) {
  const { i18n } = useTranslation();
  const base = typeTokens[variant];
  const deva = i18n.language === 'mr' || i18n.language === 'hi';
  const fontFamily = deva ? (base.fontFamily === fonts.regular ? fonts.devaRegular : fonts.deva) : base.fontFamily;
  return (
    <RNText
      maxFontSizeMultiplier={1.3}
      style={[base, { color: colors[color], fontFamily }, deva && { lineHeight: Math.round(base.fontSize * 1.6) }, style]}
      {...rest}
    >
      {/* Content-sized Devanagari clips its last word on Android without this (see lib/devanagari.ts). */}
      {Platform.OS === 'android' && typeof children === 'string' ? padForAndroidLayout(children) : children}
    </RNText>
  );
}
