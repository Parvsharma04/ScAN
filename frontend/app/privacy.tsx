import { StyleSheet, View } from 'react-native';
import { AppText, Screen } from '@/components';
import { spacing } from '@/theme';

const SECTIONS: { title: string; body: string }[] = [
  {
    title: 'What we store',
    body: 'Your email and a hashed password (only if you create an account), your diet, allergies, household size and favourite cuisines, the food in your pantry, your shopping list and saved recipes.',
  },
  {
    title: 'Why',
    body: 'Only to run the app: to show your pantry, suggest recipes that fit your diet and allergies, and keep your list.',
  },
  {
    title: 'Who else sees it',
    body: 'Barcodes you scan are looked up on Open Food Facts. Your pantry item names, diet and allergies are sent to an AI service (Groq or Google Gemini) to suggest recipes. Recipe photos come from Pexels. We never sell your data and the app has no ads or tracking.',
  },
  {
    title: 'Camera',
    body: 'The camera is used only to read barcodes. No photos or video are saved or uploaded.',
  },
  {
    title: 'Deleting your data',
    body: 'Go to You → Delete account. This removes your account and everything linked to it straight away.',
  },
  {
    title: 'Allergy notice',
    body: 'Recipes are checked against your allergies, but no automatic check is perfect. Always read product labels.',
  },
];

/** Plain-language privacy policy, readable without signing in. */
export default function PrivacyScreen() {
  return (
    <Screen edges={['bottom']}>
      <View style={styles.body}>
        {SECTIONS.map((s) => (
          <View key={s.title} style={styles.section}>
            <AppText weight="bold" accessibilityRole="header">
              {s.title}
            </AppText>
            <AppText color="muted">{s.body}</AppText>
          </View>
        ))}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: { padding: spacing.lg, gap: spacing.xl },
  section: { gap: spacing.xs },
});
