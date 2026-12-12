import { IsBoolean, IsIn, IsOptional } from 'class-validator';

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'snack'] as const;

export class GenerateRecipesDto {
  @IsOptional()
  @IsIn(MEAL_TYPES)
  mealType?: string;

  /** Skip the cache and ask for fresh ideas. */
  @IsOptional()
  @IsBoolean()
  refresh?: boolean;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  /** True when something in the pantry covers it (or it's a staple like salt). */
  have: boolean;
  /** True when the matching pantry item should be used soon. */
  useSoon: boolean;
}

export interface RecipeResponse {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: string;
  mealType: string;
  cuisine: string | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  tips: string[];
  missingCount: number;
  /** Pantry items this recipe uses up that are close to expiring. */
  usesSoon: string[];
  isFavorite: boolean;
  /** Allergy or diet problems found by our checks. Generated lists never include such recipes. */
  conflicts: string[];
}

export interface RecipeListResponse {
  recipes: RecipeResponse[];
  fromCache: boolean;
}
