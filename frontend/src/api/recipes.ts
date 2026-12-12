import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { request } from './client';
import type { Recipe } from './types';

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';

// Generating recipes with an LLM can take a while.
const SUGGEST_TIMEOUT = 90_000;

export const recipesApi = {
  suggestions: (mealType?: MealType, refresh = false) =>
    request<{ recipes: Recipe[]; fromCache: boolean }>('/recipes/suggestions', {
      method: 'POST',
      body: { ...(mealType ? { mealType } : {}), ...(refresh ? { refresh } : {}) },
      timeoutMs: SUGGEST_TIMEOUT,
    }),
  get: (id: string) => request<Recipe>(`/recipes/${id}`),
  favorites: () => request<Recipe[]>('/recipes/favorites'),
  setFavorite: (id: string, favorite: boolean) =>
    request<{ isFavorite: boolean }>(`/recipes/${id}/favorite`, { method: favorite ? 'POST' : 'DELETE' }),
};

export function useRecipeSuggestions(mealType: MealType | undefined, enabled = true) {
  return useQuery({
    queryKey: ['recipes', 'suggestions', mealType ?? 'any'],
    queryFn: () => recipesApi.suggestions(mealType).then((r) => r.recipes),
    enabled,
    staleTime: 5 * 60_000,
    retry: 0,
  });
}

/** "New ideas": skips the cache and replaces the list. */
export function useRefreshSuggestions(mealType: MealType | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => recipesApi.suggestions(mealType, true).then((r) => r.recipes),
    onSuccess: (recipes) =>
      queryClient.setQueryData(['recipes', 'suggestions', mealType ?? 'any'], recipes),
  });
}

export function useRecipe(id: string) {
  return useQuery({ queryKey: ['recipes', 'detail', id], queryFn: () => recipesApi.get(id) });
}

export function useFavorites(enabled = true) {
  return useQuery({ queryKey: ['recipes', 'favorites'], queryFn: recipesApi.favorites, enabled });
}

export function useToggleFavorite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, favorite }: { id: string; favorite: boolean }) => recipesApi.setFavorite(id, favorite),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['recipes'] }),
  });
}
