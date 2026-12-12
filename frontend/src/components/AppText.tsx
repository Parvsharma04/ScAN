import { StyleSheet, Text, TextProps } from 'react-native';
import { Colors, fontSize, useTheme } from '../theme';

type Variant = 'title' | 'body' | 'secondary' | 'label';

interface AppTextProps extends TextProps {
  variant?: Variant;
  color?: keyof Colors;
  weight?: 'regular' | 'medium' | 'bold';
}

/** Text in one of the three design sizes. Scales with the phone's text-size setting. */
export function AppText({ variant = 'body', color, weight, style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  const fallbackColor: keyof Colors = variant === 'secondary' ? 'muted' : 'text';
  return (
    <Text
      maxFontSizeMultiplier={1.8}
      style={[
        styles[variant],
        { color: colors[color ?? fallbackColor] },
        weight && { fontWeight: weights[weight] },
        style,
      ]}
      {...rest}
    />
  );
}

const weights = { regular: '400', medium: '600', bold: '700' } as const;

const styles = StyleSheet.create({
  title: { fontSize: fontSize.title, fontWeight: '700', lineHeight: 34 },
  body: { fontSize: fontSize.body, lineHeight: 24 },
  secondary: { fontSize: fontSize.secondary, lineHeight: 20 },
  label: { fontSize: fontSize.secondary, lineHeight: 20, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
});
