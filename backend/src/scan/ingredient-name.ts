import { tidyName } from '../common/ingredients';

/**
 * Turns a product name into a pantry-friendly ingredient name,
 * e.g. "Amul Pasteurised Butter" → "Butter", "Tata Iodized Salt" → "Salt".
 * Recipes match on these simple names, so "Peanut Butter" beats "Pintola All Natural Crunchy".
 */
const CANONICAL: Record<string, string> = {
  'clarified butter': 'ghee',
  ghee: 'ghee',
  'peanut butter': 'peanut butter',
  'almond butter': 'almond butter',
  butter: 'butter',
  'olive oil': 'olive oil',
  'mustard oil': 'mustard oil',
  'coconut oil': 'coconut oil',
  'sunflower oil': 'sunflower oil',
  'coconut milk': 'coconut milk',
  'almond milk': 'almond milk',
  'soy milk': 'soy milk',
  'oat milk': 'oat milk',
  milk: 'milk',
  curd: 'curd',
  dahi: 'curd',
  yogurt: 'yogurt',
  yoghurt: 'yogurt',
  paneer: 'paneer',
  cheese: 'cheese',
  'ice cream': 'ice cream',
  cream: 'cream',
  'soy sauce': 'soy sauce',
  ketchup: 'ketchup',
  'tomato sauce': 'ketchup',
  mayonnaise: 'mayonnaise',
  haldi: 'turmeric',
  turmeric: 'turmeric',
  jeera: 'cumin',
  'garam masala': 'garam masala',
  'chilli powder': 'chili powder',
  'chili powder': 'chili powder',
  salt: 'salt',
  sugar: 'sugar',
  honey: 'honey',
  atta: 'wheat flour',
  'wheat flour': 'wheat flour',
  maida: 'all-purpose flour',
  besan: 'gram flour',
  'basmati rice': 'basmati rice',
  rice: 'rice',
  oats: 'oats',
  noodles: 'noodles',
  pasta: 'pasta',
  bread: 'bread',
  eggs: 'eggs',
  'green tea': 'green tea',
  tea: 'tea',
  coffee: 'coffee',
  jam: 'jam',
  nutella: 'chocolate spread',
  'hazelnut spread': 'chocolate spread',
};

/** Brand names and packaging words to drop when nothing canonical matches. */
const NOISE =
  /\b(amul|britannia|everest|mdh|patanjali|maggi|pintola|kissan|saffola|fortune|dabur|haldiram'?s?|parle|nestle|cadbury|heinz|tata|aashirvaad|mother dairy|nandini|pack|packet|box|bottle|can|tin|jar|pouch|sachet|tub|bag|pasteuri[sz]ed|natural|premium|original|classic|new|fresh)\b/gi;

const KEYS_LONGEST_FIRST = Object.keys(CANONICAL).sort(
  (a, b) => b.length - a.length,
);

export function suggestIngredientName(productName: string): string {
  const lower = productName.toLowerCase();
  // Whole-word match only, so "eggplant" never becomes "eggs" and "steak" never becomes "tea".
  const key = KEYS_LONGEST_FIRST.find((k) =>
    new RegExp(`\\b${k}\\b`).test(lower),
  );
  if (key) return tidyName(CANONICAL[key]);

  const cleaned = productName
    .replace(/\d+(\.\d+)?\s*(g|gm|kg|ml|l|ltr|oz|lb|pcs?)\b/gi, '')
    .replace(NOISE, '')
    .replace(/[^\p{L}\s&-]/gu, ' ');
  return tidyName(cleaned) || tidyName(productName);
}

/** Reads "500 g", "1kg", "1.5 L" into a quantity and one of our units. Falls back to 1 pcs. */
export function parsePackageQuantity(text?: string | null): {
  quantity: number;
  unit: string;
} {
  const match = text
    ?.toLowerCase()
    .match(/(\d+(?:[.,]\d+)?)\s*(kg|g|gm|grams?|ml|l|ltr|litres?|liters?)\b/);
  if (!match) return { quantity: 1, unit: 'pcs' };
  const quantity = parseFloat(match[1].replace(',', '.'));
  const unit = match[2];
  if (unit === 'kg') return { quantity, unit: 'kg' };
  if (unit.startsWith('g')) return { quantity, unit: 'g' };
  if (unit === 'ml') return { quantity, unit: 'ml' };
  return { quantity, unit: 'l' };
}
