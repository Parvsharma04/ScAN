import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../../config/config.service';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';
import { RecipePromptService } from './recipe-prompt.service';

@Injectable()
export class GroqLLMProvider implements LLMProvider {
  private readonly GROQ_API_URL =
    'https://api.groq.com/openai/v1/chat/completions';
  private readonly apiKey: string | undefined;
  private readonly model: string = 'llama-3.3-70b-versatile'; // Recommended model for recipes

  constructor(
    private configService: AppConfigService,
    private promptService: RecipePromptService,
  ) {
    this.apiKey = this.configService.groqApiKey;
  }

  getProviderName(): string {
    return 'Groq';
  }

  isConfigured(): boolean {
    return !!this.apiKey;
  }

  async generateRecipes(
    availableIngredients: string[],
    dishType: string | null,
    ethnicity: string | null,
    dietaryRestrictions: string[] | any[] = [],
    mealType?: string | null,
  ): Promise<LLMRecipeResponse> {
    if (!this.apiKey) {
      throw new Error('GROQ_API_KEY not configured');
    }

    try {
      // Convert to array if JSON is passed
      const restrictionsArray = Array.isArray(dietaryRestrictions)
        ? (dietaryRestrictions as any[])
        : [];

      // Build constraints string
      let constraints = '';
      if (restrictionsArray.length > 0) {
        constraints += `Dietary restrictions: ${restrictionsArray.join(', ')}. `;
      }
      if (ethnicity) {
        constraints += `Cuisine: ${ethnicity}. `;
      }
      if (dishType) {
        constraints += `Dish type: ${dishType}. `;
      }
      if (mealType && mealType !== 'all') {
        constraints += `Meal type: ${mealType}. `;
      }

      // Build the prompt using shared service
      const prompt = this.promptService.buildRecipePrompt(
        availableIngredients,
        constraints,
      );

      // Call Groq API
      const response = await axios.post(
        this.GROQ_API_URL,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content: this.promptService.getSystemMessage(),
            },
            {
              role: 'user',
              content: prompt,
            },
          ],
          temperature: 0.7,
          max_tokens: 4096,
          top_p: 0.95,
          response_format: { type: 'json_object' },
        },
        {
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        },
      );

      // Extract the response
      const content = response.data.choices?.[0]?.message?.content;
      if (!content) {
        throw new Error('No content in Groq response');
      }

      // Parse JSON response
      const parsedResponse = JSON.parse(content) as LLMRecipeResponse;
      return parsedResponse;
    } catch (error) {
      console.error('Groq LLM recipe generation error:', error);
      if (error.response) {
        console.error('Groq API error response:', error.response.data);
      }
      throw new Error(`Groq failed to generate recipes: ${error.message}`);
    }
  }
}
