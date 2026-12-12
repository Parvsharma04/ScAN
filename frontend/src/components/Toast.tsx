import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToast } from '../stores/toast';
import { darkColors, lightColors, radius, spacing, touch, useTheme } from '../theme';
import { AppText } from './AppText';

const VISIBLE_MS = 5_000;

/** Shows the current toast (e.g. "Milk removed · Undo") above the tab bar or bottom buttons. */
export function Toast() {
  const { message, actionLabel, onAction, id, hide, offset } = useToast();
  const { dark } = useTheme();
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(hide, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [id, message, hide]);

  if (!message) return null;

  const bottom = (offset?.value ?? insets.bottom + 72) + spacing.sm;

  // Inverted colors so the toast stands out from the screen.
  const inverted = dark ? lightColors : darkColors;

  return (
    <View pointerEvents="box-none" style={[styles.wrapper, { bottom }]}>
      <View style={[styles.toast, { backgroundColor: inverted.surface }]} accessibilityLiveRegion="polite">
        <AppText style={[styles.message, { color: inverted.text }]}>{message}</AppText>
        {actionLabel && onAction ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={actionLabel}
            onPress={() => {
              onAction();
              hide();
            }}
            style={styles.action}
          >
            <AppText weight="bold" style={{ color: inverted.primary }}>
              {actionLabel}
            </AppText>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: spacing.lg, right: spacing.lg },
  toast: {
    borderRadius: radius.row,
    paddingLeft: spacing.lg,
    paddingRight: spacing.xs,
    minHeight: touch,
    flexDirection: 'row',
    alignItems: 'center',
  },
  message: { flex: 1, paddingVertical: spacing.md },
  action: { minHeight: touch, minWidth: touch, paddingHorizontal: spacing.md, justifyContent: 'center' },
});
