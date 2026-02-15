import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { API_BASE_URL, API_TIMEOUT, STORAGE_KEYS } from '../config/app-config';
import { groceryItemFromJson, GroceryItem } from '../types/grocery-item';
import { recipeFromJson, Recipe } from '../types/recipe';
import { handleError, logError } from '../utils/error-handler';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

interface RequestOptions {
    method?: HttpMethod;
    body?: Record<string, unknown>;
    requiresAuth?: boolean;
}

// Platform-specific storage helpers
const storage = {
    async getItem(key: string): Promise<string | null> {
        if (Platform.OS === 'web') {
            return localStorage.getItem(key);
        }
        return SecureStore.getItemAsync(key);
    },
    async setItem(key: string, value: string): Promise<void> {
        if (Platform.OS === 'web') {
            localStorage.setItem(key, value);
            return;
        }
        await SecureStore.setItemAsync(key, value);
    },
    async removeItem(key: string): Promise<void> {
        if (Platform.OS === 'web') {
            localStorage.removeItem(key);
            return;
        }
        await SecureStore.deleteItemAsync(key);
    },
};

class ApiService {
    private baseUrl = API_BASE_URL;

    // Token management
    private async getToken(): Promise<string | null> {
        try {
            return await storage.getItem(STORAGE_KEYS.TOKEN);
        } catch {
            return null;
        }
    }

    private async setToken(token: string): Promise<void> {
        await storage.setItem(STORAGE_KEYS.TOKEN, token);
    }

    private async clearToken(): Promise<void> {
        await storage.removeItem(STORAGE_KEYS.TOKEN);
    }


    // Base fetch with timeout and error handling
    private async request<T>(
        endpoint: string,
        { method = 'GET', body, requiresAuth = true }: RequestOptions = {}
    ): Promise<T> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
        };

        if (requiresAuth) {
            const token = await this.getToken();
            if (token) {
                headers['Authorization'] = `Bearer ${token}`;
            }
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), API_TIMEOUT);

        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`, {
                method,
                headers,
                body: body ? JSON.stringify(body) : undefined,
                signal: controller.signal,
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                const errorData = await response.json().catch(() => ({}));
                throw new Error(errorData.message || `HTTP error ${response.status}`);
            }

            return await response.json();
        } catch (error) {
            clearTimeout(timeoutId);
            const appError = handleError(error, endpoint);
            logError(appError);
            throw new Error(appError.message);
        }
    }

    // ==================== AUTH ====================

    async register(params: { email: string; password: string; name: string }): Promise<{ user: Record<string, unknown>; token: string }> {
        const result = await this.request<{ user: Record<string, unknown>; token: string }>(
            '/auth/register',
            { method: 'POST', body: params, requiresAuth: false }
        );
        await this.setToken(result.token);
        return result;
    }

    async login(params: { email: string; password: string }): Promise<{ user: Record<string, unknown>; token: string }> {
        const result = await this.request<{ user: Record<string, unknown>; token: string }>(
            '/auth/login',
            { method: 'POST', body: params, requiresAuth: false }
        );
        await this.setToken(result.token);
        return result;
    }

    async logout(): Promise<void> {
        await this.clearToken();
    }

    async getMe(): Promise<Record<string, unknown>> {
        const result = await this.request<{ user: Record<string, unknown> }>('/auth/me');
        return result.user;
    }

    async isAuthenticated(): Promise<boolean> {
        const token = await this.getToken();
        return !!token;
    }

    // ==================== SCANNING ====================

    async scanBarcode(barcode: string): Promise<Record<string, unknown>> {
        return this.request('/scan/barcode', {
            method: 'POST',
            body: { barcode },
        });
    }

    async scanImage(imageBase64: string): Promise<Record<string, unknown>> {
        return this.request('/scan/image', {
            method: 'POST',
            body: { image: imageBase64 },
        });
    }

    // ==================== PANTRY ====================

    async addToPantry(params: {
        ingredientName: string;
        quantity: number;
        unit: string;
        expiryDate?: string | null;
        source: 'scan' | 'manual';
        confidence?: number;
        barcode?: string;
        brand?: string;
        imageUrl?: string;
    }): Promise<Record<string, unknown>> {
        return this.request('/scan/pantry/add', {
            method: 'POST',
            body: params,
        });
    }

    async getPantry(): Promise<GroceryItem[]> {
        const items = await this.request<Record<string, unknown>[]>('/scan/pantry');
        return items.map(groceryItemFromJson);
    }

    async updatePantryItem(params: {
        itemId: string;
        quantityChange: number;
        action: 'consume' | 'adjust' | 'expire';
    }): Promise<Record<string, unknown>> {
        return this.request(`/scan/pantry/${params.itemId}`, {
            method: 'PATCH',
            body: {
                quantityChange: params.quantityChange,
                action: params.action,
            },
        });
    }

    async removePantryItem(itemId: string): Promise<void> {
        await this.request(`/scan/pantry/${itemId}`, { method: 'DELETE' });
    }

    // ==================== RECIPES ====================

    async generateRecipes(params?: {
        dishType?: string;
        ethnicity?: string;
        mealType?: string;
        dietaryRestrictions?: string[];
    }): Promise<Recipe[]> {
        const result = await this.request<{ recipes: Record<string, unknown>[] }>('/recipes/generate', {
            method: 'POST',
            body: params || {},
        });
        return result.recipes.map(recipeFromJson);
    }

    // ==================== PREFERENCES ====================

    async updatePreferences(prefs: {
        diet?: string;
        allergies?: string[];
        cuisinePreference?: string[];
        ethnicity?: string;
        cookingSkill?: string;
        householdSize?: number;
        healthGoals?: string[];
        budgetPreference?: string;
        maxCookTime?: number;
        onboardingComplete?: boolean;
    }): Promise<Record<string, unknown>> {
        return this.request('/auth/preferences', {
            method: 'PATCH',
            body: prefs,
        });
    }

    // ==================== FAVORITES ====================

    async addFavorite(recipeId: string): Promise<Record<string, unknown>> {
        return this.request(`/recipes/${recipeId}/favorite`, {
            method: 'POST',
        });
    }

    async removeFavorite(recipeId: string): Promise<void> {
        await this.request(`/recipes/${recipeId}/favorite`, {
            method: 'DELETE',
        });
    }

    async getFavorites(): Promise<Record<string, unknown>> {
        return this.request('/recipes/favorites');
    }

    async shareRecipe(recipeId: string, platform?: string): Promise<Record<string, unknown>> {
        return this.request(`/recipes/${recipeId}/share`, {
            method: 'POST',
            body: { platform: platform || 'link' },
        });
    }

    // ==================== SHOPPING LIST ====================

    async getShoppingList(): Promise<Record<string, unknown>> {
        return this.request('/shopping');
    }

    async addShoppingItem(item: { name: string; quantity?: string; unit?: string; category?: string }): Promise<Record<string, unknown>> {
        return this.request('/shopping/items', {
            method: 'POST',
            body: item,
        });
    }

    async updateShoppingItem(itemId: string, item: { name?: string; quantity?: string; unit?: string; checked?: boolean; category?: string }): Promise<Record<string, unknown>> {
        return this.request(`/shopping/items/${itemId}`, {
            method: 'PATCH',
            body: item,
        });
    }

    async removeShoppingItem(itemId: string): Promise<void> {
        await this.request(`/shopping/items/${itemId}`, {
            method: 'DELETE',
        });
    }

    async clearCheckedShoppingItems(): Promise<void> {
        await this.request('/shopping/items?checked=true', {
            method: 'DELETE',
        });
    }
}

// Singleton instance
export const apiService = new ApiService();

