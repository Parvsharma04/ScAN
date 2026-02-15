import { Module } from '@nestjs/common';
import { AppConfigModule } from '../config/config.module';
import { DatabaseModule } from '../database/database.module';
import { FavoriteService } from './favorite.service';
import { GeminiLLMProvider } from './llm/gemini-llm.provider';
import { GroqLLMProvider } from './llm/groq-llm.provider';
import { LLMAdapterService } from './llm/llm-adapter.service';
import { RecipePromptService } from './llm/recipe-prompt.service';
import { RecipeCacheService } from './recipe-cache.service';
import { RecipeLLMService } from './recipe-llm.service';
import { RecipeSignatureService } from './recipe-signature.service';
import { RecipeController } from './recipe.controller';
import { RecipeService } from './recipe.service';
import { ImageSearchService } from './image-search.service';

@Module({
  imports: [DatabaseModule, AppConfigModule],
  controllers: [RecipeController],
  providers: [
    RecipeService,
    RecipeSignatureService,
    RecipeLLMService, // Keep for backward compatibility
    RecipeCacheService,
    // Shared prompt service
    RecipePromptService,
    // LLM Adapter Pattern providers
    GroqLLMProvider,
    GeminiLLMProvider,
    LLMAdapterService,
    ImageSearchService,
    FavoriteService,
  ],
  exports: [RecipeService, LLMAdapterService, FavoriteService],
})
export class RecipeModule { }
