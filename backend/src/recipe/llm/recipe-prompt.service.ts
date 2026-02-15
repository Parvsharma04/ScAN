import { Injectable } from '@nestjs/common';

/**
 * Recipe Prompt Service
 *
 * Provides shared prompt templates for recipe generation across different LLM providers.
 * This ensures consistency in recipe generation regardless of which LLM is used.
 */
@Injectable()
export class RecipePromptService {
    /**
     * Common kitchen staples that are assumed to be available
     */
    private readonly ASSUMED_STAPLES = [
        'Salt, pepper, cooking oil, water',
        'Sugar, butter/ghee, garlic, onion, ginger',
        'Common spices (cumin, turmeric, chili powder, coriander, garam masala, etc.)',
        'Bread/roti (for sandwiches/toast/wraps)',
        'Basic condiments (soy sauce, vinegar, ketchup, mustard, honey, jams, etc.)',
        'Rice and basic lentils (dal)',
    ];

    /**
     * Key ingredient to recipe suggestions mapping
     */
    private readonly KEY_INGREDIENT_RECIPES = [
        'Peanut butter → PB&J sandwich, peanut butter toast, peanut butter smoothie, satay',
        'Nutella/chocolate spread → chocolate toast, chocolate banana sandwich',
        'Eggs → omelette, scrambled eggs, fried eggs, egg curry',
        'Milk → smoothies, milkshakes, cereal',
        'Cheese → grilled cheese sandwich, cheese toast, mac and cheese',
        'Bread → various sandwiches and toast options',
    ];

    /**
     * Number of recipes to generate
     */
    private readonly RECIPE_COUNT = 12;

    /**
     * Build the recipe generation prompt
     */
    buildRecipePrompt(
        availableIngredients: string[],
        constraints: string,
    ): string {
        const ingredientsList =
            availableIngredients.length > 0
                ? availableIngredients.join(', ')
                : null;

        return `
You are a smart cooking assistant inside a grocery + recipe planning app.

Your job:
Generate exactly ${this.RECIPE_COUNT} recipe ideas. Be REALISTIC about what ingredients are needed.

----------------------------------------------------
USER'S PANTRY (ONLY THESE ARE AVAILABLE):
${ingredientsList
                ? ingredientsList
                : 'EMPTY PANTRY - user has nothing. Suggest simple recipes with common grocery items.'
            }

USER PREFERENCES:
${constraints || 'No special preferences.'}

----------------------------------------------------
BASIC STAPLES (assume always available):
- Salt, black pepper, cooking oil, water

EVERYTHING ELSE must be listed in "ingredients" or "missingIngredients".
For example: If a recipe needs bread, butter, milk, eggs, garlic, onions, spices, etc. and
the user doesn't have them — they go in "missingIngredients".

----------------------------------------------------
CRITICAL RULES:

1. REAL RECIPES ONLY: Suggest ONLY real, established recipes that actually exist.
   These should be dishes you'd find in cookbooks, restaurants, or food blogs.
   Do NOT invent fake recipe names or weird food combinations.
   Examples of REAL recipes: PB&J sandwich, peanut butter cookies, pad thai, banana smoothie
   Examples of FAKE recipes (DO NOT USE): "PB Parantha", "Peanut Butter Idli", "PB Lassi"

2. CUISINE: Generate INTERNATIONAL recipes (American, Italian, Mexican, Asian, etc.)
   Do NOT default to Indian cuisine unless user preferences specify it.

3. BE REALISTIC: If a recipe needs bread, milk, bananas, jelly, etc. and the user
   doesn't have them, those MUST appear in "missingIngredients".
   Do NOT pretend a recipe is 100% makeable if key ingredients are missing.

4. "ingredients" = ALL ingredients needed for the recipe (including user's available items)
   "missingIngredients" = subset of ingredients the user does NOT have in their pantry

5. MEAL TYPE DISTRIBUTION (STRICT):
   - 3 breakfast recipes
   - 3 lunch recipes  
   - 3 dinner recipes
   - 2 snack recipes
   - 1 beverage recipe
   Total: ${this.RECIPE_COUNT} recipes

----------------------------------------------------
OUTPUT FORMAT (CRITICAL):

Return ONLY valid raw JSON. No markdown. No explanations.
Must be directly parsable with JSON.parse().

{
  "recipes": [
    {
      "name": "Recipe Name",
      "description": "Engaging 2-3 sentence description. Make it sound delicious and appetizing.",
      "prepTime": 10,
      "cookTime": 20,
      "servings": 2,
      "difficulty": "easy|medium|hard",
      "mealType": "breakfast|lunch|dinner|snacks|beverages",
      "ingredients": ["all", "ingredients", "needed"],
      "missingIngredients": ["items", "user", "needs", "to", "buy"],
      "instructions": "1. First detailed step... 2. Second step... ... 6. Serving suggestion. (Provide 5-8 detailed steps minimum)",
      "tips": ["Tip 1", "Tip 2", "Tip 3"],
      "vegetarian": true,
      "vegan": false,
      "glutenFree": false
    }
  ]
}

----------------------------------------------------
EXAMPLES FOR PEANUT BUTTER:

If user only has "peanut butter", good recipes would be:
- PB&J Sandwich (description: "A classic comfort food...", instructions: "Spread generous amount...", missingIngredients: ["bread", "jelly or jam"])
- Peanut Butter Banana Toast (description: "Crispy toast topped with...", missingIngredients: ["bread", "banana", "honey"])
- Peanut Butter Smoothie (missingIngredients: ["banana", "milk", "honey"])
- Thai Peanut Noodles (missingIngredients: ["noodles", "soy sauce", "garlic", "vegetables"])

BAD examples (DO NOT DO THIS):
- "PB Parantha" or "PB Idli" - too niche/regional
- Marking recipe as 100% possible when it clearly needs bread, milk, etc.
- Short/boring descriptions like "Good sandwich."

Now generate the ${this.RECIPE_COUNT} recipes:
`;
    }

    /**
     * Get the system message for chat-based APIs (like Groq)
     */
    getSystemMessage(): string {
        return 'You are a helpful cooking assistant that generates recipe suggestions in JSON format.';
    }

    /**
     * Get the configured recipe count
     */
    getRecipeCount(): number {
        return this.RECIPE_COUNT;
    }

    /**
     * Get the list of assumed staples
     */
    getAssumedStaples(): string[] {
        return [...this.ASSUMED_STAPLES];
    }
}
