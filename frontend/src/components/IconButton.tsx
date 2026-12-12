import { Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, touch, useTheme } from '../theme';

interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  /** Read out by screen readers, since there is no visible text. */
  label: string;
  onPress: () => void;
  color?: keyof Colors;
  size?: number;
}

export function IconButton({ icon, label, onPress, color = 'text', size = 24 }: IconButtonProps) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { opacity: pressed ? 0.6 : 1 }]}
    >
      <Ionicons name={icon} size={size} color={colors[color]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { width: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
});
