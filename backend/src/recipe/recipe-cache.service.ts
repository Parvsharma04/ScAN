import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class RecipeCacheService {
  constructor(private prisma: PrismaService) { }

  /**
   * Look up cached recipes by signature
   */
  async findRecipesBySignature(
    recipeSignature: string,
    limit: number = 5,
  ): Promise<any[] | null> {
    try {
      // Check if cache entries exist and are not expired
      const cacheEntries = await this.prisma.recipeCache.findMany({
        where: { recipeSignature },
        take: limit,
      });

      if (!cacheEntries || cacheEntries.length === 0) {
        return null; // Cache miss
      }

      // Check if first entry has expired (all with same signature expire together)
      if (new Date() > new Date(cacheEntries[0].expiresAt)) {
        // Cache expired, delete them all
        await this.prisma.recipeCache.deleteMany({
          where: { recipeSignature },
        });
        return null;
      }

      // Update hit count for all
      await this.prisma.recipeCache.updateMany({
        where: { recipeSignature },
        data: { hitCount: { increment: 1 } },
      });

      // Return the cached recipes as an array
      return cacheEntries.map(entry => this.formatRecipeForResponse(entry));
    } catch (error) {
      console.error('Error looking up recipe cache:', error);
      return null;
    }
  }

  /**
   * Look up recipes by tags (for recommendations)
   * Returns recipes that match some of the user's tags/constraints
   */
  async findRecipesByTags(
    tagsToMatch: string[],
    limit: number = 3,
  ): Promise<any[]> {
    try {
      const recipes = await this.prisma.recipeCache.findMany({
        where: {
          OR: tagsToMatch.map((tag) => ({
            tags: {
              array_contains: tag,
            },
          })),
          expiresAt: {
            gt: new Date(), // Only non-expired recipes
          },
        },
        take: limit,
        orderBy: {
          hitCount: 'desc', // Popular recipes first
        },
      });

      return recipes.map((recipe) => this.formatRecipeForResponse(recipe));
    } catch (error) {
      console.error('Error finding recipes by tags:', error);
      return [];
    }
  }

  /**
   * Store generated recipes in cache
   */
  async cacheRecipes(
    recipeSignature: string,
    recipes: any[],
    llmModel: string,
    promptVersion: string,
  ): Promise<void> {
    try {
      // Cache each recipe individually for flexibility
      // (recipes generated from the same signature can be reused separately)
      for (const recipe of recipes) {
        const tags = this.extractTags(recipe);
        const ttlDays = 30;
        const expiresAt = new Date();
        expiresAt.setDate(expiresAt.getDate() + ttlDays);

        await this.prisma.recipeCache.create({
          data: {
            recipeSignature,
            recipeName: recipe.name,
            description: recipe.description,
            prepTime: recipe.prepTime,
            cookTime: recipe.cookTime || 0,
            servings: recipe.servings || 2,
            difficulty: recipe.difficulty,
            cuisine: recipe.cuisine,
            mealType: recipe.mealType,
            ingredientsUsed: recipe.ingredients || [],
            missingIngredients: recipe.missingIngredients || [],
            tags,
            instructions: recipe.instructions,
            recipePayload: recipe,
            llmModel,
            promptVersion,
            vegetarian: recipe.vegetarian || false,
            vegan: recipe.vegan || false,
            glutenFree: recipe.glutenFree || false,
            missedIngredientsCount: recipe.missingIngredients?.length || 0,
            confidence: this.calculateConfidence(recipe),
            expiresAt,
          },
        });
      }
    } catch (error) {
      console.error('Error caching recipes:', error);
      // Non-critical - don't throw
    }
  }

  /**
   * Extract tags from recipe for better searchability
   */
  private extractTags(recipe: any): string[] {
    const tags: string[] = [];

    if (recipe.difficulty) tags.push(`difficulty_${recipe.difficulty}`);
    if (recipe.vegetarian) tags.push('vegetarian');
    if (recipe.vegan) tags.push('vegan');
    if (recipe.glutenFree) tags.push('gluten-free');

    // Add prep time bucket
    const prepTime = recipe.prepTime || 0;
    if (prepTime <= 15) tags.push('quick');
    else if (prepTime <= 30) tags.push('medium-time');
    else tags.push('time-consuming');

    // Add cuisine if present
    if (recipe.cuisine) tags.push(`cuisine_${recipe.cuisine.toLowerCase()}`);

    return tags;
  }

  /**
   * Calculate confidence score based on missing ingredients
   */
  private calculateConfidence(recipe: any): number {
    const missingCount = recipe.missingIngredients?.length || 0;
    const totalUsedIngredients = recipe.ingredients?.length || 1;

    // If no missing ingredients, confidence is 1.0
    if (missingCount === 0) return 1.0;

    // If missing > 3 ingredients, confidence is low
    if (missingCount > 3) return 0.4;

    // Otherwise, scale based on missing percentage
    const coverage = (totalUsedIngredients - missingCount) / totalUsedIngredients;
    return Math.max(0.5, coverage);
  }

  /**
   * Format recipe for API response
   */
  private formatRecipeForResponse(cacheEntry: any) {
    return {
      id: cacheEntry.id,
      recipeName: cacheEntry.recipeName,
      description: cacheEntry.description,
      prepTime: cacheEntry.prepTime,
      cookTime: cacheEntry.cookTime,
      servings: cacheEntry.servings,
      difficulty: cacheEntry.difficulty,
      cuisine: cacheEntry.cuisine,
      mealType: cacheEntry.mealType || 'other',
      ingredientsUsed: cacheEntry.ingredientsUsed,
      missingIngredients: cacheEntry.missingIngredients,
      missedIngredientsCount: cacheEntry.missedIngredientsCount,
      tags: cacheEntry.tags,
      instructions: cacheEntry.instructions,
      vegetarian: cacheEntry.vegetarian,
      vegan: cacheEntry.vegan,
      glutenFree: cacheEntry.glutenFree,
      confidence: cacheEntry.confidence,
      imageUrl: (cacheEntry.recipePayload as any)?.imageUrl || null,
      fromCache: true,
    };
  }

  /**
   * Clean up expired cache entries (can be run as periodic task)
   */
  async cleanupExpiredCache(): Promise<number> {
    try {
      const result = await this.prisma.recipeCache.deleteMany({
        where: {
          expiresAt: {
            lt: new Date(),
          },
        },
      });
      return result.count;
    } catch (error) {
      console.error('Error cleaning up recipe cache:', error);
      return 0;
    }
  }

  /**
   * Get cache statistics
   */
  async getCacheStats(): Promise<{
    totalCached: number;
    activeCached: number;
    expiredCached: number;
    totalHits: number;
  }> {
    try {
      const total = await this.prisma.recipeCache.count();
      const active = await this.prisma.recipeCache.count({
        where: {
          expiresAt: {
            gt: new Date(),
          },
        },
      });
      const expired = total - active;

      const stats = await this.prisma.recipeCache.aggregate({
        _sum: {
          hitCount: true,
        },
      });

      return {
        totalCached: total,
        activeCached: active,
        expiredCached: expired,
        totalHits: stats._sum?.hitCount || 0,
      };
    } catch (error) {
      console.error('Error getting cache stats:', error);
      return {
        totalCached: 0,
        activeCached: 0,
        expiredCached: 0,
        totalHits: 0,
      };
    }
  }
}
