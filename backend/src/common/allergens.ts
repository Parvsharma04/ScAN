import { Allergen } from './preferences';

/**
 * Allergen and diet checks done in code.
 *
 * The AI prompt also asks for safe recipes, but a prompt is not a guarantee.
 * Every recipe is checked here before it reaches the user. This list errs on the
 * side of caution, and the app still shows a "check product labels" notice.
 */

const ALLERGEN_WORDS: Record<Allergen, string[]> = {
  dairy: [
    'milk',
    'cheese',
    'butter',
    'ghee',
    'paneer',
    'cream',
    'yogurt',
    'yoghurt',
    'curd',
    'dahi',
    'khoa',
    'khoya',
    'whey',
    'casein',
    'lassi',
    'buttermilk',
    'malai',
    'mozzarella',
    'parmesan',
    'cheddar',
    'ricotta',
    'mascarpone',
    'feta',
    'custard',
    'kefir',
    'raita',
    'chhena',
    'rabri',
  ],
  eggs: ['egg', 'mayonnaise', 'mayo', 'meringue', 'aioli'],
  gluten: [
    'wheat',
    'flour',
    'maida',
    'atta',
    'bread',
    'breadcrumb',
    'pasta',
    'spaghetti',
    'macaroni',
    'noodle',
    'semolina',
    'sooji',
    'suji',
    'rava',
    'barley',
    'rye',
    'couscous',
    'seitan',
    'soy sauce',
    'roti',
    'chapati',
    'naan',
    'paratha',
    'tortilla',
    'bun',
    'cracker',
    'biscuit',
    'cake',
    'dalia',
    'vermicelli',
    'pita',
    'bagel',
    'croissant',
    'pizza',
    'dumpling',
    'wonton',
    'panko',
    'beer',
  ],
  nuts: [
    'nut',
    'almond',
    'cashew',
    'walnut',
    'pistachio',
    'hazelnut',
    'pecan',
    'macadamia',
    'brazil nut',
    'pine nut',
    'praline',
    'marzipan',
    'nutella',
    'pesto',
    'badam',
    'kaju',
  ],
  peanuts: ['peanut', 'groundnut', 'moongphali', 'satay'],
  fish: [
    'fish',
    'salmon',
    'tuna',
    'cod',
    'anchovy',
    'sardine',
    'mackerel',
    'tilapia',
    'pomfret',
    'hilsa',
    'trout',
    'basa',
    'worcestershire',
  ],
  shellfish: [
    'shrimp',
    'prawn',
    'crab',
    'lobster',
    'clam',
    'mussel',
    'oyster',
    'scallop',
    'squid',
    'calamari',
    'octopus',
  ],
  soy: ['soy', 'soya', 'tofu', 'edamame', 'tempeh', 'miso'],
  sesame: ['sesame', 'tahini', 'til', 'gingelly', 'hummus'],
};

/** Phrases that contain an allergen word but are not that allergen. */
const SAFE_PHRASES: Partial<Record<Allergen, string[]>> = {
  dairy: [
    'peanut butter',
    'almond butter',
    'cashew butter',
    'apple butter',
    'cocoa butter',
    'nut butter',
    'sunflower butter',
    'coconut milk',
    'almond milk',
    'soy milk',
    'oat milk',
    'rice milk',
    'cashew milk',
    'coconut cream',
    'cream of tartar',
    'vegan cheese',
    'vegan butter',
    'butternut',
  ],
  nuts: [
    'nutmeg',
    'coconut',
    'butternut',
    'water chestnut',
    'doughnut',
    'donut',
  ],
  gluten: [
    'gluten-free',
    'gluten free',
    'rice noodle',
    'rice flour',
    'corn flour',
    'cornflour',
    'gram flour',
    'besan',
    'almond flour',
    'coconut flour',
    'buckwheat',
    'tamari',
    'corn tortilla',
    'rice paper',
  ],
  eggs: ['eggplant', 'egg-free', 'eggless'],
  fish: ['fish sauce-free'],
};

const MEAT_WORDS = [
  'chicken',
  'mutton',
  'lamb',
  'goat',
  'beef',
  'pork',
  'bacon',
  'ham',
  'sausage',
  'salami',
  'pepperoni',
  'turkey',
  'duck',
  'veal',
  'venison',
  'keema',
  'mince',
  'meat',
  'gelatin',
  'gelatine',
  'lard',
  'chorizo',
  'prosciutto',
  'broth',
  'stock',
];
/** Stocks and broths are only fine when they say they are vegetable-based. */
const VEG_SAFE_PHRASES = [
  'vegetable broth',
  'vegetable stock',
  'veg stock',
  'veggie stock',
  'mushroom stock',
  'meat substitute',
  'mock meat',
  'soy chunk',
  'eggplant',
];

const SEAFOOD_WORDS = [
  ...ALLERGEN_WORDS.fish,
  ...ALLERGEN_WORDS.shellfish,
  'fish sauce',
  'oyster sauce',
  'dashi',
];
const ANIMAL_PRODUCT_WORDS = [
  ...ALLERGEN_WORDS.dairy,
  ...ALLERGEN_WORDS.eggs,
  'honey',
];

function containsWord(text: string, words: string[]): string | undefined {
  return words.find((w) => new RegExp(`\\b${w}(e?s)?\\b`).test(text));
}

function removePhrases(text: string, phrases: string[] = []): string {
  return phrases.reduce((acc, phrase) => acc.split(phrase).join(' '), text);
}

/** Words that conflict with a diet. "none" (eats everything) has no conflicts. */
function dietConflictWords(diet: string | null | undefined): string[] {
  switch (diet) {
    case 'vegetarian':
      return [...MEAT_WORDS, ...SEAFOOD_WORDS, ...ALLERGEN_WORDS.eggs];
    case 'eggetarian':
      return [...MEAT_WORDS, ...SEAFOOD_WORDS];
    case 'vegan':
      return [...MEAT_WORDS, ...SEAFOOD_WORDS, ...ANIMAL_PRODUCT_WORDS];
    case 'pescatarian':
      return MEAT_WORDS;
    default:
      return [];
  }
}

/**
 * Lists every reason a recipe is unsafe for this user, e.g. ["contains dairy (paneer)"].
 * An empty list means no conflict was found.
 */
export function findConflicts(
  ingredients: string[],
  allergies: string[],
  diet?: string | null,
): string[] {
  const reasons: string[] = [];

  for (const raw of ingredients) {
    const text = raw.toLowerCase();

    for (const allergen of allergies as Allergen[]) {
      const words = ALLERGEN_WORDS[allergen];
      if (!words) continue;
      const hit = containsWord(
        removePhrases(text, SAFE_PHRASES[allergen]),
        words,
      );
      if (hit) reasons.push(`contains ${allergen} (${raw})`);
    }

    const dietWords = dietConflictWords(diet);
    if (dietWords.length > 0) {
      const safePhrases = [
        ...VEG_SAFE_PHRASES,
        ...(diet === 'vegan' ? (SAFE_PHRASES.dairy ?? []) : []),
      ];
      const hit = containsWord(removePhrases(text, safePhrases), dietWords);
      if (hit) reasons.push(`not ${diet} (${raw})`);
    }
  }

  return reasons;
}
