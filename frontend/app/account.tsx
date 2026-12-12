import { useEffect, useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { authApi, useMe, useUpdatePreferences } from '@/api/auth';
import { errorMessage } from '@/api/client';
import { AppText, Button, ChipGroup, IconButton, Row, Screen, Section } from '@/components';
import { PRIVACY_POLICY_URL } from '@/config';
import { ALLERGENS, CUISINES, DIETS } from '@/lib/preferences';
import { useSession } from '@/stores/session';
import { ThemePreference, useSettings } from '@/stores/settings';
import { showToast } from '@/stores/toast';
import { spacing } from '@/theme';

const NONE = 'none';
const THEMES = [
  { value: 'system', label: 'Match phone' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

/** Profile, food preferences, appearance, privacy and account actions. */
export default function AccountScreen() {
  const router = useRouter();
  const me = useMe();
  const user = me.data ?? useSession.getState().user;
  const update = useUpdatePreferences();
  const theme = useSettings((s) => s.theme);
  const setTheme = useSettings((s) => s.setTheme);

  const [diet, setDiet] = useState(NONE);
  const [allergies, setAllergies] = useState<string[]>([NONE]);
  const [household, setHousehold] = useState(1);
  const [cuisines, setCuisines] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<'signout' | 'delete' | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Fill the form once the profile arrives.
  useEffect(() => {
    if (!user) return;
    setDiet(user.diet ?? NONE);
    setAllergies(user.allergies.length ? user.allergies : [NONE]);
    setHousehold(user.householdSize);
    setCuisines(user.cuisinePreference);
  }, [user]);

  if (!user) return null;

  const realAllergies = allergies.filter((a) => a !== NONE);
  const changed =
    diet !== (user.diet ?? NONE) ||
    household !== user.householdSize ||
    realAllergies.slice().sort().join() !== user.allergies.slice().sort().join() ||
    cuisines.slice().sort().join() !== user.cuisinePreference.slice().sort().join();

  const changeAllergies = (next: string[]): void => {
    const added = next.find((a) => !allergies.includes(a));
    if (added === NONE || next.length === 0) return setAllergies([NONE]);
    setAllergies(next.filter((a) => a !== NONE));
  };

  const save = (): void =>
    update.mutate(
      { diet, allergies: realAllergies, householdSize: household, cuisinePreference: cuisines },
      { onSuccess: () => showToast('Preferences saved'), onError: (e) => showToast(errorMessage(e)) },
    );

  const signOut = async (): Promise<void> => {
    if (user.isGuest && confirm !== 'signout') return setConfirm('signout');
    await useSession.getState().signOut();
  };

  const deleteAccount = async (): Promise<void> => {
    if (confirm !== 'delete') return setConfirm('delete');
    setDeleting(true);
    try {
      await authApi.deleteAccount();
      await useSession.getState().signOut();
    } catch (e) {
      showToast(errorMessage(e));
      setDeleting(false);
    }
  };

  const openPrivacy = (): void => {
    if (PRIVACY_POLICY_URL) void Linking.openURL(PRIVACY_POLICY_URL);
    else router.push('/privacy');
  };

  return (
    <Screen
      edges={[]}
      footer={changed ? <Button label="Save preferences" loading={update.isPending} onPress={save} /> : undefined}
    >
      <View style={styles.block}>
        <AppText weight="bold">{user.isGuest ? 'Guest' : (user.name ?? user.email)}</AppText>
        {user.isGuest ? (
          <>
            <AppText variant="secondary">
              You're trying ScAN without an account. Create one to keep your pantry if you change phones.
            </AppText>
            <Button
              label="Create account"
              variant="secondary"
              onPress={() => router.push({ pathname: '/login', params: { mode: 'register' } })}
            />
          </>
        ) : (
          <AppText variant="secondary">{user.email}</AppText>
        )}
      </View>

      <Section title="Diet">
        <View style={styles.block}>
          <ChipGroup single options={DIETS} selected={[diet]} onChange={([d]) => setDiet(d)} />
        </View>
      </Section>

      <Section title="Allergies">
        <View style={styles.block}>
          <ChipGroup options={[{ value: NONE, label: 'None' }, ...ALLERGENS]} selected={allergies} onChange={changeAllergies} />
        </View>
      </Section>

      <Section title="Household">
        <View style={[styles.block, styles.stepper]}>
          <IconButton
            icon="remove-circle-outline"
            label="Fewer people"
            color="primary"
            onPress={() => setHousehold((n) => Math.max(1, n - 1))}
          />
          <AppText weight="bold">{household === 1 ? '1 person' : `${household} people`}</AppText>
          <IconButton
            icon="add-circle-outline"
            label="More people"
            color="primary"
            onPress={() => setHousehold((n) => Math.min(20, n + 1))}
          />
        </View>
      </Section>

      <Section title="Cuisines">
        <View style={styles.block}>
          <ChipGroup options={CUISINES} selected={cuisines} onChange={setCuisines} />
        </View>
      </Section>

      <Section title="Appearance">
        <View style={styles.block}>
          <ChipGroup single options={THEMES} selected={[theme]} onChange={([t]) => setTheme(t as ThemePreference)} />
        </View>
      </Section>

      <Section title="About">
        <Row title="Privacy policy" onPress={openPrivacy} />
      </Section>

      <View style={styles.block}>
        {confirm === 'signout' ? (
          <AppText variant="secondary" color="danger">
            Guests can't sign back in. Your pantry will be lost unless you create an account first. Tap again to
            sign out.
          </AppText>
        ) : null}
        <Button label="Sign out" variant="secondary" onPress={() => void signOut()} />
        {confirm === 'delete' ? (
          <AppText variant="secondary" color="danger">
            This permanently deletes your account, pantry, saved recipes and list. Tap again to delete.
          </AppText>
        ) : null}
        <Button
          label={confirm === 'delete' ? 'Delete everything' : 'Delete account'}
          variant="danger"
          loading={deleting}
          onPress={() => void deleteAccount()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
});
