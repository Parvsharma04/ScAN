import { Injectable } from '@nestjs/common';

interface NormalizedIngredient {
  name: string;
  quantity: number;
  unit: string;
}

@Injectable()
export class IngredientNormalizerService {
  // Ingredient name mappings - common variations to standard form
  private ingredientMap: Record<string, string> = {
    // Oils
    ghee: 'ghee',
    'clarified butter': 'ghee',
    butter: 'butter',
    'olive oil': 'olive oil',
    'vegetable oil': 'vegetable oil',
    'coconut oil': 'coconut oil',
    mustard: 'mustard oil',
    'mustard oil': 'mustard oil',

    // Dairy
    milk: 'milk',
    yogurt: 'yogurt',
    curd: 'yogurt',
    paneer: 'paneer',
    cheese: 'cheese',
    cream: 'cream',

    // Spices
    turmeric: 'turmeric',
    haldi: 'turmeric',
    chili: 'chili powder',
    'chili powder': 'chili powder',
    'red chili powder': 'chili powder',
    salt: 'salt',
    pepper: 'black pepper',
    'black pepper': 'black pepper',
    cumin: 'cumin',
    jeera: 'cumin',
    coriander: 'coriander powder',
    garam: 'garam masala',
    'garam masala': 'garam masala',

    // Vegetables
    onion: 'onion',
    tomato: 'tomato',
    potato: 'potato',
    garlic: 'garlic',
    ginger: 'ginger',
    'green chili': 'green chili',
    carrot: 'carrot',
    cucumber: 'cucumber',
    broccoli: 'broccoli',
    spinach: 'spinach',
    'bell pepper': 'bell pepper',
    capsicum: 'bell pepper',

    // Proteins
    chicken: 'chicken',
    mutton: 'mutton',
    fish: 'fish',
    shrimp: 'shrimp',
    prawn: 'shrimp',
    egg: 'egg',
    lentil: 'lentils',
    lentils: 'lentils',
    dal: 'lentils',
    chickpea: 'chickpea',
    'chick pea': 'chickpea',
    bean: 'beans',
    beans: 'beans',
    tofu: 'tofu',

    // Grains
    rice: 'rice',
    wheat: 'wheat',
    flour: 'flour',
    'wheat flour': 'wheat flour',
    'maida flour': 'all-purpose flour',
    bread: 'bread',
    pasta: 'pasta',
    noodle: 'noodles',
    noodles: 'noodles',

    // Condiments
    sugar: 'sugar',
    honey: 'honey',
    vinegar: 'vinegar',
    soy: 'soy sauce',
    'soy sauce': 'soy sauce',
    ketchup: 'ketchup',
    mayonnaise: 'mayonnaise',
    mayo: 'mayonnaise',

    // Fruits
    apple: 'apple',
    banana: 'banana',
    mango: 'mango',
    orange: 'orange',
    lemon: 'lemon',
    lime: 'lime',
    strawberry: 'strawberry',
    blueberry: 'blueberry',

    // Nut Butters & Spreads
    'peanut butter': 'peanut butter',
    peanut: 'peanut butter',
    'pintola peanut butter': 'peanut butter',
    pintola: 'peanut butter',
    'almond butter': 'almond butter',
    'cashew butter': 'cashew butter',
    nutella: 'chocolate hazelnut spread',
    'hazelnut spread': 'chocolate hazelnut spread',
    jam: 'jam',
    jelly: 'jelly',
    marmalade: 'marmalade',

    // Nuts & Seeds
    peanuts: 'peanuts',
    almonds: 'almonds',
    cashews: 'cashews',
    walnuts: 'walnuts',
    pistachios: 'pistachios',
    'chia seeds': 'chia seeds',
    'flax seeds': 'flax seeds',
    'sunflower seeds': 'sunflower seeds',

    // Snacks
    chips: 'chips',
    biscuits: 'biscuits',
    cookies: 'cookies',
    crackers: 'crackers',
    popcorn: 'popcorn',
    namkeen: 'namkeen',
    bhujia: 'bhujia',

    // Beverages
    tea: 'tea',
    coffee: 'coffee',
    juice: 'juice',
    soda: 'soda',
    water: 'water',

    // Cereals & Breakfast
    oats: 'oats',
    muesli: 'muesli',
    cornflakes: 'cornflakes',
    cereal: 'cereal',
  };

