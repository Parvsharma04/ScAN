/**
 * Matching between recipe ingredients and pantry items.
 *
 * Recipes say "2 ripe tomatoes"; the pantry says "Tomato". We compare words,
 * not whole strings, so small differences (plurals, extra adjectives) still match.
 */

/** Things every kitchen is assumed to have. They never count as "missing". */
const STAPLES = new Set([
  'salt',
  'pepper',
  'black pepper',
  'oil',
  'cooking oil',
  'vegetable oil',
  'olive oil',
  'sunflower oil',
  'water',
  'ice',
]);

/** Words that turn one food into a different one ("peanut butter" is not "butter"). */
const FOOD_CHANGING_WORDS = new Set([
  'peanut',
  'almond',
  'cashew',
  'coconut',
  'soy',
  'oat',
  'rice',
  'sesame',
  'cocoa',
  'apple',
  'corn',
  'nut',
  // "bread crumbs" is not bread, "rice vinegar" is not rice, "chicken broth" is not chicken.
  'crumb',
  'flour',
  'vinegar',
  'sauce',
  'ketchup',
  'broth',
  'stock',
  'noodle',
  'cake',
  'wine',
  'syrup',
]);

/** Words that describe a food without changing what it is. */
const FILLER_WORDS = new Set([
  'fresh',
  'freshly',
  'chopped',
  'diced',
  'sliced',
  'minced',
  'grated',
  'ripe',
  'large',
  'small',
  'medium',
  'boiled',
  'cooked',
  'raw',
  'whole',
  'organic',
  'optional',
  'finely',
  'roughly',
  'to',
  'taste',
  'of',
  'and',
  'a',
  'an',
  'the',
  'some',
  'few',
  'pinch',
  'handful',
  'cup',
  'cups',
  'tbsp',
  'tsp',
  'g',
  'kg',
  'ml',
  'l',
]);

/** Very small singularizer: "tomatoes" → "tomato", "eggs" → "egg". Good enough for matching. */
export function singular(word: string): string {
  if (word.length > 4 && word.endsWith('oes')) return word.slice(0, -2);
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.length > 3 && word.endsWith('s') && !word.endsWith('ss'))
    return word.slice(0, -1);
  return word;
}

/** Splits a name into meaningful, singular, lowercase words. */
export function ingredientWords(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z\s-]/g, ' ')
    .split(/[\s-]+/)
    .filter((w) => w.length > 1 && !FILLER_WORDS.has(w))
    .map(singular);
}

export function isStaple(name: string): boolean {
  return STAPLES.has(ingredientWords(name).join(' '));
}

/**
 * True when a pantry item can stand in for a recipe ingredient.
 * One name's words must all appear in the other's, and the extra words must not
 * change what the food is.
 */
export function ingredientMatches(
  recipeIngredient: string,
  pantryItem: string,
): boolean {
  const a = ingredientWords(recipeIngredient);
  const b = ingredientWords(pantryItem);
  if (a.length === 0 || b.length === 0) return false;

  const [shorter, longer] = a.length <= b.length ? [a, b] : [b, a];
  const longerSet = new Set(longer);
  if (!shorter.every((w) => longerSet.has(w))) return false;

  const shorterSet = new Set(shorter);
  return !longer.some((w) => !shorterSet.has(w) && FOOD_CHANGING_WORDS.has(w));
}

/** Returns the pantry item that covers a recipe ingredient, if any. */
export function findPantryMatch<T extends { ingredientName: string }>(
  recipeIngredient: string,
  pantry: T[],
): T | undefined {
  return pantry.find((item) =>
    ingredientMatches(recipeIngredient, item.ingredientName),
  );
}

/** Whole days from today until the expiry date (negative once expired). */
export function daysUntil(
  expiry: Date | null,
  today: Date = new Date(),
): number | null {
  if (!expiry || Number.isNaN(expiry.getTime())) return null;
  const toDay = (d: Date): number =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((toDay(expiry) - toDay(today)) / 86_400_000);
}

/** "Use soon" means it expires within a week but hasn't expired yet. */
export function isUseSoon(
  expiry: Date | null,
  today: Date = new Date(),
): boolean {
  const days = daysUntil(expiry, today);
  return days !== null && days >= 0 && days <= 7;
}

/** Trims, collapses spaces and capitalizes each word: "  basmati  rice" → "Basmati Rice". */
export function tidyName(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (c) => c.toUpperCase());
}
