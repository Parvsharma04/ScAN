import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

interface LLMRecipeResponse {
  recipes: Array<{
    name: string;
    description?: string;
    prepTime: number;
    cookTime?: number;
    servings?: number;
    difficulty: 'easy' | 'medium' | 'hard';
    ingredients: string[];
    missingIngredients: string[];
    instructions: string;
    tips?: string[];
    vegetarian?: boolean;
    vegan?: boolean;
    glutenFree?: boolean;
  }>;
}

@Injectable()
export class RecipeLLMService {
  private readonly GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent';
  private readonly apiKey: string | undefined;

  constructor(private configService: AppConfigService) {
    this.apiKey = this.configService.geminiApiKey;
  }

  /**
   * Generate recipes using Gemini LLM
   * Returns structured JSON with multiple recipe options
   */
  async generateRecipes(
    availableIngredients: string[],
    dishType: string | null,
    ethnicity: string | null,
    dietaryRestrictions: string[] | any[] = [],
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

      // Build the prompt
      const prompt = this.buildRecipePrompt(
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
        throw new Error('No candidates returned from LLM');
      }

      const content = response.data.candidates[0]?.content?.parts?.[0]?.text;
      if (!content) {
        throw new Error('No text content in LLM response');
      }

      // Extract JSON from response (LLM might wrap it in markdown)
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No valid JSON found in LLM response');
      }

      const parsedResponse = JSON.parse(jsonMatch[0]) as LLMRecipeResponse;
      return parsedResponse;
    } catch (error) {
      console.error('LLM recipe generation error:', error);
      throw new Error(`Failed to generate recipes: ${error.message}`);
    }
  }

  /**
   * Build a structured prompt for the LLM
   */
  private buildRecipePrompt(
    availableIngredients: string[] | any[],
    constraints: string,
  ): string {
    return `You are a helpful cooking assistant. Generate 5 delicious recipe suggestions based on the ingredients the user has available.

Available ingredients: ${availableIngredients.join(', ')}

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

Requirements:
1. Each recipe MUST use at least 50% of available ingredients
2. Missing ingredients should be < 3 items
3. Recipes should vary in difficulty and cuisine
4. Include preparation and cooking time in minutes
5. Instructions should be clear and numbered
6. Return ONLY valid JSON, no additional text before or after`;
  }
}
