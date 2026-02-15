import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GenerateRecipeDto, RecipesListResponse } from './dtos/recipe.dto';
import { FavoriteService } from './favorite.service';
import { RecipeService } from './recipe.service';

import { User } from '../auth/decorators/user.decorator';

@Controller('recipes')
@UseGuards(JwtAuthGuard)
export class RecipeController {
  constructor(
    private recipeService: RecipeService,
    private favoriteService: FavoriteService,
  ) { }

  /**
   * POST /recipes/generate
   * Generate recipe recommendations based on user's pantry
   */
  @Post('generate')
  async generateRecipes(
    @User('id') userId: string,
    @Body() dto: GenerateRecipeDto,
  ): Promise<RecipesListResponse> {
    try {
      const result = await this.recipeService.generateRecipes(userId, dto);

      return {
        recipes: result.recipes,
        cacheHit: result.cacheHit,
        llmCalled: result.llmCalled,
        totalRecipes: result.recipes.length,
        generatedAt: new Date().toISOString(),
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new BadRequestException(
        error.message || 'Failed to generate recipes',
      );
    }
  }

  /**
   * POST /recipes/:id/favorite
   * Add a recipe to favorites
   */
  @Post(':id/favorite')
  async addFavorite(@User('id') userId: string, @Param('id') recipeId: string) {
    return this.favoriteService.addFavorite(userId, recipeId);
  }

  /**
   * DELETE /recipes/:id/favorite
   * Remove a recipe from favorites
   */
  @Delete(':id/favorite')
  async removeFavorite(@User('id') userId: string, @Param('id') recipeId: string) {
    return this.favoriteService.removeFavorite(userId, recipeId);
  }

  /**
   * GET /recipes/favorites
   * Get user's favorite recipes
   */
  @Get('favorites')
  async getFavorites(@User('id') userId: string) {
    return this.favoriteService.getFavorites(userId);
  }

  /**
   * POST /recipes/:id/share
   * Generate a share link for a recipe
   */
  @Post(':id/share')
  async shareRecipe(
    @User('id') userId: string,
    @Param('id') recipeId: string,
    @Body('platform') platform?: string,
  ) {
    return this.favoriteService.createShareLink(recipeId, userId, platform);
  }

  /**
   * GET /recipes/shared/:token
   * Get a shared recipe by token
   */
  @Get('shared/:token')
  async getSharedRecipe(@Param('token') token: string) {
    return this.favoriteService.getSharedRecipe(token);
  }

  /**
   * GET /recipes/cache-stats
   * Get cache statistics (for monitoring)
   */
  @Get('cache-stats')
  async getCacheStats() {
    return this.recipeService.getCacheStats();
  }

  /**
   * POST /recipes/cleanup
   * Clean up expired recipes (admin function)
   */
  @Post('cleanup')
  async cleanupExpiredRecipes() {
    return this.recipeService.cleanupExpiredRecipes();
  }
}

