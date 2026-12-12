import { Image, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { errorMessage } from '@/api/client';
import { useRecipe, useToggleFavorite } from '@/api/recipes';
import { useAddMissingToList } from '@/api/shopping';
import { AppText, Button, ErrorState, IconButton, LoadingState, Row, Screen, Section } from '@/components';
import { capitalize, formatMinutes } from '@/lib/format';
import { showToast } from '@/stores/toast';
import { spacing, useTheme } from '@/theme';

/** What you have, what's missing, and a way to start cooking. */
export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const recipe = useRecipe(id);
  const favorite = useToggleFavorite();
  const addMissing = useAddMissingToList();

  if (recipe.isPending) return <LoadingState />;
  if (recipe.isError) {
    return (
      <Screen edges={[]} scroll={false}>
        <ErrorState message={errorMessage(recipe.error)} onRetry={() => void recipe.refetch()} />
      </Screen>
    );
  }

  const r = recipe.data;
  const missing = r.ingredients.filter((i) => !i.have);
  const isFavorite = favorite.isPending ? favorite.variables.favorite : r.isFavorite;

  return (
    <Screen
      edges={[]}
      footer={
        <>
          {missing.length > 0 ? (
            <Button
              label={`Add ${missing.length} missing to list`}
              variant="secondary"
              icon="cart-outline"
              loading={addMissing.isPending}
              onPress={() =>
                addMissing.mutate(
                  missing.map((i) => i.name),
                  {
                    onSuccess: () =>
                      showToast(`Added ${missing.length} to your list`, {
                        label: 'View',
                        onPress: () => router.push('/shop'),
                      }),
                    onError: (e) => showToast(errorMessage(e)),
                  },
                )
              }
            />
          ) : null}
          <Button
            label="Start cooking"
            icon="flame-outline"
            onPress={() => router.push({ pathname: '/cooking/[id]', params: { id: r.id } })}
          />
        </>
      }
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <IconButton
              icon={isFavorite ? 'heart' : 'heart-outline'}
              label={isFavorite ? 'Remove from saved' : 'Save recipe'}
              color={isFavorite ? 'danger' : 'text'}
              onPress={() =>
                favorite.mutate(
                  { id: r.id, favorite: !isFavorite },
                  { onError: (e) => showToast(errorMessage(e)) },
                )
              }
            />
          ),
        }}
      />
      {r.imageUrl ? (
        <Image source={{ uri: r.imageUrl }} style={styles.image} accessibilityIgnoresInvertColors alt="" />
      ) : null}
      <View style={styles.header}>
        <AppText variant="title" accessibilityRole="header">
          {r.name}
        </AppText>
        {r.description ? <AppText color="muted">{r.description}</AppText> : null}
        <AppText variant="secondary">
          {[
            formatMinutes(r.prepTime + r.cookTime),
            `Serves ${r.servings}`,
            capitalize(r.difficulty),
            r.cuisine ? capitalize(r.cuisine) : null,
          ]
            .filter(Boolean)
            .join(' · ')}
        </AppText>
        {r.usesSoon.length ? (
          <AppText variant="secondary" color="warning" weight="medium">
            Uses up {r.usesSoon.join(', ')} before it goes off
          </AppText>
        ) : null}
      </View>

      <Section title={missing.length ? `Ingredients · missing ${missing.length}` : 'Ingredients · you have everything'}>
        {r.ingredients.map((ingredient, index) => (
          <Row
            key={`${ingredient.name}-${index}`}
            title={capitalize(ingredient.name)}
            subtitle={ingredient.amount || undefined}
            detail={ingredient.have ? (ingredient.useSoon ? 'Use soon' : 'Have') : 'Missing'}
            detailColor={ingredient.have ? (ingredient.useSoon ? 'warning' : 'primary') : 'danger'}
            left={
              <Ionicons
                name={ingredient.have ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={ingredient.have ? colors.primary : colors.muted}
              />
            }
          />
        ))}
      </Section>

      <Section title={`Steps · ${r.steps.length}`}>
        {r.steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <AppText weight="bold" color="primary">
              {index + 1}
            </AppText>
            <AppText style={styles.stepText}>{step}</AppText>
          </View>
        ))}
      </Section>

      {r.tips.length ? (
        <Section title="Tips">
          {r.tips.map((tip, index) => (
            <AppText key={index} variant="secondary" style={styles.tip}>
              • {tip}
            </AppText>
          ))}
        </Section>
      ) : null}

      <AppText variant="secondary" style={styles.notice}>
        Recipes are suggested by AI and checked against your allergies, but no check is perfect. Always read
        product labels.
      </AppText>
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 16 / 9 },
  header: { padding: spacing.lg, gap: spacing.sm },
  step: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  stepText: { flex: 1 },
  tip: { paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  notice: { padding: spacing.lg },
});
