import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { authApi } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { AppText, Button, ChipGroup, IconButton, Screen } from '@/components';
import { ALLERGENS, CUISINES, DIETS } from '@/lib/preferences';
import { useSession } from '@/stores/session';
import { spacing } from '@/theme';

const NONE = 'none';

/**
 * Two short steps, then straight into the app (as a guest if needed):
 *  1. Diet and allergies – needed to keep recipes safe.
 *  2. Household size and cuisines – optional, can be skipped.
 */
export default function Onboarding() {
  const router = useRouter();
  const user = useSession((s) => s.user);
  const [step, setStep] = useState<1 | 2>(1);
  const [diet, setDiet] = useState(user?.diet ?? NONE);
  const [allergies, setAllergies] = useState<string[]>(user?.allergies.length ? user.allergies : [NONE]);
  const [household, setHousehold] = useState(user?.householdSize ?? 2);
  const [cuisines, setCuisines] = useState<string[]>(user?.cuisinePreference ?? []);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** "None" and real allergies can't be picked together. */
  const changeAllergies = (next: string[]): void => {
    const added = next.find((a) => !allergies.includes(a));
    if (added === NONE || next.length === 0) return setAllergies([NONE]);
    setAllergies(next.filter((a) => a !== NONE));
  };

  const finish = async (withExtras: boolean): Promise<void> => {
    setSaving(true);
    setError(null);
    try {
      const session = useSession.getState();
      // Try before signing up: create a guest account the first time.
      if (!session.token) {
        const guest = await authApi.guest();
        await session.setSession(guest.token, guest.user);
      }
      const updated = await authApi.updatePreferences({
        diet,
        allergies: allergies.filter((a) => a !== NONE),
        ...(withExtras ? { householdSize: household, cuisinePreference: cuisines } : {}),
        onboardingComplete: true,
      });
      useSession.getState().setUser(updated);
      router.replace('/pantry');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  if (step === 1) {
    return (
      <Screen
        title="Welcome to ScAN"
        footer={
          <>
            <Button label="Next" onPress={() => setStep(2)} />
            {!user ? (
              <Button label="I already have an account" variant="ghost" onPress={() => router.push('/login')} />
            ) : null}
          </>
        }
      >
        <View style={styles.body}>
          <AppText color="muted">Scan your food, see what to use first, and cook it. First, two quick questions.</AppText>

          <View style={styles.group}>
            <AppText weight="bold" accessibilityRole="header">
              Do you follow a diet?
            </AppText>
            <ChipGroup single options={DIETS} selected={[diet]} onChange={([d]) => setDiet(d)} />
          </View>

          <View style={styles.group}>
            <AppText weight="bold" accessibilityRole="header">
              Any allergies?
            </AppText>
            <AppText variant="secondary">We hide recipes that contain these.</AppText>
            <ChipGroup
              options={[{ value: NONE, label: 'None' }, ...ALLERGENS]}
              selected={allergies}
              onChange={changeAllergies}
            />
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title="A bit more"
      actions={<IconButton icon="arrow-back" label="Back" onPress={() => setStep(1)} />}
      footer={
        <>
          {error ? (
            <AppText variant="secondary" color="danger" accessibilityLiveRegion="polite">
              {error}
            </AppText>
          ) : null}
          <Button label="Start" loading={saving} onPress={() => void finish(true)} />
          <Button label="Skip" variant="ghost" disabled={saving} onPress={() => void finish(false)} />
        </>
      }
    >
      <View style={styles.body}>
        <AppText color="muted">Optional. This helps us size and pick recipes.</AppText>

        <View style={styles.group}>
          <AppText weight="bold" accessibilityRole="header">
            How many people do you cook for?
          </AppText>
          <View style={styles.stepper}>
            <IconButton
              icon="remove-circle-outline"
              label="Fewer people"
              color="primary"
              onPress={() => setHousehold((n) => Math.max(1, n - 1))}
            />
            <AppText variant="title" accessibilityLabel={`${household} people`}>
              {household}
            </AppText>
            <IconButton
              icon="add-circle-outline"
              label="More people"
              color="primary"
              onPress={() => setHousehold((n) => Math.min(20, n + 1))}
            />
          </View>
        </View>

        <View style={styles.group}>
          <AppText weight="bold" accessibilityRole="header">
            Cuisines you like
          </AppText>
          <ChipGroup options={CUISINES} selected={cuisines} onChange={setCuisines} />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing.lg, gap: spacing.xl },
  group: { gap: spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
