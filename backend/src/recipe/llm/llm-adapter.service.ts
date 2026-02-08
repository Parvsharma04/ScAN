import { Injectable } from '@nestjs/common';
import { AppConfigService } from '../../config/config.service';
import { GeminiLLMProvider } from './gemini-llm.provider';
import { GroqLLMProvider } from './groq-llm.provider';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';

/**
 * LLM Adapter Service
 *
 * This service implements the Adapter Pattern to allow switching between
 * different LLM providers (Groq, Gemini, etc.) without changing the business logic.
 *
 * The active provider is selected based on environment configuration.
 * Falls back to next available provider if the primary one is not configured.
 */
@Injectable()
export class LLMAdapterService {
  private readonly providers: Map<string, LLMProvider>;
  private activeProvider: LLMProvider | null = null;

  constructor(
    private configService: AppConfigService,
    private groqProvider: GroqLLMProvider,
    private geminiProvider: GeminiLLMProvider,
  ) {
    // Register all available providers
    this.providers = new Map<string, LLMProvider>();
    this.providers.set('groq', this.groqProvider);
    this.providers.set('gemini', this.geminiProvider);

    // Select the active provider based on configuration
    this.selectActiveProvider();
  }

  /**
   * Select the active LLM provider based on configuration
   * Priority: GROQ > GEMINI
   */
  private selectActiveProvider(): void {
    const preferredProvider = this.configService.llmProvider || 'groq';

    // Try to use the preferred provider
    const provider = this.providers.get(preferredProvider);
    if (provider?.isConfigured()) {
      this.activeProvider = provider;
      console.log(`✅ Using ${provider.getProviderName()} as LLM provider`);
      return;
    }

    // Fall back to any configured provider
    for (const [name, provider] of this.providers) {
      if (provider.isConfigured()) {
        this.activeProvider = provider;
        console.log(
          `⚠️  Preferred provider '${preferredProvider}' not configured. Using ${provider.getProviderName()} as fallback.`,
        );
        return;
      }
    }

    console.warn(
      '⚠️  No LLM provider configured. Recipe generation will not work.',
    );
  }

  /**
   * Generate recipes using the active LLM provider
   */
  async generateRecipes(
    availableIngredients: string[],
    dishType: string | null,
    ethnicity: string | null,
    dietaryRestrictions: string[] | any[] = [],
    mealType?: string | null,
  ): Promise<LLMRecipeResponse> {
    if (!this.activeProvider) {
      throw new Error(
        'No LLM provider is configured. Please set GROQ_API_KEY or GEMINI_API_KEY in your environment.',
      );
    }

    try {
      console.log(
        `🤖 Generating recipes using ${this.activeProvider.getProviderName()}...`,
      );
      const response = await this.activeProvider.generateRecipes(
        availableIngredients,
        dishType,
        ethnicity,
        dietaryRestrictions,
        mealType,
      );
      console.log(
        `✅ Successfully generated ${response.recipes.length} recipes`,
      );
      return response;
    } catch (error) {
      console.error(
        `❌ Error generating recipes with ${this.activeProvider.getProviderName()}:`,
        error.message,
      );
      throw error;
    }
  }

  /**
   * Get the name of the currently active provider
   */
  getActiveProviderName(): string {
    return this.activeProvider?.getProviderName() || 'None';
  }

  /**
   * Check if any LLM provider is configured
   */
  isConfigured(): boolean {
    return this.activeProvider !== null;
  }

  /**
   * Get list of all configured providers
   */
  getConfiguredProviders(): string[] {
    const configured: string[] = [];
    for (const [name, provider] of this.providers) {
      if (provider.isConfigured()) {
        configured.push(name);
      }
    }
    return configured;
  }

  /**
   * Manually switch to a different provider (for testing)
   */
  switchProvider(providerName: string): boolean {
    const provider = this.providers.get(providerName);
    if (provider?.isConfigured()) {
      this.activeProvider = provider;
      console.log(`✅ Switched to ${provider.getProviderName()}`);
      return true;
    }
    console.error(`❌ Provider '${providerName}' not found or not configured`);
    return false;
  }
}
