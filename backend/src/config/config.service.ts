import { Injectable } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

@Injectable()
export class AppConfigService {
  constructor(private nestConfigService: NestConfigService) { }

  // Server
  get port(): number {
    return this.nestConfigService.get<number>('PORT', 3000);
  }

  get nodeEnv(): string {
    return this.nestConfigService.get<string>('NODE_ENV', 'development');
  }

  // Database
  get databaseUrl(): string {
    return this.nestConfigService.get<string>('DATABASE_URL', 'file:./dev.db');
  }

  // JWT
  get jwtSecret(): string {
    const secret = this.nestConfigService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error(
        'JWT_SECRET is not configured. Please set it in .env file',
      );
    }
    return secret;
  }

  get jwtExpiresIn(): string {
    return this.nestConfigService.get<string>('JWT_EXPIRES_IN', '24h');
  }

  // Google Vision API
  get googleVisionApiKey(): string | undefined {
    return this.nestConfigService.get<string>('GOOGLE_VISION_API_KEY');
  }

  // Gemini LLM
  get geminiApiKey(): string | undefined {
    return this.nestConfigService.get<string>('GEMINI_API_KEY');
  }

  // Groq LLM
  get groqApiKey(): string | undefined {
    return this.nestConfigService.get<string>('GROQ_API_KEY');
  }

  // Pexels API (for images)
  get pexelsApiKey(): string | undefined {
    return this.nestConfigService.get<string>('PEXELS_API_KEY');
  }

  // Image Provider (pixels, unsplash, etc - currently only pexels implemented)
  get imageProvider(): string {
    return this.nestConfigService.get<string>('IMAGE_PROVIDER', 'pexels');
  }

  // LLM Provider Selection (groq, gemini)
  get llmProvider(): string {
    return this.nestConfigService.get<string>('LLM_PROVIDER', 'groq');
  }

  // OpenFoodFacts
  get openFoodFactsApiUrl(): string {
    return this.nestConfigService.get<string>(
      'OPEN_FOOD_FACTS_API_URL',
      'https://world.openfoodfacts.org/api/v0',
    );
  }

  // Feature Flags
  get enableRecipeGeneration(): boolean {
    return this.nestConfigService.get<boolean>(
      'ENABLE_RECIPE_GENERATION',
      true,
    );
  }

  // Logging
  get logLevel(): string {
    return this.nestConfigService.get<string>('LOG_LEVEL', 'info');
  }

  // Is Production
  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  // Is Development
  get isDevelopment(): boolean {
    return this.nodeEnv === 'development';
  }

  // Validate that critical configs are set
  validateConfig(): void {
    const requiredConfigs = ['JWT_SECRET'];

    if (this.enableRecipeGeneration && !this.geminiApiKey && !this.groqApiKey) {
      console.warn(
        '⚠️ WARNING: Neither GROQ_API_KEY nor GEMINI_API_KEY is set. Recipe generation will fail.',
      );
    }

    if (!this.googleVisionApiKey) {
      console.warn(
        '⚠️ WARNING: GOOGLE_VISION_API_KEY is not set. Image scanning will fail.',
      );
    }

    for (const config of requiredConfigs) {
      const value = this.nestConfigService.get<string>(config);
      if (!value) {
        throw new Error(
          `Critical configuration missing: ${config}. Please set it in .env file`,
        );
      }
    }
  }
}
