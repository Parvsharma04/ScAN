import { createHash } from 'crypto';

export const PROMPT_VERSION = 'v2';
export const RECIPE_COUNT = 8;

export interface PromptInput {
  pantry: string[];
  useSoon: string[];
  diet: string | null;
  allergies: string[];
  cuisines: string[];
  servings: number;
  mealType?: string;
}

/** Stable cache key: the same pantry and preferences give the same signature. */
export function recipeSignature(input: PromptInput): string {
  const data = {
    v: PROMPT_VERSION,
    pantry: input.pantry.map((p) => p.toLowerCase()).sort(),
    diet: input.diet ?? 'none',
    allergies: [...input.allergies].sort(),
    cuisines: [...input.cuisines].sort(),
    servings: input.servings,
    mealType: input.mealType ?? 'any',
  };
  return createHash('sha256').update(JSON.stringify(data)).digest('hex');
}

export const SYSTEM_PROMPT =
  'You are a practical home-cooking assistant. You suggest real, well-known dishes and reply with JSON only.';

export function buildRecipePrompt(input: PromptInput): string {
  const lines = [
    `Suggest ${RECIPE_COUNT} real, well-known recipes for someone with this pantry.`,
    '',
    `Pantry: ${input.pantry.length ? input.pantry.join(', ') : 'empty (suggest simple recipes with common groceries)'}`,
    input.useSoon.length
      ? `Expiring soon, use these first: ${input.useSoon.join(', ')}`
      : '',
    `Servings: ${input.servings}`,
    input.diet && input.diet !== 'none' ? `Diet: strictly ${input.diet}` : '',
    input.allergies.length
      ? `Allergies (must NOT appear in any form): ${input.allergies.join(', ')}`
      : '',
    input.cuisines.length
      ? `Favourite cuisines: ${input.cuisines.join(', ')} (mix in others too)`
      : '',
    input.mealType
      ? `Meal: ${input.mealType} only`
      : 'Meals: a mix of breakfast, lunch, dinner and snack',
    '',
    'Rules:',
    '- Prefer recipes that use most of the pantry, especially the expiring items.',
    '- Assume only salt, pepper, cooking oil and water are always available.',
    '- List EVERY other ingredient the recipe needs, including ones not in the pantry.',
    '- Ingredient "name" is the plain food name (e.g. "tomato"), "amount" is the quantity (e.g. "2 medium").',
    '- 4 to 8 clear steps, one action each.',
    '',
    'Reply with this JSON shape only:',
    '{"recipes":[{"name":"","description":"one appetising sentence","prepTime":10,"cookTime":20,"servings":2,',
    '"difficulty":"easy|medium|hard","mealType":"breakfast|lunch|dinner|snack","cuisine":"",',
    '"ingredients":[{"name":"","amount":""}],"steps":[""],"tips":[""]}]}',
  ];
  return lines
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
}
