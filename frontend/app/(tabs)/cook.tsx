import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { errorMessage } from '@/api/client';
import { usePantry } from '@/api/pantry';
import { MealType, useFavorites, useRecipeSuggestions, useRefreshSuggestions } from '@/api/recipes';
import type { Recipe } from '@/api/types';
import { AppText, Button, ChipGroup, EmptyState, ErrorState, LoadingState, Row, Screen } from '@/components';
import { formatMinutes } from '@/lib/format';
import { useSession } from '@/stores/session';
import { spacing } from '@/theme';

const VIEWS = [
  { value: 'ideas', label: 'Ideas' },
  { value: 'saved', label: 'Saved' },
];

const MEALS = [
  { value: 'any', label: 'Any meal' },
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
];

/** Suggests meals from the pantry, best matches and expiring items first. */
export default function CookScreen() {
  const router = useRouter();
  const allergies = useSession((s) => s.user?.allergies ?? []);
  const [view, setView] = useState<'ideas' | 'saved'>('ideas');
  const [meal, setMeal] = useState('any');
  const mealType = meal === 'any' ? undefined : (meal as MealType);

  const pantry = usePantry();
  const hasFood = (pantry.data?.length ?? 0) > 0;
  const suggestions = useRecipeSuggestions(mealType, view === 'ideas' && hasFood);
  const refresh = useRefreshSuggestions(mealType);
  const favorites = useFavorites(view === 'saved');

  const renderRecipe = (recipe: Recipe) => {
    const status = recipe.missingCount === 0 ? 'You have everything' : `Missing ${recipe.missingCount}`;
    const uses = recipe.usesSoon.length ? `Uses ${recipe.usesSoon.join(', ')}` : null;
    return (
      <Row
        key={recipe.id}
        title={recipe.name}
        subtitle={[formatMinutes(recipe.prepTime + recipe.cookTime), uses].filter(Boolean).join(' · ')}
        detail={status}
        detailColor={recipe.missingCount === 0 ? 'primary' : 'muted'}
        onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: recipe.id } })}
      />
    );
  };

  let content;
  if (view === 'saved') {
    if (favorites.isPending) content = <LoadingState />;
    else if (favorites.isError)
      content = <ErrorState message={errorMessage(favorites.error)} onRetry={() => void favorites.refetch()} />;
    else if (favorites.data.length === 0)
      content = (
        <EmptyState
          icon="heart-outline"
          title="No saved recipes yet"
          message="Tap the heart on a recipe to keep it here."
          actionLabel="See ideas"
          onAction={() => setView('ideas')}
        />
      );
    else content = favorites.data.map(renderRecipe);
  } else if (pantry.isPending) {
    content = <LoadingState />;
  } else if (!hasFood) {
    content = (
      <EmptyState
        icon="restaurant-outline"
        title="Add food to get ideas"
        message="We suggest recipes from what's in your pantry. Scan a few items first."
        actionLabel="Add food"
        onAction={() => router.push('/add')}
      />
    );
  } else if (suggestions.isPending || refresh.isPending) {
    content = <LoadingState message="Finding recipes for your pantry… this can take a few seconds." />;
  } else if (suggestions.isError) {
    content = <ErrorState message={errorMessage(suggestions.error)} onRetry={() => void suggestions.refetch()} />;
  } else if (suggestions.data.length === 0) {
    content = (
      <EmptyState
        icon="restaurant-outline"
        title="No recipes found"
        message="Try another meal, or ask for new ideas."
        actionLabel="New ideas"
        onAction={() => refresh.mutate()}
      />
    );
  } else {
    content = (
      <>
        {suggestions.data.map(renderRecipe)}
        {refresh.isError ? (
          <AppText variant="secondary" color="danger" style={styles.note}>
            {errorMessage(refresh.error)}
          </AppText>
        ) : null}
        <View style={styles.more}>
          <Button label="New ideas" variant="ghost" icon="refresh" onPress={() => refresh.mutate()} />
        </View>
      </>
    );
  }

  return (
    <Screen title="Cook" contentStyle={styles.grow}>
      <View style={styles.filters}>
        <ChipGroup single options={VIEWS} selected={[view]} onChange={([v]) => setView(v as 'ideas' | 'saved')} />
        {view === 'ideas' && hasFood ? (
          <ChipGroup single options={MEALS} selected={[meal]} onChange={([m]) => setMeal(m)} />
        ) : null}
      </View>
      {allergies.length > 0 ? (
        <AppText variant="secondary" style={styles.note}>
          We hide recipes with your allergens, but always check product labels.
        </AppText>
      ) : null}
      {content}
    </Screen>
  );
}

const styles = StyleSheet.create({
  grow: { flexGrow: 1 },
  filters: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md, gap: spacing.md },
  note: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  more: { padding: spacing.lg },
});
