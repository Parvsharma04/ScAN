import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { User } from '../auth/decorators/user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import {
  GenerateRecipesDto,
  RecipeListResponse,
  RecipeResponse,
} from './dtos/recipe.dto';
import { RecipeService } from './recipe.service';

@Controller('recipes')
@UseGuards(JwtAuthGuard)
export class RecipeController {
  constructor(private readonly recipes: RecipeService) {}

  /** Suggestions for the current pantry, best matches and expiring items first. */
  @Post('suggestions')
  @HttpCode(200)
  suggest(
    @User('id') userId: string,
    @Body() dto: GenerateRecipesDto,
  ): Promise<RecipeListResponse> {
    return this.recipes.suggest(userId, dto);
  }

  @Get('favorites')
  favorites(@User('id') userId: string): Promise<RecipeResponse[]> {
    return this.recipes.favorites(userId);
  }

  @Get(':id')
  getById(
    @User('id') userId: string,
    @Param('id') id: string,
  ): Promise<RecipeResponse> {
    return this.recipes.getById(userId, id);
  }

  @Post(':id/favorite')
  @HttpCode(200)
  favorite(
    @User('id') userId: string,
    @Param('id') id: string,
  ): Promise<{ isFavorite: boolean }> {
    return this.recipes.setFavorite(userId, id, true);
  }

  @Delete(':id/favorite')
  unfavorite(
    @User('id') userId: string,
    @Param('id') id: string,
  ): Promise<{ isFavorite: boolean }> {
    return this.recipes.setFavorite(userId, id, false);
  }
}
