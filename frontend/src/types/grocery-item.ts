export interface GroceryItem {
    id: string;
    name: string;
    category?: string;
    quantity: number;
    unit: string;
    freshness: 'fresh' | 'cooked' | 'frozen';
    addedDate: Date;
    imageUrl?: string;
    barcode?: string;
    confidence?: number;
    isUsed: boolean;
}

export type ItemCategory =
    | 'Vegetables'
    | 'Fruits'
    | 'Dairy'
    | 'Grains'
    | 'Spices'
    | 'Snacks'
    | 'Beverages'
    | 'Other';

export type FreshnessState = 'fresh' | 'cooked' | 'frozen';

export type QuantityUnit = 'pcs' | 'g' | 'kg' | 'L' | 'mL';

// Calculate days since added
export function getDaysSinceAdded(item: GroceryItem): number {
    return Math.floor((Date.now() - item.addedDate.getTime()) / (1000 * 60 * 60 * 24));
}

// Infer category from ingredient name
export function inferCategory(ingredientName: string): ItemCategory {
    const name = ingredientName.toLowerCase();

    if (/milk|cheese|butter|yogurt|paneer|curd|ghee|cream/.test(name)) {
        return 'Dairy';
    }
    if (/tomato|potato|onion|carrot|spinach|cabbage|chili|garlic|ginger|cucumber|broccoli|capsicum/.test(name)) {
        return 'Vegetables';
    }
    if (/apple|banana|orange|mango|grape|berry|lemon|lime|fruit/.test(name)) {
        return 'Fruits';
    }
    if (/rice|wheat|flour|bread|atta|dal|lentil|cereal|grain/.test(name)) {
        return 'Grains';
    }
    if (/turmeric|cumin|pepper|masala|salt|sugar|spice|herb/.test(name)) {
        return 'Spices';
    }
    if (/peanut butter|jam|honey|chocolate|biscuit|chips|snack|cookie/.test(name)) {
        return 'Snacks';
    }
    if (/juice|tea|coffee|drink|water|beverage/.test(name)) {
        return 'Beverages';
    }
    return 'Other';
}

// Parse from API response
export function groceryItemFromJson(json: Record<string, unknown>): GroceryItem {
    const id = String(json.id ?? '');
    const name = (json.ingredientName ?? json.name ?? 'Unknown') as string;

    return {
        id,
        name,
        category: (json.category as string) ?? inferCategory(name),
        quantity: Number(json.quantity ?? 1),
        unit: (json.unit as string) ?? 'pcs',
        freshness: (json.freshness as FreshnessState) ?? 'fresh',
        addedDate: json.createdAt
            ? new Date(json.createdAt as string)
            : json.addedDate
                ? new Date(json.addedDate as string)
                : new Date(),
        imageUrl: json.imageUrl as string | undefined,
        barcode: json.barcode as string | undefined,
        confidence: json.confidence ? Number(json.confidence) : undefined,
        isUsed: Boolean(json.isUsed ?? false),
    };
}

// Convert to API format
export function groceryItemToJson(item: GroceryItem): Record<string, unknown> {
    return {
        id: item.id,
        ingredientName: item.name,
        quantity: item.quantity,
        unit: item.unit,
        expiryDate: null,
        source: 'manual',
        confidence: item.confidence,
        createdAt: item.addedDate.toISOString(),
        updatedAt: new Date().toISOString(),
    };
}
