import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Colors, spacing, touch, useTheme } from '../theme';
import { AppText } from './AppText';

interface RowProps {
  title: string;
  subtitle?: string;
  /** Short text on the right, e.g. "2 days left" or "2 kg". */
  detail?: string;
  detailColor?: keyof Colors;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  accessibilityLabel?: string;
  /** Makes the row act as a checkbox for screen readers. */
  checked?: boolean;
  /** Draw a divider under the row. */
  divider?: boolean;
  dimmed?: boolean;
}

/** A simple list row. Lists are rows with dividers, not cards. */
export function Row({
  title,
  subtitle,
  detail,
  detailColor = 'muted',
  left,
  right,
  onPress,
  onLongPress,
  accessibilityLabel,
  checked,
  divider = true,
  dimmed = false,
}: RowProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      disabled={!onPress && !onLongPress}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole={checked !== undefined ? 'checkbox' : onPress ? 'button' : undefined}
      accessibilityState={checked !== undefined ? { checked } : undefined}
      accessibilityLabel={accessibilityLabel ?? [title, subtitle, detail].filter(Boolean).join(', ')}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: pressed ? colors.border : colors.surface },
        divider && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
    >
      {left}
      <View style={[styles.text, dimmed && { opacity: 0.55 }]}>
        <AppText numberOfLines={2} style={dimmed && styles.strike}>
          {title}
        </AppText>
        {subtitle ? <AppText variant="secondary" numberOfLines={2}>{subtitle}</AppText> : null}
      </View>
      {detail ? (
        <AppText variant="secondary" color={detailColor} weight={detailColor === 'muted' ? undefined : 'medium'}>
          {detail}
        </AppText>
      ) : null}
      {right}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touch + spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  text: { flex: 1, gap: 2 },
  strike: { textDecorationLine: 'line-through' },
});
