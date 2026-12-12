/** Shapes returned by the ScAN API (see backend/README.md). */

export interface User {
  id: string;
  email: string | null;
  name: string | null;
  isGuest: boolean;
  diet: string | null;
  allergies: string[];
  cuisinePreference: string[];
  householdSize: number;
  onboardingComplete: boolean;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface PantryItem {
  id: string;
  name: string;
  quantity: number;
  unit: string;
  expiryDate: string | null;
  source: string;
  barcode: string | null;
  brand: string | null;
  imageUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NewPantryItem {
  name: string;
  quantity: number;
  unit: string;
  expiryDate?: string | null;
  source: 'scan' | 'manual' | 'shopping';
  barcode?: string;
  brand?: string;
  imageUrl?: string;
}

export interface ScanResult {
  found: boolean;
  suggestion: { name: string; quantity: number; unit: string } | null;
  product: { name: string; brand: string | null; imageUrl: string | null } | null;
  message?: string;
}

export interface RecipeIngredient {
  name: string;
  amount: string;
  have: boolean;
  useSoon: boolean;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  prepTime: number;
  cookTime: number;
  servings: number;
  difficulty: string;
  mealType: string;
  cuisine: string | null;
  ingredients: RecipeIngredient[];
  steps: string[];
  tips: string[];
  missingCount: number;
  usesSoon: string[];
  isFavorite: boolean;
  conflicts: string[];
}

export interface ShoppingItem {
  id: string;
  name: string;
  quantity: string | null;
  checked: boolean;
  createdAt: string;
}
