import { Injectable, Logger } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';

/** Typed access to environment variables, with sensible defaults. */
@Injectable()
export class AppConfigService {
  private readonly logger = new Logger('Config');

  constructor(private readonly env: NestConfigService) {}

  get port(): number {
    return Number(this.env.get<string>('PORT', '3000'));
  }

  get nodeEnv(): string {
    return this.env.get<string>('NODE_ENV', 'development');
  }

  get isProduction(): boolean {
    return this.nodeEnv === 'production';
  }

  get jwtSecret(): string {
    const secret = this.env.get<string>('JWT_SECRET');
    if (!secret)
      throw new Error('JWT_SECRET is not set. Add it to backend/.env');
    return secret;
  }

  get jwtExpiresIn(): string {
    return this.env.get<string>('JWT_EXPIRES_IN', '30d');
  }

  /** Comma-separated list of allowed web origins. Empty means "allow all". */
  get corsOrigins(): string[] {
    return (this.env.get<string>('CORS_ORIGINS') ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean);
  }

  get llmProvider(): string {
    return this.env.get<string>('LLM_PROVIDER', 'groq');
  }

  get groqApiKey(): string | undefined {
    return this.env.get<string>('GROQ_API_KEY') || undefined;
  }

  get groqModel(): string {
    return this.env.get<string>('GROQ_MODEL', 'openai/gpt-oss-120b');
  }

  get geminiApiKey(): string | undefined {
    return this.env.get<string>('GEMINI_API_KEY') || undefined;
  }

  get geminiModel(): string {
    return this.env.get<string>('GEMINI_MODEL', 'gemini-2.5-flash');
  }

  get pexelsApiKey(): string | undefined {
    return this.env.get<string>('PEXELS_API_KEY') || undefined;
  }

  get openFoodFactsApiUrl(): string {
    return this.env.get<string>(
      'OPEN_FOOD_FACTS_API_URL',
      'https://world.openfoodfacts.org/api/v2',
    );
  }

  /** Fails fast on missing required settings and warns about optional ones. */
  validateConfig(): void {
    for (const key of ['JWT_SECRET', 'DATABASE_URL']) {
      if (!this.env.get<string>(key)) {
        throw new Error(
          `${key} is not set. Copy backend/.env.example to backend/.env and fill it in.`,
        );
      }
    }
    if (!this.groqApiKey && !this.geminiApiKey) {
      this.logger.warn(
        'No GROQ_API_KEY or GEMINI_API_KEY set: recipe suggestions will fail.',
      );
    }
  }
}
