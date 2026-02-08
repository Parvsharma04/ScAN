import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../../config/config.service';
import { LLMProvider, LLMRecipeResponse } from './llm-provider.interface';

@Injectable()
export class GroqLLMProvider implements LLMProvider {
  private readonly GROQ_API_URL =
    'https://api.groq.com/openai/v1/chat/completions';
  private readonly apiKey: string | undefined;
  private readonly model: string = 'llama-3.3-70b-versatile'; // Recommended model for recipes

  constructor(private configService: AppConfigService) {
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

      // Build the prompt
      const prompt = this.buildRecipePrompt(availableIngredients, constraints);

      // Call Groq API
      const response = await axios.post(
        this.GROQ_API_URL,
        {
          model: this.model,
          messages: [
            {
              role: 'system',
              content:
                'You are a helpful cooking assistant that generates recipe suggestions in JSON format.',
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

  /**
   * Build a structured prompt for Groq
   */
  private buildRecipePrompt(
    availableIngredients: string[] | any[],
    constraints: string,
  ): string {
    return `You are a helpful cooking assistant. Generate 5 delicious recipe suggestions based on the ingredients the user has available.

Available ingredients: ${availableIngredients.join(', ')}

${constraints}

IMPORTANT: Respond with ONLY valid JSON. The JSON structure must be:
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

Rules:
1. Use ONLY ingredients from the available list, plus common pantry staples (salt, pepper, oil, water)
2. "missingIngredients" should be ingredients that would enhance the recipe but are optional
3. Each recipe must have clear, numbered step-by-step instructions
4. Ensure recipes are practical and realistic
5. Prioritize recipes that use the most available ingredients
6. Set vegetarian/vegan/glutenFree flags accurately
7. Difficulty should be based on cooking skill required

Generate the recipes now:`;
  }
}
