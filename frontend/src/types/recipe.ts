export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'beverages' | 'other';

export const MEAL_TYPES: { id: MealType; label: string; icon: string }[] = [
    { id: 'breakfast', label: 'Breakfast', icon: 'sunny-outline' },
    { id: 'lunch', label: 'Lunch', icon: 'restaurant-outline' },
    { id: 'dinner', label: 'Dinner', icon: 'moon-outline' },
    { id: 'snacks', label: 'Snacks', icon: 'cafe-outline' },
    { id: 'beverages', label: 'Beverages', icon: 'beer-outline' },
];

export interface Recipe {
    id: string;
    name: string;
    imageUrl: string;
    prepTimeMinutes: number;
    cookTimeMinutes: number;
    ingredients: RecipeIngredient[];
    instructions: string[];
    category: string;
    servings: number;
    difficulty: 'easy' | 'medium' | 'hard';
    mealType: MealType;
}

export interface RecipeIngredient {
    name: string;
    quantity: number;
    unit: string;
    optional: boolean;
}

// Get total cooking time
export function getTotalTime(recipe: Recipe): number {
    return recipe.prepTimeMinutes + recipe.cookTimeMinutes;
}

// Calculate ingredient availability percentage
export function calculateAvailability(recipe: Recipe, pantryItems: string[]): number {
    if (recipe.ingredients.length === 0) return 0;

    const pantryLower = pantryItems.map(i => i.toLowerCase());
    const availableCount = recipe.ingredients.filter(ingredient =>
        pantryLower.some(item => item.includes(ingredient.name.toLowerCase()))
    ).length;

    return (availableCount / recipe.ingredients.length) * 100;
}

// Get list of missing ingredients
export function getMissingIngredients(recipe: Recipe, pantryItems: string[]): RecipeIngredient[] {
    const pantryLower = pantryItems.map(i => i.toLowerCase());
    return recipe.ingredients.filter(ingredient =>
        !pantryLower.some(item => item.includes(ingredient.name.toLowerCase()))
    );
}

// Get list of available ingredients
export function getAvailableIngredients(recipe: Recipe, pantryItems: string[]): RecipeIngredient[] {
    const pantryLower = pantryItems.map(i => i.toLowerCase());
    return recipe.ingredients.filter(ingredient =>
        pantryLower.some(item => item.includes(ingredient.name.toLowerCase()))
    );
}

// Get ingredient display text
export function getIngredientDisplayText(ingredient: RecipeIngredient): string {
    return `${ingredient.quantity} ${ingredient.unit} ${ingredient.name}${ingredient.optional ? ' (optional)' : ''}`;
}

// Parse ingredient from string format like "2 cups rice"
function ingredientFromString(text: string): RecipeIngredient {
    const trimmed = text.trim();
    const match = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)?\s+(.+)$/.exec(trimmed);

    if (match) {
        return {
            quantity: parseFloat(match[1] || '1'),
            unit: match[2] || '',
            name: match[3] || trimmed,
            optional: false,
        };
    }

    return {
        name: trimmed,
        quantity: 1,
        unit: '',
        optional: false,
    };
}

// Parse from API response
export function recipeFromJson(json: Record<string, unknown>): Recipe {
    // Parse ingredients
    const parseIngredients = (data: unknown): RecipeIngredient[] => {
        if (!data || !Array.isArray(data)) return [];

        return data.map((item: unknown) => {
            if (typeof item === 'string') {
                return ingredientFromString(item);
            }
            if (typeof item === 'object' && item !== null) {
                const obj = item as Record<string, unknown>;
                return {
                    name: String(obj.name ?? ''),
                    quantity: Number(obj.quantity ?? 1),
                    unit: String(obj.unit ?? ''),
                    optional: Boolean(obj.optional ?? false),
                };
            }
            return { name: String(item), quantity: 1, unit: '', optional: false };
        });
    };

    // Parse instructions
    const parseInstructions = (data: unknown): string[] => {
        if (!data) return [];

        if (typeof data === 'string') {
            return data
                .split(/\n|(?=\d+\.)/)
                .map(s => s.trim())
                .filter(s => s.length > 0);
        }

        if (Array.isArray(data)) {
            return data.map(s => String(s));
        }

        return [];
    };

    // Parse meal type
    const parseMealType = (data: unknown): MealType => {
        const validTypes: MealType[] = ['breakfast', 'lunch', 'dinner', 'snacks', 'beverages', 'other'];
        const type = String(data ?? 'other').toLowerCase() as MealType;
        return validTypes.includes(type) ? type : 'other';
    };

    return {
        id: String(json.id ?? ''),
        name: (json.recipeName ?? json.name ?? 'Unknown Recipe') as string,
        imageUrl: (json.imageUrl ?? '') as string,
        prepTimeMinutes: Number(json.prepTime ?? 0),
        cookTimeMinutes: Number(json.cookTime ?? 0),
        ingredients: parseIngredients(json.ingredientsUsed ?? json.ingredients),
        instructions: parseInstructions(json.instructions),
        category: (json.cuisine ?? json.category ?? 'Other') as string,
        servings: Number(json.servings ?? 2),
        difficulty: (json.difficulty as Recipe['difficulty']) ?? 'medium',
        mealType: parseMealType(json.mealType),
    };
}
