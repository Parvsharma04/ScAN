import { create } from 'zustand';
import { apiService } from '../services/api-service';
import { Recipe, MealType, calculateAvailability } from '../types/recipe';

export interface RecipeState {
    recipes: Recipe[];
    favorites: Recipe[];
    selectedMealType: MealType | 'all';
    isLoading: boolean;
    error: string | null;
}

export interface RecipeActions {
    generateRecipes: (params?: {
        dishType?: string;
        ethnicity?: string;
        mealType?: MealType;
        dietaryRestrictions?: string[];
    }) => Promise<void>;
    loadFavorites: () => Promise<void>;
    toggleFavorite: (recipe: Recipe) => Promise<void>;
    setSelectedMealType: (mealType: MealType | 'all') => void;
    getRecipesByMealType: (mealType: MealType | 'all', pantryItems: string[]) => Recipe[];
    getRecommendedRecipes: (pantryItems: string[]) => Recipe[];
    getRecipeById: (id: string) => Recipe | undefined;
    isFavorite: (id: string) => boolean;
}

export const useRecipeStore = create<RecipeState & RecipeActions>((set, get) => ({
    // Initial state - empty, will be populated from API
    recipes: [],
    favorites: [],
    selectedMealType: 'all',
    isLoading: false,
    error: null,

    // Generate recipes from backend
    generateRecipes: async (params) => {
        set({ isLoading: true, error: null });
        try {
            const recipes = await apiService.generateRecipes(params);
            set({
                recipes: recipes,
                isLoading: false,
            });
        } catch (e) {
            console.log('Recipe generation error:', e);
            set({
                recipes: [],
                isLoading: false,
                error: e instanceof Error ? e.message : 'Failed to generate recipes',
            });
        }
    },

    // Load favorites
    loadFavorites: async () => {
        // Don't set global loading since this might run in background
        try {
            const result = await apiService.getFavorites();
            // result.favorites contains objects with { id, favoritedAt, recipe }
            // We need to extract the recipe object and map it to our Recipe type
            if (result && Array.isArray(result.favorites)) {
                const favorites = result.favorites.map((f: any) => f.recipe);
                set({ favorites });
            }
        } catch (e) {
            console.log('Failed to load favorites:', e);
        }
    },

    // Toggle favorite
    toggleFavorite: async (recipe: Recipe) => {
        const { favorites } = get();
        const isFav = favorites.some(f => f.id === recipe.id);

        // Optimistic update
        if (isFav) {
            set({ favorites: favorites.filter(f => f.id !== recipe.id) });
        } else {
            set({ favorites: [...favorites, recipe] });
        }

        try {
            if (isFav) {
                await apiService.removeFavorite(recipe.id);
            } else {
                await apiService.addFavorite(recipe.id);
            }
        } catch (e) {
            console.log('Failed to toggle favorite:', e);
            // Revert on error
            set({ favorites });
            // Optionally show toast/alert here
        }
    },

    // Check if recipe is favorite
    isFavorite: (id: string) => {
        return get().favorites.some(f => f.id === id);
    },

    // Set selected meal type for filtering
    setSelectedMealType: (mealType) => {
        set({ selectedMealType: mealType });
    },

    // Get recipes filtered by meal type and sorted by availability
    getRecipesByMealType: (mealType, pantryItems) => {
        let recipes = [...get().recipes];

        // Filter by meal type if not 'all'
        if (mealType !== 'all') {
            recipes = recipes.filter(r => r.mealType === mealType);
        }

        // Sort by ingredient availability (highest first)
        recipes.sort((a, b) => {
            const aAvail = calculateAvailability(a, pantryItems);
            const bAvail = calculateAvailability(b, pantryItems);
            return bAvail - aAvail;
        });

        return recipes;
    },

    // Get recipes sorted by ingredient availability
    getRecommendedRecipes: (pantryItems: string[]) => {
        const recipes = [...get().recipes];
        recipes.sort((a, b) => {
            const aAvail = calculateAvailability(a, pantryItems);
            const bAvail = calculateAvailability(b, pantryItems);
            return bAvail - aAvail;
        });
        return recipes;
    },

    // Get recipe by ID
    getRecipeById: (id: string) => {
        return get().recipes.find(recipe => recipe.id === id);
    },
}));
