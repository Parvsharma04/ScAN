import { create } from 'zustand';
import { apiService } from '../services/api-service';
import { Recipe, RecipeIngredient, calculateAvailability } from '../types/recipe';

// Demo recipes for Indian cuisine (fallback for offline mode)
const DEMO_RECIPES: Recipe[] = [
    {
        id: '1',
        name: 'Aloo Gobi',
        imageUrl: 'https://via.placeholder.com/300x200?text=Aloo+Gobi',
        prepTimeMinutes: 15,
        cookTimeMinutes: 25,
        category: 'Main Course',
        difficulty: 'easy',
        servings: 4,
        ingredients: [
            { name: 'Potato', quantity: 2, unit: 'medium', optional: false },
            { name: 'Cauliflower', quantity: 1, unit: 'head', optional: false },
            { name: 'Onion', quantity: 1, unit: 'large', optional: false },
            { name: 'Tomato', quantity: 2, unit: 'medium', optional: false },
            { name: 'Turmeric', quantity: 1, unit: 'tsp', optional: false },
            { name: 'Cumin seeds', quantity: 1, unit: 'tsp', optional: false },
            { name: 'Ginger', quantity: 1, unit: 'inch', optional: false },
            { name: 'Green chili', quantity: 2, unit: 'pieces', optional: true },
        ],
        instructions: [
            'Heat oil in a pan and add cumin seeds',
            'Add chopped onions and sauté until golden',
            'Add ginger, green chili, and tomatoes',
            'Add turmeric and other spices',
            'Add potato and cauliflower pieces',
            'Cover and cook until vegetables are tender',
            'Garnish with coriander and serve hot',
        ],
    },
    {
        id: '2',
        name: 'Dal Tadka',
        imageUrl: 'https://via.placeholder.com/300x200?text=Dal+Tadka',
        prepTimeMinutes: 10,
        cookTimeMinutes: 30,
        category: 'Main Course',
        difficulty: 'easy',
        servings: 4,
        ingredients: [
            { name: 'Toor dal', quantity: 1, unit: 'cup', optional: false },
            { name: 'Onion', quantity: 1, unit: 'medium', optional: false },
            { name: 'Tomato', quantity: 2, unit: 'medium', optional: false },
            { name: 'Garlic', quantity: 4, unit: 'cloves', optional: false },
            { name: 'Cumin seeds', quantity: 1, unit: 'tsp', optional: false },
            { name: 'Turmeric', quantity: 0.5, unit: 'tsp', optional: false },
            { name: 'Red chili powder', quantity: 1, unit: 'tsp', optional: true },
        ],
        instructions: [
            'Pressure cook dal with turmeric and salt',
            'Heat ghee in a pan for tadka',
            'Add cumin seeds and let them crackle',
            'Add garlic, onions, and tomatoes',
            'Add red chili powder',
            'Pour tadka over cooked dal',
            'Garnish with coriander and serve',
        ],
    },
    {
        id: '3',
        name: 'Paneer Butter Masala',
        imageUrl: 'https://via.placeholder.com/300x200?text=Paneer+Butter+Masala',
        prepTimeMinutes: 20,
        cookTimeMinutes: 25,
        category: 'Main Course',
        difficulty: 'medium',
        servings: 4,
        ingredients: [
            { name: 'Paneer', quantity: 250, unit: 'grams', optional: false },
            { name: 'Tomato', quantity: 4, unit: 'large', optional: false },
            { name: 'Onion', quantity: 2, unit: 'medium', optional: false },
            { name: 'Cashews', quantity: 10, unit: 'pieces', optional: false },
            { name: 'Butter', quantity: 3, unit: 'tbsp', optional: false },
            { name: 'Cream', quantity: 0.5, unit: 'cup', optional: false },
            { name: 'Ginger-garlic paste', quantity: 1, unit: 'tbsp', optional: false },
        ],
        instructions: [
            'Make tomato-onion puree',
            'Heat butter in a pan',
            'Add ginger-garlic paste and sauté',
            'Add tomato puree and cook',
            'Add spices and cashew paste',
            'Add paneer cubes',
            'Add cream and simmer',
            'Garnish with kasuri methi',
        ],
    },
];

export interface RecipeState {
    recipes: Recipe[];
    isLoading: boolean;
    error: string | null;
}

export interface RecipeActions {
    generateRecipes: (params?: {
        dishType?: string;
        ethnicity?: string;
        dietaryRestrictions?: string[];
    }) => Promise<void>;
    getRecommendedRecipes: (pantryItems: string[]) => Recipe[];
    getRecipeById: (id: string) => Recipe | undefined;
}

export const useRecipeStore = create<RecipeState & RecipeActions>((set, get) => ({
    // Initial state with demo recipes
    recipes: DEMO_RECIPES,
    isLoading: false,
    error: null,

    // Generate recipes from backend
    generateRecipes: async (params) => {
        set({ isLoading: true, error: null });
        try {
            const recipes = await apiService.generateRecipes(params);
            set({
                recipes: recipes.length > 0 ? recipes : DEMO_RECIPES,
                isLoading: false,
            });
        } catch (e) {
            console.log('Recipe generation error:', e);
            // Keep demo recipes on error
            set({
                recipes: DEMO_RECIPES,
                isLoading: false,
                error: e instanceof Error ? e.message : 'Failed to generate recipes',
            });
        }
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
