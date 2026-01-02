import {
    BadRequestException,
    Body,
    Controller,
    Get,
    Post,
    Request,
    UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { GenerateRecipeDto, RecipesListResponse } from './dtos/recipe.dto';
import { RecipeService } from './recipe.service';

@Controller('recipes')
@UseGuards(JwtAuthGuard)
export class RecipeController {
  constructor(private recipeService: RecipeService) {}

  /**
   * POST /recipes/generate
   * Generate recipe recommendations based on user's pantry
   */
  @Post('generate')
  async generateRecipes(
    @Request() req: any,
    @Body() dto: GenerateRecipeDto,
  ): Promise<RecipesListResponse> {
    try {
      const result = await this.recipeService.generateRecipes(req.user.userId, dto);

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
