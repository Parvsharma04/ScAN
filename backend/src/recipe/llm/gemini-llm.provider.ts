import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../../config/config.service';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';

@Injectable()
export class GeminiLLMProvider implements LLMProvider {
  private readonly GEMINI_API_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent';
  private readonly apiKey: string | undefined;

  constructor(private configService: AppConfigService) {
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

      // Build the prompt
      const prompt = this.buildRecipePrompt(availableIngredients, constraints);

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

  /**
   * Build a structured prompt for Gemini
   */
  private buildRecipePrompt(
    availableIngredients: string[] | any[],
    constraints: string,
  ): string {
    const ingredientsList = availableIngredients.length > 0
      ? availableIngredients.join(', ')
      : 'common pantry staples (suggest recipes with basic ingredients like rice, pasta, vegetables, eggs, etc.)';

    return `You are a helpful cooking assistant. Generate 5 delicious recipe suggestions.

${availableIngredients.length > 0 ? `Available ingredients: ${ingredientsList}` : 'The user has an empty pantry. Suggest recipes with common, easy-to-find ingredients.'}

${constraints}

IMPORTANT: You MUST respond with ONLY valid JSON (no markdown, no extra text). The JSON structure must be:
{
  "recipes": [
    {
      "name": "Recipe Name",
      "description": "Brief description",
      "prepTime": 10,
      "cookTime": 20,
      "servings": 2,
      "difficulty": "easy|medium|hard",
      "mealType": "breakfast|lunch|dinner|snacks|beverages",
      "ingredients": ["ingredient1", "ingredient2"],
      "missingIngredients": ["optional ingredient not in pantry"],
      "instructions": "Step-by-step cooking instructions",
      "tips": ["cooking tip 1", "tip 2"],
      "vegetarian": true,
      "vegan": false,
      "glutenFree": false
    }
  ]
}

Rules:
1. ${availableIngredients.length > 0 ? 'Use ONLY ingredients from the available list, plus common pantry staples (salt, pepper, oil, water)' : 'Suggest recipes with commonly available ingredients that a new cook might have'}
2. "missingIngredients" should be ingredients that would enhance the recipe but are optional
3. Each recipe must have clear, numbered step-by-step instructions
4. Ensure recipes are practical and realistic
5. ${availableIngredients.length > 0 ? 'Prioritize recipes that use the most available ingredients' : 'Include a variety of easy-to-make recipes'}
6. Set vegetarian/vegan/glutenFree flags accurately
7. Difficulty should be based on cooking skill required
8. mealType MUST be one of: breakfast, lunch, dinner, snacks, beverages - categorize each recipe appropriately

Generate the recipes now:`;
  }
}
