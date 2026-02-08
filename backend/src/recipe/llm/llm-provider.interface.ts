/**
 * LLM Provider Interface
 * Defines the contract that all LLM providers must implement
 */
export interface LLMRecipeResponse {
  recipes: Array<{
    name: string;
    description?: string;
    prepTime: number;
    cookTime?: number;
    servings?: number;
    difficulty: 'easy' | 'medium' | 'hard';
    mealType?: 'breakfast' | 'lunch' | 'dinner' | 'snacks' | 'beverages' | 'other';
    ingredients: string[];
    missingIngredients: string[];
    instructions: string;
    tips?: string[];
    vegetarian?: boolean;
    vegan?: boolean;
    glutenFree?: boolean;
  }>;
}

export interface LLMProvider {
  /**
   * Generate recipes based on available ingredients and constraints
   */
  generateRecipes(
    availableIngredients: string[],
    dishType: string | null,
    ethnicity: string | null,
    dietaryRestrictions: string[] | any[],
    mealType?: string | null,
  ): Promise<LLMRecipeResponse>;

  /**
   * Get the name of this provider
   */
  getProviderName(): string;

  /**
   * Check if the provider is properly configured
   */
  isConfigured(): boolean;
}

export interface LLMGenerationOptions {
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  topK?: number;
}
