import { StyleSheet, View } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { errorMessage } from '@/api/client';
import { useRecipe } from '@/api/recipes';
import { AppText, Button, ErrorState, LoadingState, Screen } from '@/components';
import { useCooking } from '@/stores/cooking';
import { spacing, useTheme } from '@/theme';

/** One step at a time, big text, screen stays on. */
export default function CookingScreen() {
  useKeepAwake();
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const recipe = useRecipe(id);
  const step = useCooking((s) => s.steps[id] ?? 0);
  const setStep = useCooking((s) => s.setStep);
  const reset = useCooking((s) => s.reset);

  if (recipe.isPending) return <LoadingState />;
  if (recipe.isError) {
    return (
      <Screen edges={[]} scroll={false}>
        <ErrorState message={errorMessage(recipe.error)} onRetry={() => void recipe.refetch()} />
      </Screen>
    );
  }

  const steps = recipe.data.steps;
  const current = Math.min(step, steps.length - 1);
  const last = current === steps.length - 1;

  return (
    <Screen
      edges={['bottom']}
      footer={
        <View style={styles.buttons}>
          <Button
            label="Back"
            variant="secondary"
            disabled={current === 0}
            onPress={() => setStep(id, current - 1)}
            style={styles.button}
          />
          <Button
            label={last ? 'Done' : 'Next'}
            onPress={() => {
              if (!last) return setStep(id, current + 1);
              reset(id);
              router.back();
            }}
            style={styles.button}
          />
        </View>
      }
    >
      <View style={styles.body}>
        <AppText variant="secondary">{recipe.data.name}</AppText>
        <AppText variant="label" color="primary" accessibilityLiveRegion="polite">
          Step {current + 1} of {steps.length}
        </AppText>
        <View style={[styles.progress, { backgroundColor: colors.border }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.primary, width: `${((current + 1) / steps.length) * 100}%` },
            ]}
          />
        </View>
        <AppText style={styles.stepText}>{steps[current]}</AppText>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.xl, gap: spacing.md },
  progress: { height: 4, borderRadius: 2, overflow: 'hidden' },
  progressFill: { height: 4 },
  stepText: { fontSize: 24, lineHeight: 34, marginTop: spacing.lg },
  buttons: { flexDirection: 'row', gap: spacing.md },
  button: { flex: 1 },
});
