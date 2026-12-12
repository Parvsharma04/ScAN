import { ReactNode, useContext, useState } from 'react';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastOffset } from '../stores/toast';
import { spacing, useTheme } from '../theme';
import { AppText } from './AppText';

interface ScreenProps {
  title?: string;
  /** Buttons shown next to the title (e.g. profile). */
  actions?: ReactNode;
  children: ReactNode;
  /** Wrap content in a ScrollView. Turn off for screens with their own list. */
  scroll?: boolean;
  /** Pinned to the bottom, e.g. the main button. */
  footer?: ReactNode;
  contentStyle?: ViewStyle;
  edges?: ('top' | 'bottom')[];
}

/** Standard page: safe areas, background, a large title and optional pinned footer. */
export function Screen({
  title,
  actions,
  children,
  scroll = true,
  footer,
  contentStyle,
  edges = ['top'],
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useContext(BottomTabBarHeightContext);
  const [footerHeight, setFooterHeight] = useState(0);
  useToastOffset((tabBarHeight ?? insets.bottom) + (footer ? footerHeight : 0));

  const header = title ? (
    <View style={styles.header}>
      <AppText variant="title" accessibilityRole="header" style={styles.title}>
        {title}
      </AppText>
      {actions ? <View style={styles.actions}>{actions}</View> : null}
    </View>
  ) : null;

  return (
    <SafeAreaView edges={edges} style={[styles.root, { backgroundColor: colors.background }]}>
      {scroll ? (
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.scrollContent, contentStyle]}
        >
          {header}
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.root, contentStyle]}>
          {header}
          {children}
        </View>
      )}
      {footer ? (
        <View
          onLayout={(e) => setFooterHeight(Math.round(e.nativeEvent.layout.height))}
          style={[styles.footer, { borderTopColor: colors.border, backgroundColor: colors.background }]}>
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingBottom: spacing.xxl },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { flex: 1 },
  actions: { flexDirection: 'row', alignItems: 'center' },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
