import { IsArray, IsOptional, IsString } from 'class-validator';

export class GenerateRecipeDto {
  @IsOptional()
  @IsString()
  dishType?: string; // "curry", "rice", "bread", "salad", etc.

  @IsOptional()
  @IsString()
  ethnicity?: string; // "indian", "italian", "thai", "mexican", etc.

  @IsOptional()
  @IsString()
  mealType?: string; // "breakfast", "lunch", "dinner", "snacks", "beverages"

  @IsOptional()
  @IsArray()
  dietaryRestrictions?: any[]; // "vegetarian", "vegan", "gluten-free", etc. (stored as JSON)
}

export class RecipeResponse {
  id: string;
  recipeName: string;
  description?: string;
  prepTime: number;
  cookTime?: number;
  servings?: number;
  difficulty: string;
  cuisine?: string;
  ingredientsUsed: any[]; // JSON array from Prisma
  missingIngredients: any[]; // JSON array from Prisma
  missedIngredientsCount: number;
  tags: any[]; // JSON array from Prisma
  instructions: string;
  vegetarian: boolean;
  vegan: boolean;
  glutenFree: boolean;
  confidence: number;
  fromCache: boolean; // indicates if this came from cache or LLM
}

export class RecipesListResponse {
  recipes: RecipeResponse[];
  cacheHit: boolean;
  llmCalled: boolean;
  totalRecipes: number;
  generatedAt: string;
}