  // Unit mappings and conversions
  private unitMap: Record<string, string> = {
    // Weight
    g: 'g',
    gram: 'g',
    grams: 'g',
    kg: 'kg',
    kilogram: 'kg',
    kilograms: 'kg',

    // Volume
    ml: 'ml',
    milliliter: 'ml',
    milliliters: 'ml',
    l: 'l',
    liter: 'l',
    liters: 'l',

    // Pieces
    pc: 'pcs',
    pcs: 'pcs',
    piece: 'pcs',
    pieces: 'pcs',
    no: 'pcs',
    nos: 'pcs',

    // Spoons
    tsp: 'tsp',
    teaspoon: 'tsp',
    tbsp: 'tbsp',
    tablespoon: 'tbsp',
    cup: 'cup',
    cups: 'cup',
  };

  /**
   * Normalize an ingredient name by removing units and variations
   */
  normalizeIngredientName(input: string): string {
    const cleaned = input
      .toLowerCase()
      .trim()
      .replace(/\d+\s*(g|kg|ml|l|tsp|tbsp|pcs|pc|cup|piece|pieces)?/g, '')
      .trim();

    // Remove common brand names and packaging info
    const cleanedBrand = cleaned
      .replace(
        /\b(amul|britannia|everest|mdh|shan|patanjali|maggi|pintola|sundrop|kissan|saffola|fortune|dabur|haldirams|parle|britannia|nestle|cadbury|heinz|del monte|tropicana|real|paperboat)\b/gi,
        '',
      )
      .replace(
        /\b(packet|pack|box|bottle|can|tin|jar|pouch|sachet|container|tub|bag)\b/gi,
        '',
      )
      .trim();

    // Try to match the cleaned string first (exact match)
    if (this.ingredientMap[cleanedBrand]) {
      return this.toTitleCase(this.ingredientMap[cleanedBrand]);
    }

    // Try to find partial matches - prioritize LONGER keys first
    // This ensures "peanut butter" is matched before "butter"
    const sortedKeys = Object.keys(this.ingredientMap).sort((a, b) => b.length - a.length);

    for (const key of sortedKeys) {
      if (cleanedBrand.includes(key)) {
        return this.toTitleCase(this.ingredientMap[key]);
      }
    }

    return this.toTitleCase(cleanedBrand);
  }

  /**
   * Convert string to Title Case (capitalize first letter of each word)
   */
  private toTitleCase(str: string): string {
    return str.replace(/\b\w/g, char => char.toUpperCase());
  }

  /**
   * Parse a product string to extract ingredient, quantity, and unit
   * Example: "Amul Butter 500g" -> { name: "butter", quantity: 500, unit: "g" }
   */
  parseProductString(productString: string): NormalizedIngredient {
    const input = productString.toLowerCase().trim();

    // Extract quantity and unit using regex
    const quantityMatch = input.match(/(\d+(?:\.\d+)?)\s*([a-z]+)?(?:\s|$)/i);

    let quantity = 1;
    let unit = 'pcs';

    if (quantityMatch) {
      quantity = parseFloat(quantityMatch[1]);
      const extractedUnit = quantityMatch[2];

      if (extractedUnit) {
        unit = this.unitMap[extractedUnit] || extractedUnit;
      }
    }

    const name = this.normalizeIngredientName(input);

    return {
      name,
      quantity,
      unit,
    };
  }

  /**
   * Extract units from a string (case-insensitive)
   */
  extractUnit(input: string): string {
    const match = input.toLowerCase().match(/([a-z]+)$/i);
    if (match) {
      const unit = match[1];
      return this.unitMap[unit] || 'pcs';
    }
    return 'pcs';
  }

  /**
   * Validate if an ingredient is reasonable (not too short, not just numbers)
   */
  isValidIngredient(name: string): boolean {
    if (!name || name.length < 2) return false;
    if (/^\d+$/.test(name)) return false; // just numbers
    return true;
  }

  /**
   * Get standard unit for conversion (MVP: no actual conversion, just normalization)
   */
  normalizeUnit(unit: string): string {
    const normalized = this.unitMap[unit.toLowerCase().trim()];
    return normalized || 'pcs';
  }
}
