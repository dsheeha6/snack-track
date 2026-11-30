import { Platform, StyleSheet, Text, type TextProps } from 'react-native';

import { Fonts, ThemeColor, Type } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type ThemedTextProps = TextProps & {
  type?: 'default' | 'title' | 'small' | 'smallBold' | 'subtitle' | 'link' | 'linkPrimary' | 'code';
  themeColor?: ThemeColor;
};

export function ThemedText({ style, type = 'default', themeColor, ...rest }: ThemedTextProps) {
  const theme = useTheme();

  return (
    <Text
      style={[
        { color: theme[themeColor ?? 'text'] },
        type === 'default' && styles.default,
        type === 'title' && styles.title,
        type === 'small' && styles.small,
        type === 'smallBold' && styles.smallBold,
        type === 'subtitle' && styles.subtitle,
        type === 'link' && styles.link,
        type === 'linkPrimary' && styles.linkPrimary,
        type === 'code' && styles.code,
        style,
      ]}
      {...rest}
    />
  );
}

// Custom fonts carry their own weight, so no fontWeight here: on Android a
// fontWeight on a custom family can make it fall back to the system font.
const styles = StyleSheet.create({
  small: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Type.bodyMedium,
  },
  smallBold: {
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Type.bodyBold,
  },
  default: {
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Type.bodyMedium,
  },
  title: {
    fontSize: 40,
    lineHeight: 48,
    fontFamily: Type.display,
  },
  subtitle: {
    fontSize: 28,
    lineHeight: 38,
    fontFamily: Type.display,
  },
  link: {
    lineHeight: 30,
    fontSize: 14,
    fontFamily: Type.bodyMedium,
  },
  linkPrimary: {
    lineHeight: 30,
    fontSize: 15,
    fontFamily: Type.display,
    textDecorationLine: 'underline',
  },
  code: {
    fontFamily: Fonts.mono,
    fontWeight: Platform.select({ android: 700 }) ?? 500,
    fontSize: 12,
  },
});
