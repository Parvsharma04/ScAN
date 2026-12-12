import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, touch, useTheme } from '../theme';
import { AppText } from './AppText';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function Chip({ label, selected, onPress }: ChipProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? colors.primary : colors.surface,
          borderColor: selected ? colors.primary : colors.border,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      {selected ? <Ionicons name="checkmark" size={16} color={colors.onPrimary} /> : null}
      <AppText variant="secondary" weight="medium" style={{ color: selected ? colors.onPrimary : colors.text }}>
        {label}
      </AppText>
    </Pressable>
  );
}

interface Option {
  value: string;
  label: string;
}

interface ChipGroupProps {
  options: readonly Option[];
  selected: string[];
  onChange: (selected: string[]) => void;
  /** Only one can be picked (like radio buttons). */
  single?: boolean;
}

/** A wrapping set of chips for picking one or many options. */
export function ChipGroup({ options, selected, onChange, single = false }: ChipGroupProps) {
  const toggle = (value: string): void => {
    if (single) return onChange([value]);
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };
  return (
    <View style={styles.group}>
      {options.map((o) => (
        <Chip key={o.value} label={o.label} selected={selected.includes(o.value)} onPress={() => toggle(o.value)} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: touch - 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.row,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  group: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
