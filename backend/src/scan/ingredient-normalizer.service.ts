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
      .replace(/\b(amul|britannia|everest|mdh|shan|patanjali|maggi)\b/gi, '')
      .replace(/\b(packet|pack|box|bottle|can|tin|jar|pouch|sachet)\b/gi, '')
      .trim();

    return this.ingredientMap[cleanedBrand] || cleanedBrand;
  }

  /**
   * Parse a product string to extract ingredient, quantity, and unit
   * Example: "Amul Butter 500g" -> { name: "butter", quantity: 500, unit: "g" }
   */
  parseProductString(productString: string): NormalizedIngredient {
    const input = productString.toLowerCase().trim();

    // Extract quantity and unit using regex
    const quantityMatch = input.match(
      /(\d+(?:\.\d+)?)\s*([a-z]+)?(?:\s|$)/i,
    );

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
