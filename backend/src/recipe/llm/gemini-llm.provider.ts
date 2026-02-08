import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../../config/config.service';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';
import { RecipePromptService } from './recipe-prompt.service';

@Injectable()
export class GeminiLLMProvider implements LLMProvider {
  private readonly GEMINI_API_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent';
  private readonly apiKey: string | undefined;

  constructor(
    private configService: AppConfigService,
    private promptService: RecipePromptService,
  ) {
    this.apiKey = this.configService.geminiApiKey;
  }

  getProviderName(): string {
    return 'Gemini';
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
      throw new Error('GEMINI_API_KEY not configured');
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

      // Call Gemini API
      const response = await axios.post(
        `${this.GEMINI_API_URL}?key=${this.apiKey}`,
        {
          contents: [
            {
              parts: [
                {
                  text: prompt,
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 4096,
          },
        },
        {
          headers: {
            'Content-Type': 'application/json',
          },
          timeout: 30000,
        },
      );

      // Extract and parse the response
      if (!response.data.candidates || response.data.candidates.length === 0) {
        throw new Error('No candidates returned from Gemini');
      }

      const content = response.data.candidates[0]?.content?.parts?.[0]?.text;
      if (!content) {
        throw new Error('No text content in Gemini response');
      }

      // Extract JSON from response (Gemini might wrap it in markdown)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in Gemini response');
      }

      const parsedResponse = JSON.parse(jsonMatch[0]) as LLMRecipeResponse;
      return parsedResponse;
    } catch (error) {
      console.error('Gemini LLM recipe generation error:', error);
      if (error.response) {
        console.error('Gemini API error response:', error.response.data);
      }
      throw new Error(`Gemini failed to generate recipes: ${error.message}`);
    }
  }
}
