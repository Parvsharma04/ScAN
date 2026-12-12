import { Module } from '@nestjs/common';
import { ImageSearchService } from './image-search.service';
import { RecipeController } from './recipe.controller';
import { RecipeService } from './recipe.service';

@Module({
  controllers: [RecipeController],
  providers: [RecipeService, ImageSearchService],
})
export class RecipeModule {}
