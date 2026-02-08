import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { GenerateRecipeDto } from './dtos/recipe.dto';
import { LLMAdapterService } from './llm/llm-adapter.service';
import { RecipeCacheService } from './recipe-cache.service';
import { RecipeLLMService } from './recipe-llm.service';
import { RecipeSignatureService } from './recipe-signature.service';
import { ImageSearchService } from './image-search.service';

@Injectable()
export class RecipeService {
  constructor(
    private prisma: PrismaService,
    private signatureService: RecipeSignatureService,
    private llmService: RecipeLLMService, // Keep for backward compatibility
    private llmAdapter: LLMAdapterService, // New adapter service
    private cacheService: RecipeCacheService,
    private imageSearchService: ImageSearchService,
  ) { }

  /**
   * Main endpoint: Generate recipes based on user's pantry
   * Flow:
   * 1. Get user's pantry items
   * 2. Generate recipe signature
   * 3. Check cache for matching recipes
   * 4. If cache hit, return with recommendations
   * 5. If cache miss, call LLM, validate, cache, and return
   */
  async generateRecipes(
    userId: string,
    dto: GenerateRecipeDto,
  ): Promise<{
    recipes: any[];
    cacheHit: boolean;
    llmCalled: boolean;
    cachedRecommendations?: any[];
  }> {
    try {
      // 1. Get user's pantry items
      const pantryItems = await this.prisma.pantryItem.findMany({
        where: { userId },
        select: {
          ingredientName: true,
          quantity: true,
        },
      });

      // Extract ingredient names (works with empty pantry for discovery mode)
      const availableIngredients = this.signatureService.extractIngredientsFromPantry(
        pantryItems,
      );

      // 2. Normalize inputs
      const normalizedDishType = this.signatureService.normalizeDishType(dto.dishType || null);
      const normalizedEthnicity = this.signatureService.normalizeCuisine(dto.ethnicity || null);
      const normalizedRestrictions = this.signatureService.normalizeDietaryRestrictions(
        dto.dietaryRestrictions || [],
      );
      const mealType = dto.mealType || null;

      // 3. Generate recipe signature
      const recipeSignature = this.signatureService.generateSignature(
        availableIngredients,
        normalizedDishType,
        normalizedEthnicity,
        normalizedRestrictions,
      );

      // 4. Try to find cached recipes
      let cachedRecipes = await this.cacheService.findRecipesBySignature(recipeSignature, 5);

      // 5. If cache hit, also try to find recommendations by tags
      let cachedRecommendations: any[] = [];
      if (cachedRecipes && cachedRecipes.length > 0) {
        // Extract tags from cached recipes
        const tags = new Set<string>();
        cachedRecipes.forEach((r) => {
          r.tags?.forEach((tag: string) => tags.add(tag));
        });

        // Find similar recipes by tags
        cachedRecommendations = await this.cacheService.findRecipesByTags(
          Array.from(tags),
          3,
        );

        // Log the cache hit
        await this.logRecipeRequest(
          userId,
          normalizedDishType,
          normalizedEthnicity,
          availableIngredients,
          normalizedRestrictions,
          recipeSignature,
          true,
          false,
          cachedRecipes.length,
        );

        return {
          recipes: cachedRecipes,
          cacheHit: true,
          llmCalled: false,
          cachedRecommendations,
        };
      }

      // 6. Cache miss - call LLM using adapter
      const llmResponse = await this.llmAdapter.generateRecipes(
        availableIngredients,
        normalizedDishType,
        normalizedEthnicity,
        normalizedRestrictions,
        mealType,
      );

      // 7. Validate and normalize LLM response
      const validatedRecipes = this.validateAndNormalizeRecipes(
        llmResponse.recipes,
        availableIngredients,
      );

      if (validatedRecipes.length === 0) {
        throw new BadRequestException(
          'Failed to generate valid recipes. Please try again.',
        );
      }

      // 7.5 Fetch images for recipes
      // We do this in parallel to speed it up
      await Promise.all(
        validatedRecipes.map(async (recipe) => {
          try {
            const imageUrl = await this.imageSearchService.searchImage(recipe.name);
            if (imageUrl) {
              recipe.imageUrl = imageUrl;
            }
          } catch (e) {
            console.warn(`Failed to fetch image for recipe ${recipe.name}`, e);
          }
        })
      );

      // 8. Cache the validated recipes
      await this.cacheService.cacheRecipes(
        recipeSignature,
        validatedRecipes,
        'gemini-1.5-pro',
        'v1',
      );

      // 9. Format response
      const formattedRecipes = validatedRecipes.map((recipe) => ({
        id: `recipe_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        recipeName: recipe.name,
        imageUrl: recipe.imageUrl,
        description: recipe.description,
        prepTime: recipe.prepTime,
        cookTime: recipe.cookTime || 0,
        servings: recipe.servings || 2,
        difficulty: recipe.difficulty,
        mealType: recipe.mealType || 'other',
        cuisine: normalizedEthnicity,
        ingredientsUsed: recipe.ingredients,
        missingIngredients: recipe.missingIngredients,
        missedIngredientsCount: recipe.missingIngredients?.length || 0,
        tags: this.extractTags(recipe),
        instructions: recipe.instructions,
        vegetarian: recipe.vegetarian || false,
        vegan: recipe.vegan || false,
        glutenFree: recipe.glutenFree || false,
        confidence: this.calculateConfidence(recipe, availableIngredients),
        fromCache: false,
      }));

      // 10. Log the request
      await this.logRecipeRequest(
        userId,
        normalizedDishType,
        normalizedEthnicity,
        availableIngredients,
        normalizedRestrictions,
        recipeSignature,
        false,
        true,
        formattedRecipes.length,
      );

      return {
        recipes: formattedRecipes,
        cacheHit: false,
        llmCalled: true,
      };
    } catch (error) {
      console.error('Error in generateRecipes:', error);
      throw error;
    }
  }

  /**
   * Validate and normalize LLM recipe response
   */
  private validateAndNormalizeRecipes(
    recipes: any[],
    availableIngredients: string[],
  ): any[] {
    const normalizedAvailable = availableIngredients.map(ing => ing.toLowerCase().trim());

    return recipes
      .filter((recipe) => {
        // Validate required fields
        if (!recipe.name || !recipe.instructions) {
          console.log(`❌ Recipe rejected (missing fields): ${recipe.name}`);
          return false;
        }

        // Check ingredient overlap using fuzzy matching
        const recipeIngredients = recipe.ingredients || [];
        const matchedCount = recipeIngredients.filter((ing: string) => {
          const ingLower = ing.toLowerCase().trim();
          // Check if any available ingredient contains or is contained by recipe ingredient
          return normalizedAvailable.some(avail =>
            avail.includes(ingLower) || ingLower.includes(avail)
          );
        }).length;

        const usedCount = recipeIngredients.length;
        if (usedCount === 0) {
          console.log(`❌ Recipe rejected (no ingredients): ${recipe.name}`);
          return false;
        }

        const coverage = matchedCount / usedCount;
        console.log(`📊 Recipe "${recipe.name}": ${matchedCount}/${usedCount} ingredients matched (${Math.round(coverage * 100)}%)`);

        // Accept recipes with at least 30% match or if we have fewer than 3 pantry items
        if (coverage >= 0.3 || normalizedAvailable.length < 3) {
          return true;
        }

        console.log(`❌ Recipe rejected (low coverage): ${recipe.name}`);
        return false;
      })
      .map((recipe) => ({
        name: recipe.name,
        description: recipe.description || '',
        prepTime: Math.max(5, recipe.prepTime || 10),
        cookTime: Math.max(0, recipe.cookTime || 0),
        servings: Math.max(1, recipe.servings || 2),
        difficulty: ['easy', 'medium', 'hard'].includes(recipe.difficulty)
          ? recipe.difficulty
          : 'medium',
        mealType: ['breakfast', 'lunch', 'dinner', 'snacks', 'beverages'].includes(recipe.mealType)
          ? recipe.mealType
          : 'other',
        ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
        missingIngredients: Array.isArray(recipe.missingIngredients)
          ? recipe.missingIngredients.filter((ing: string) =>
            !normalizedAvailable.some(avail =>
              avail.includes(ing.toLowerCase()) || ing.toLowerCase().includes(avail)
            ),
          )
          : [],
        instructions: recipe.instructions,
        tips: Array.isArray(recipe.tips) ? recipe.tips : [],
        vegetarian: recipe.vegetarian === true,
        vegan: recipe.vegan === true,
        glutenFree: recipe.glutenFree === true,
      }));
  }

  /**
   * Extract tags from recipe
   */
  private extractTags(recipe: any): string[] {
    const tags: string[] = [];

    if (recipe.difficulty) tags.push(`difficulty_${recipe.difficulty}`);
    if (recipe.vegetarian) tags.push('vegetarian');
    if (recipe.vegan) tags.push('vegan');
    if (recipe.glutenFree) tags.push('gluten-free');

    const prepTime = recipe.prepTime || 0;
    if (prepTime <= 15) tags.push('quick');
    else if (prepTime <= 30) tags.push('medium-time');
    else tags.push('time-consuming');

    return tags;
  }

  /**
   * Calculate confidence based on available ingredients
   */
  private calculateConfidence(recipe: any, availableIngredients: string[]): number {
    const missingCount = recipe.missingIngredients?.length || 0;
    const totalUsed = recipe.ingredients?.length || 1;

    if (missingCount === 0) return 1.0;
    if (missingCount > 3) return 0.4;

    const coverage = (totalUsed - missingCount) / totalUsed;
    return Math.max(0.5, coverage);
  }

  /**
   * Log recipe request for analytics
   */
  private async logRecipeRequest(
    userId: string,
    dishType: string | null,
    ethnicity: string | null,
    ingredients: string[],
    constraints: string[],
    signature: string,
    cacheHit: boolean,
    llmCalled: boolean,
    responseCount: number,
  ): Promise<void> {
    try {
      await this.prisma.recipeRequest.create({
        data: {
          userId,
          dishType,
          ethnicity,
          ingredients,
          constraints,
          recipeSignature: signature,
          cachedRecipesUsed: cacheHit,
          llmCalled,
          responseCount,
        },
      });
    } catch (error) {
      console.error('Error logging recipe request:', error);
      // Non-critical, don't throw
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<any> {
    return this.cacheService.getCacheStats();
  }

  /**
   * Clean up expired recipes (admin function)
   */
  async cleanupExpiredRecipes(): Promise<{ deleted: number }> {
    const deleted = await this.cacheService.cleanupExpiredCache();
    return { deleted };
  }
}
