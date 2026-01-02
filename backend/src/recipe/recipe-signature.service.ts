import { Injectable } from '@nestjs/common';
import * as crypto from 'crypto';

@Injectable()
export class RecipeSignatureService {
  /**
   * Generate a deterministic hash (recipe signature) from pantry and constraints
   * This signature is used for cache lookup and recipe matching
   */
  generateSignature(
    ingredientIds: string[],
    dishType: string | null,
    ethnicity: string | null,
    dietaryRestrictions: string[] | any[] = [],
  ): string {
    // Sort ingredients to ensure consistent ordering
    const sortedIngredients = ingredientIds.sort();

    // Convert to array if JSON is passed, then normalize
    const restrictionsArray = Array.isArray(dietaryRestrictions)
      ? (dietaryRestrictions as any[])
      : [];

    // Create a deterministic object
    const signatureData = {
      ingredients: sortedIngredients,
      dishType: dishType || 'any',
      ethnicity: ethnicity || 'any',
      restrictions: restrictionsArray.sort(),
      promptVersion: 'v1', // bump this when prompt changes
      model: 'gemini-1.5-pro', // reference LLM model
    };

    // Generate SHA256 hash
    const hash = crypto
      .createHash('sha256')
      .update(JSON.stringify(signatureData))
      .digest('hex');

    return hash;
  }

  /**
   * Extract ingredients from pantry items
   */
  extractIngredientsFromPantry(
    pantryItems: Array<{ ingredientName: string; quantity: number }>,
  ): string[] {
    return pantryItems.map((item) => item.ingredientName).filter(Boolean);
  }

  /**
   * Normalize dietary restrictions to canonical names
   */
  normalizeDietaryRestrictions(restrictions: string[] | any[]): string[] {
    // Convert to array if JSON is passed
    const restrictionsArray = Array.isArray(restrictions)
      ? (restrictions as any[])
      : [];

    const restrictionMap: Record<string, string> = {
      veg: 'vegetarian',
      vegetarian: 'vegetarian',
      vegan: 'vegan',
      'gluten-free': 'gluten-free',
      'gluten free': 'gluten-free',
      glutenfree: 'gluten-free',
      dairy: 'dairy-free',
      'dairy-free': 'dairy-free',
      'dairy free': 'dairy-free',
      nuts: 'nut-free',
      'nut-free': 'nut-free',
      'nut free': 'nut-free',
      keto: 'keto',
      paleo: 'paleo',
      lowcarb: 'low-carb',
      'low-carb': 'low-carb',
    };

    return restrictionsArray
      .map((r) => restrictionMap[r.toLowerCase().trim()] || r.toLowerCase().trim())
      .filter((r, index, arr) => arr.indexOf(r) === index); // deduplicate
  }

  /**
   * Normalize cuisine/ethnicity to canonical names
   */
  normalizeCuisine(cuisine: string | null): string | null {
    if (!cuisine) return null;

    const cuisineMap: Record<string, string> = {
      indian: 'indian',
      italian: 'italian',
      thai: 'thai',
      mexican: 'mexican',
      chinese: 'chinese',
      japanese: 'japanese',
      korean: 'korean',
      mediterranean: 'mediterranean',
      middle: 'middle-eastern',
      'middle-eastern': 'middle-eastern',
      american: 'american',
      french: 'french',
      spanish: 'spanish',
      vietnamese: 'vietnamese',
      turkish: 'turkish',
      greek: 'greek',
      portuguese: 'portuguese',
      german: 'german',
    };

    return cuisineMap[cuisine.toLowerCase().trim()] || cuisine.toLowerCase().trim();
  }

  /**
   * Normalize dish type
   */
  normalizeDishType(dishType: string | null): string | null {
    if (!dishType) return null;

    const dishMap: Record<string, string> = {
      curry: 'curry',
      rice: 'rice',
      bread: 'bread',
      salad: 'salad',
      soup: 'soup',
      stew: 'stew',
      stir: 'stir-fry',
      'stir-fry': 'stir-fry',
      fry: 'fry',
      grill: 'grill',
      bake: 'bake',
      pasta: 'pasta',
      noodle: 'noodles',
      noodles: 'noodles',
      sandwich: 'sandwich',
      wrap: 'wrap',
      dip: 'dip',
      appetizer: 'appetizer',
      snack: 'snack',
      dessert: 'dessert',
      smoothie: 'smoothie',
      drink: 'drink',
      breakfast: 'breakfast',
      lunch: 'lunch',
      dinner: 'dinner',
    };

    return dishMap[dishType.toLowerCase().trim()] || dishType.toLowerCase().trim();
  }
}
