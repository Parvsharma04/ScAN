import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { RecipeCacheService } from './recipe-cache.service';
import { RecipeLLMService } from './recipe-llm.service';
import { RecipeSignatureService } from './recipe-signature.service';
import { RecipeController } from './recipe.controller';
import { RecipeService } from './recipe.service';

@Module({
  imports: [DatabaseModule],
  controllers: [RecipeController],
  providers: [
    RecipeService,
    RecipeSignatureService,
    RecipeLLMService,
    RecipeCacheService,
  ],
  exports: [RecipeService],
})
export class RecipeModule {}
