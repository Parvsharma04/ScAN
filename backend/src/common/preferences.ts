/** Diets the app understands. "none" means the user eats everything. */
export const DIETS = [
  'none',
  'vegetarian',
  'eggetarian',
  'vegan',
  'pescatarian',
] as const;
export type Diet = (typeof DIETS)[number];

/** Allergens we can check recipes against. An empty list means "no allergies". */
export const ALLERGENS = [
  'dairy',
  'eggs',
  'gluten',
  'nuts',
  'peanuts',
  'fish',
  'shellfish',
  'soy',
  'sesame',
] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const CUISINES = [
  'indian',
  'chinese',
  'italian',
  'mexican',
  'thai',
  'japanese',
  'korean',
  'mediterranean',
  'american',
  'middle-eastern',
] as const;

export const UNITS = ['pcs', 'g', 'kg', 'ml', 'l'] as const;
export type Unit = (typeof UNITS)[number];
